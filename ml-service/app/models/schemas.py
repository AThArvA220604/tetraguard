"""
Pydantic schemas for the ML service.

These define the wire contract between the Node fraud-detection-service
and this Python ML service. Keep them stable — the Node side has a TypeScript
mirror in lib/ml/types.ts that must match field names exactly.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


# ============================ Request ============================


class CustomerContext(BaseModel):
    """Customer-level features the caller already knows about.

    The ML service does NOT have its own customer database. The Node
    orchestrator passes whatever customer context is needed, keeping this
    service stateless and easy to scale horizontally.
    """

    customer_id: str
    account_age_days: int = Field(ge=0)
    total_transaction_count: int = Field(ge=0)
    is_pep: bool = False
    has_sanctions_hit: bool = False
    home_country: str = "US"


class TransactionInput(BaseModel):
    transaction_id: str
    customer_id: str
    amount_usd: float = Field(gt=0)
    channel: Literal["wire", "ach", "card", "crypto", "internal"]
    occurred_at: datetime
    origin_country: Optional[str] = None
    destination_country: Optional[str] = None
    counterparty_id: Optional[str] = None


class RecentActivity(BaseModel):
    """Caller-supplied context about the customer's recent transactions.

    This is what the Node side already maintains — we don't try to recompute
    it server-side. Velocity windows are computed by the orchestrator from
    SEED data and passed in.
    """

    velocity_1h: int = Field(ge=0)
    velocity_24h: int = Field(ge=0)
    customer_avg_amount: float = Field(ge=0)
    customer_amount_stddev: float = Field(ge=0)
    counterparty_seen_count: int = Field(ge=0, description="How many times this counterparty has been seen for this customer (0 = brand new)")


class ScoreRequest(BaseModel):
    transaction: TransactionInput
    customer: CustomerContext
    activity: RecentActivity


# ============================ Response ============================


class FeatureContribution(BaseModel):
    """A single feature's contribution to the score.

    Higher absolute weight = bigger pull toward "anomalous". We compute these
    via an Isolation-Forest-friendly variant of permutation importance at
    inference time — see scoring/contributions.py.
    """

    feature: str
    value: float | int | bool
    contribution: float = Field(description="Approximate pull on the score; positive pushes anomalous, negative pulls normal")
    description: str


class ScoreResponse(BaseModel):
    transaction_id: str
    anomaly_score: float = Field(ge=0, le=100, description="0 = normal, 100 = highly anomalous")
    is_anomaly: bool = Field(description="True if anomaly_score crosses the trained threshold")
    confidence: float = Field(ge=0, le=100, description="Model's confidence in its score, derived from path-length variance")
    contributions: list[FeatureContribution]
    model_version: str
    scored_at: datetime


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded", "loading"]
    model_loaded: bool
    model_version: Optional[str]
    uptime_seconds: float
