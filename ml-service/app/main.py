"""
Tetraguard ML service — FastAPI entry point.

Endpoints:
  GET  /health       — health check (used by Docker healthcheck + caller pings)
  POST /score        — score a single transaction
  GET  /model/info   — current model version + training metadata

The service is deliberately stateless. The Node orchestrator owns customer
state and recent activity; this service is a pure function (transaction +
context → score). That keeps it horizontally scalable: stand up N replicas,
load-balance, done.
"""

from __future__ import annotations

import json
import os
import time
from contextlib import asynccontextmanager
from pathlib import Path

import structlog
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.models.schemas import (
    HealthResponse,
    ScoreRequest,
    ScoreResponse,
)
from app.scoring.scorer import FraudModel, get_model

# ---------------- Logging ----------------

structlog.configure(
    processors=[
        structlog.processors.TimeStamper(fmt="iso", utc=True),
        structlog.processors.add_log_level,
        structlog.processors.JSONRenderer(),
    ],
    cache_logger_on_first_use=True,
)
log = structlog.get_logger("ml-service")

# ---------------- Lifespan ----------------

START_TIME = time.time()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the model once at startup. If artifacts are missing the service
    starts in 'degraded' mode — /health returns it but /score 503s. This way
    Docker compose can bring the service up before the model is trained, and
    the orchestrator gracefully falls back to rule-only scoring."""
    artifact_dir = Path(os.getenv("ML_ARTIFACT_DIR", "artifacts"))
    model = get_model()
    try:
        model.load(artifact_dir)
        log.info("startup_complete", model_version=model.version)
    except FileNotFoundError as e:
        log.warning("startup_no_model", error=str(e))
    except Exception as e:
        log.error("startup_model_load_failed", error=str(e), exc_info=True)
    yield
    log.info("shutdown")


# ---------------- App ----------------

app = FastAPI(
    title="Tetraguard ML Service",
    description="Anomaly detection for AML transaction monitoring",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — only the Node orchestrator should be calling this in prod, but we
# allow the frontend dev origin too in case anyone wants to test directly.
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:4000").split(","),
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# Request logging middleware — logs every request with duration and status
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - start) * 1000
    log.info(
        "http_request",
        method=request.method,
        path=request.url.path,
        status=response.status_code,
        elapsed_ms=round(elapsed_ms, 2),
    )
    return response


# Global exception handler — never leak stack traces
@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    log.error(
        "unhandled_exception",
        path=request.url.path,
        error=str(exc),
        exc_info=True,
    )
    return JSONResponse(
        status_code=500,
        content={"error": "Internal server error"},
    )


# ---------------- Endpoints ----------------


@app.get("/health", response_model=HealthResponse)
async def health(model: FraudModel = Depends(get_model)) -> HealthResponse:
    """Health endpoint used by Docker healthcheck.

    Returns:
      - status="ok"        when model is loaded and scoring is available
      - status="degraded"  when service is up but model is missing (caller should fall back)
      - HTTP 200 in both cases — service is reachable. The caller decides what to do.
    """
    return HealthResponse(
        status="ok" if model.is_loaded() else "degraded",
        model_loaded=model.is_loaded(),
        model_version=model.version if model.is_loaded() else None,
        uptime_seconds=time.time() - START_TIME,
    )


@app.post("/score", response_model=ScoreResponse)
async def score(
    request: ScoreRequest, model: FraudModel = Depends(get_model)
) -> ScoreResponse:
    """Score a single transaction.

    The orchestrator (Node fraud-detection-service) calls this AFTER running
    rule-based scoring, so we can be honest about being unavailable: a 503
    here just means "fall back to rule-only score for this transaction."
    """
    if not model.is_loaded():
        raise HTTPException(
            status_code=503,
            detail="Model not loaded. Run training and restart the service.",
        )

    try:
        result = model.score(request)
        return ScoreResponse(**result)
    except Exception as e:
        log.error("scoring_failed", error=str(e), transaction_id=request.transaction.transaction_id, exc_info=True)
        raise HTTPException(status_code=500, detail="Scoring failed")


@app.get("/model/info")
async def model_info(model: FraudModel = Depends(get_model)) -> dict:
    """Return training metadata for transparency / debugging."""
    if not model.is_loaded():
        return {"loaded": False}

    artifact_dir = Path(os.getenv("ML_ARTIFACT_DIR", "artifacts"))
    meta_path = artifact_dir / "model_meta.json"
    if meta_path.exists():
        with meta_path.open() as fh:
            return json.load(fh)
    return {
        "loaded": True,
        "version": model.version,
        "loaded_at": model.loaded_at.isoformat() if model.loaded_at else None,
    }
