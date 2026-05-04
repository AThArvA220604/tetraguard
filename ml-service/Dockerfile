# syntax=docker/dockerfile:1.7
# Multi-stage Dockerfile for the Tetraguard ML service.
# Final image is ~350MB on slim — most of that is scikit-learn + numpy.

# ---------------- Stage 1: builder ----------------
# Compile wheels here so the runtime image doesn't carry build tools.
FROM python:3.12-slim AS builder

WORKDIR /build

# Install build dependencies only in this stage
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip wheel --no-cache-dir --wheel-dir /wheels -r requirements.txt


# ---------------- Stage 2: runtime ----------------
FROM python:3.12-slim AS runtime

# Non-root user for the runtime
RUN groupadd -r app && useradd -r -g app -d /app -s /bin/false app

WORKDIR /app

# Install dependencies from the builder's wheels (no compilation needed here)
COPY --from=builder /wheels /wheels
COPY requirements.txt .
RUN pip install --no-cache-dir --no-index --find-links=/wheels -r requirements.txt \
    && rm -rf /wheels

# Copy application code
COPY --chown=app:app app ./app
COPY --chown=app:app training ./training
COPY --chown=app:app artifacts ./artifacts

# Healthcheck script — uses Python so we don't need to install curl
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import urllib.request; r = urllib.request.urlopen('http://localhost:8001/health', timeout=3); exit(0 if r.status == 200 else 1)" || exit 1

USER app

EXPOSE 8001

# Single-worker by default — uvicorn's worker model isn't for CPU-bound ML.
# To scale, run multiple containers behind a load balancer rather than
# multiple workers per container (each worker would need its own model copy).
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    ML_ARTIFACT_DIR=/app/artifacts

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001", "--log-level", "warning"]
