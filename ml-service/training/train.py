"""
Train the Isolation Forest model.

Pipeline:
  1. Read seed-export.json (produced by ml-service/scripts/export-seed-for-training.ts)
  2. Build feature matrix using app/scoring/features.py
  3. Fit Isolation Forest (contamination derived from rule-engine label distribution)
  4. Compute normalization constants on the training set
     (so 0-100 scores at inference time mean the same thing as in training)
  5. Save artifacts:
     - artifacts/isolation_forest.joblib (the model)
     - artifacts/model_meta.json (feature medians, normalization, version)

Run from ml-service/ directory:
    python -m training.train

We keep the train/serve feature extraction in ONE place (app/scoring/features.py)
to avoid skew. The trainer constructs ScoreRequest objects from the JSON rows and
calls the same extract_features() that the API will at inference time.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

# Make sure `app` is importable when running as `python -m training.train`
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.models.schemas import (
    CustomerContext,
    RecentActivity,
    ScoreRequest,
    TransactionInput,
)
from app.scoring.features import FEATURE_NAMES, extract_features


def row_to_request(row: dict) -> ScoreRequest:
    """Convert a JSON row from seed-export.json into a ScoreRequest."""
    return ScoreRequest(
        transaction=TransactionInput(
            transaction_id=row["transaction_id"],
            customer_id=row["customer_id"],
            amount_usd=row["amount_usd"],
            channel=row["channel"],
            occurred_at=datetime.fromisoformat(row["occurred_at"].replace("Z", "+00:00")),
            origin_country=row.get("origin_country"),
            destination_country=row.get("destination_country"),
            counterparty_id=row.get("counterparty_id"),
        ),
        customer=CustomerContext(
            customer_id=row["customer_id"],
            account_age_days=row["account_age_days"],
            total_transaction_count=row["total_transaction_count"],
            is_pep=row["is_pep"],
            has_sanctions_hit=row["has_sanctions_hit"],
            home_country=row["home_country"],
        ),
        activity=RecentActivity(
            velocity_1h=row["velocity_1h"],
            velocity_24h=row["velocity_24h"],
            customer_avg_amount=row["customer_avg_amount"],
            customer_amount_stddev=row["customer_amount_stddev"],
            counterparty_seen_count=row["counterparty_seen_count"],
        ),
    )


def main():
    parser = argparse.ArgumentParser(description="Train the Tetraguard fraud detection model")
    parser.add_argument(
        "--input",
        default="training/seed-export.json",
        help="Path to seed-export.json (relative to ml-service/)",
    )
    parser.add_argument(
        "--artifacts",
        default="artifacts",
        help="Directory to write trained artifacts",
    )
    parser.add_argument(
        "--n-estimators",
        type=int,
        default=200,
        help="Number of trees in the IsolationForest",
    )
    parser.add_argument(
        "--random-state",
        type=int,
        default=42,
        help="RNG seed for reproducible training",
    )
    args = parser.parse_args()

    # ---------------- Load data ----------------
    input_path = Path(args.input)
    if not input_path.exists():
        print(f"ERROR: {input_path} not found.")
        print("Run `npx tsx ml-service/scripts/export-seed-for-training.ts` first.")
        sys.exit(1)

    with input_path.open() as fh:
        rows = json.load(fh)
    print(f"[train] Loaded {len(rows)} rows")

    # ---------------- Build feature matrix ----------------
    print(f"[train] Extracting features (in {len(FEATURE_NAMES)} dims)…")
    X = np.zeros((len(rows), len(FEATURE_NAMES)), dtype=np.float64)
    labels = []
    for i, row in enumerate(rows):
        request = row_to_request(row)
        X[i] = extract_features(request)
        labels.append(row["rule_engine_label"])

    df_features = pd.DataFrame(X, columns=FEATURE_NAMES)
    print("[train] Feature stats:")
    print(df_features.describe().T[["mean", "std", "min", "max"]].round(2).to_string())

    # ---------------- Determine contamination ----------------
    # IsolationForest's `contamination` controls the threshold for the
    # `predict()` decision boundary. We set it to the proportion of
    # non-cleared transactions in the rule engine's labeling — this gives
    # the model a sensible default. NOT used as a label (training is
    # unsupervised), only as a hint for the threshold.
    non_cleared = sum(1 for label in labels if label != "cleared")
    contamination = max(0.05, min(0.5, non_cleared / len(rows)))
    print(f"[train] Setting contamination={contamination:.3f} based on {non_cleared}/{len(rows)} non-cleared transactions")

    # ---------------- Fit ----------------
    print(f"[train] Fitting IsolationForest (n_estimators={args.n_estimators})…")
    iforest = IsolationForest(
        n_estimators=args.n_estimators,
        contamination=contamination,
        max_samples="auto",
        random_state=args.random_state,
        n_jobs=-1,
    )
    iforest.fit(X)

    # ---------------- Compute normalization constants ----------------
    # Score every training point and use the percentile range as the 0-100 mapping.
    # We use 1st and 99th percentiles instead of min/max to be robust to outliers.
    raw_scores = -iforest.score_samples(X)
    score_min = float(np.percentile(raw_scores, 1))
    score_max = float(np.percentile(raw_scores, 99))
    # Threshold for "is_anomaly" — the raw score above which the model says yes.
    # IsolationForest's offset_ stores the threshold in score-samples space; we
    # negate to match our convention (more positive = more anomalous).
    anomaly_threshold_raw = float(-iforest.offset_)

    print(f"[train] Score range (1st-99th pct): [{score_min:.4f}, {score_max:.4f}]")
    print(f"[train] Anomaly threshold (raw): {anomaly_threshold_raw:.4f}")

    # ---------------- Validate alignment with rule engine ----------------
    # Sanity check: do our predicted-anomalies overlap with rule-engine non-cleared?
    # Should be substantial overlap if both systems are seeing the same signal.
    predicted_anomaly = raw_scores > anomaly_threshold_raw
    rule_non_cleared = np.array([label != "cleared" for label in labels])
    overlap = (predicted_anomaly & rule_non_cleared).sum()
    if predicted_anomaly.sum() > 0:
        precision = overlap / predicted_anomaly.sum()
        print(f"[train] ML-flagged ∩ rule-non-cleared: {overlap} / {predicted_anomaly.sum()} = {precision:.1%} precision")
    if rule_non_cleared.sum() > 0:
        recall = overlap / rule_non_cleared.sum()
        print(f"[train] Recall against rule-engine labels: {recall:.1%}")
    print("[train] (Note: IF is unsupervised — it WILL find anomalies the rules missed, and miss some the rules caught. That's a feature, not a bug.)")

    # ---------------- Compute feature medians (for inference contributions) ----------------
    feature_medians = np.median(X, axis=0).tolist()

    # ---------------- Save ----------------
    artifact_dir = Path(args.artifacts)
    artifact_dir.mkdir(parents=True, exist_ok=True)

    model_path = artifact_dir / "isolation_forest.joblib"
    joblib.dump(iforest, model_path, compress=3)

    # Bump version anytime feature extraction or training settings change
    model_version = f"iforest-v1.0.0-{datetime.now(timezone.utc).strftime('%Y%m%d')}"
    meta = {
        "model_version": model_version,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "n_estimators": args.n_estimators,
        "contamination": contamination,
        "training_rows": len(rows),
        "feature_names": FEATURE_NAMES,
        "feature_medians": feature_medians,
        "score_min": score_min,
        "score_max": score_max,
        "anomaly_threshold_raw": anomaly_threshold_raw,
        "validation": {
            "ml_flagged": int(predicted_anomaly.sum()),
            "rule_non_cleared": int(rule_non_cleared.sum()),
            "overlap": int(overlap),
        },
    }
    meta_path = artifact_dir / "model_meta.json"
    with meta_path.open("w") as fh:
        json.dump(meta, fh, indent=2)

    print(f"[train] Wrote {model_path} ({model_path.stat().st_size / 1024:.1f} KB)")
    print(f"[train] Wrote {meta_path}")
    print(f"[train] Model version: {model_version}")


if __name__ == "__main__":
    main()
