"""
Feature engineering.

This module is the SINGLE source of truth for how raw transactions become
feature vectors. Used at training time (training/train.py) and at inference
time (scoring/scorer.py). Identical code path means we can't accidentally
introduce train-serve skew, which is the #1 way ML services in production
silently break.

The 15 features are documented in the FEATURE_NAMES list — keep that list
in sync with the actual extraction logic. The Node side has a parallel
constant in lib/ml/feature-names.ts.
"""

from __future__ import annotations

import math
from typing import TYPE_CHECKING

import numpy as np

if TYPE_CHECKING:
    from app.models.schemas import ScoreRequest


# Stable order — must match what the trained model expects. If you change
# this list, you MUST retrain and bump model_version.
FEATURE_NAMES: list[str] = [
    "amount_log",
    "amount_zscore_for_customer",
    "velocity_1h",
    "velocity_24h",
    "hour_of_day",
    "is_weekend",
    "channel_encoded",
    "is_cross_border",
    "dest_is_fatf_grey",
    "dest_is_sanctioned_adjacent",
    "customer_age_days_log",
    "customer_total_tx_count_log",
    "customer_pep",
    "customer_sanctions_hit",
    "counterparty_novelty",
]

FATF_GREY = frozenset({"KY", "CY", "MU", "PA", "VG", "BS", "AE"})
SANCTIONED_ADJACENT = frozenset({"RU", "IR", "SY", "KP"})

CHANNEL_ENCODING: dict[str, int] = {
    "internal": 0,
    "ach": 1,
    "card": 2,
    "wire": 3,
    "crypto": 4,
}


def extract_features(req: "ScoreRequest") -> np.ndarray:
    """Convert a ScoreRequest into a 15-dim feature vector.

    Returns shape (15,). The caller wraps it in [..] to make it (1, 15) for
    sklearn's predict path. Kept as a 1D vector here because the contribution
    computation is easier without the leading axis.
    """
    tx = req.transaction
    customer = req.customer
    activity = req.activity

    # 1. Amount on log scale — heavy-tailed distribution, log-normal in practice
    amount_log = math.log1p(tx.amount_usd)

    # 2. Z-score relative to the customer's own history. Using log of amount
    #    on both sides so a single $100K wire from a $500/day customer scores
    #    extreme without dominating the rest of the vector.
    if activity.customer_amount_stddev > 0:
        amount_zscore = (
            math.log1p(tx.amount_usd) - math.log1p(activity.customer_avg_amount)
        ) / math.log1p(activity.customer_amount_stddev + 1)
    else:
        # No variance in customer's history yet — fall back to a small positive
        # signal if the amount is above their historical average.
        amount_zscore = 1.0 if tx.amount_usd > activity.customer_avg_amount else 0.0
    # Clip to a sensible range so a single outlier customer doesn't dominate
    amount_zscore = max(-5.0, min(5.0, amount_zscore))

    # 3-4. Velocity windows — passed in by caller (already computed against SEED)
    velocity_1h = float(activity.velocity_1h)
    velocity_24h = float(activity.velocity_24h)

    # 5-6. Time-of-day features
    hour_of_day = float(tx.occurred_at.hour)
    is_weekend = 1.0 if tx.occurred_at.weekday() >= 5 else 0.0

    # 7. Channel — encoded by typical risk ordering (internal < ach < card < wire < crypto)
    channel_encoded = float(CHANNEL_ENCODING.get(tx.channel, 0))

    # 8-10. Geography
    origin = (tx.origin_country or "").upper()
    dest = (tx.destination_country or "").upper()
    is_cross_border = 1.0 if origin and dest and origin != dest else 0.0
    dest_is_fatf_grey = 1.0 if dest in FATF_GREY else 0.0
    dest_is_sanctioned_adjacent = 1.0 if dest in SANCTIONED_ADJACENT else 0.0

    # 11-12. Customer history depth on log scale
    customer_age_days_log = math.log1p(max(customer.account_age_days, 0))
    customer_total_tx_count_log = math.log1p(max(customer.total_transaction_count, 0))

    # 13-14. Customer status flags
    customer_pep = 1.0 if customer.is_pep else 0.0
    customer_sanctions_hit = 1.0 if customer.has_sanctions_hit else 0.0

    # 15. Counterparty novelty: 1 = never seen before, 0 = seen often.
    # Smoothly decreasing so the model can learn "first interaction" signal.
    counterparty_novelty = 1.0 / (1.0 + activity.counterparty_seen_count)

    return np.array(
        [
            amount_log,
            amount_zscore,
            velocity_1h,
            velocity_24h,
            hour_of_day,
            is_weekend,
            channel_encoded,
            is_cross_border,
            dest_is_fatf_grey,
            dest_is_sanctioned_adjacent,
            customer_age_days_log,
            customer_total_tx_count_log,
            customer_pep,
            customer_sanctions_hit,
            counterparty_novelty,
        ],
        dtype=np.float64,
    )


def feature_descriptions() -> dict[str, str]:
    """Human-readable descriptions for each feature, used in API responses."""
    return {
        "amount_log": "Transaction amount, log-scaled",
        "amount_zscore_for_customer": "How unusual this amount is for this customer's history",
        "velocity_1h": "Number of transactions in the last hour",
        "velocity_24h": "Number of transactions in the last 24 hours",
        "hour_of_day": "Hour of day (0–23 UTC)",
        "is_weekend": "Whether the transaction occurred on a weekend",
        "channel_encoded": "Payment channel encoded by typical risk ordering",
        "is_cross_border": "Origin and destination countries differ",
        "dest_is_fatf_grey": "Destination is on the FATF grey list",
        "dest_is_sanctioned_adjacent": "Destination is sanctions-adjacent",
        "customer_age_days_log": "Customer account age, log-scaled",
        "customer_total_tx_count_log": "Customer's lifetime transaction count, log-scaled",
        "customer_pep": "Customer is a Politically Exposed Person",
        "customer_sanctions_hit": "Customer has an active sanctions list match",
        "counterparty_novelty": "How rarely this counterparty has been used (1 = brand new)",
    }
