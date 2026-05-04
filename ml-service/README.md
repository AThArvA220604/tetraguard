# Tetraguard ML Service

A FastAPI microservice that runs Isolation Forest anomaly detection on transactions, returning an anomaly score (0–100) plus per-feature contributions for explainability.

The service is **stateless and unsupervised**: callers (the Node fraud-detection orchestrator) provide all transaction context per request. The model is trained once offline against the platform's seed dataset and saved to disk. At inference time the service loads the model and serves scores.

## What this service does

- `POST /score` — score a transaction
- `GET /health` — liveness + model-loaded status
- `GET /model/info` — training metadata for transparency

## Why Isolation Forest

In a real production AML system, you'd use a labeled-supervised model (gradient boosting, often a stacked ensemble) trained on past SAR outcomes. **In a portfolio simulation, those labels don't exist** — you'd be training on rule-engine output, which means the model would just learn to mimic the rule engine. That's not useful.

Isolation Forest is unsupervised. It learns the shape of the customer population's transaction behavior, then flags points that don't fit. That's a meaningfully different signal from the rule engine. The two run in parallel and combine into the final risk score: rules catch known-bad patterns; ML catches novelty.

## Architecture decisions

**Stateless service.** The Node orchestrator owns customer state and recent activity. This service receives the context per request, scores, returns. That means you can run N replicas behind a load balancer with no coordination.

**Single source of truth for features.** `app/scoring/features.py::extract_features` is called at both training time and inference time. This eliminates train-serve skew, which is the #1 silent-failure mode of ML services in production.

**Per-prediction contributions via leave-one-out.** Isolation Forest doesn't expose feature importance per prediction. We compute it by replacing each feature with its training-set median and re-scoring (15 features × 1 forward pass each ≈ 15ms overhead). Not exact like SHAP but accurate enough for inline explainability.

**Score normalization at training time.** sklearn's raw scores are in `(-0.5, 0.5)`. We map to 0–100 using the 1st/99th percentiles of the training set. This means "score 80" always means the same thing across deploys (until you retrain).

## Local development

### Prerequisites
- Python 3.12+
- Node.js 22+ (for the seed export step)

### One-time setup

```bash
cd ml-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### Train the model

The training script needs the seed data exported from the Node side first.

```bash
# From the project root:
npx tsx ml-service/scripts/export-seed-for-training.ts

# Then in ml-service/:
python -m training.train
```

Output looks like:
```
[train] Loaded 3247 rows
[train] Extracting features (in 15 dims)…
[train] Feature stats:
                              mean   std   min    max
amount_log                    8.13  2.45  4.61  17.24
amount_zscore_for_customer    0.21  1.02 -5.00   5.00
velocity_1h                   1.74  3.01  0.00  18.00
…
[train] Setting contamination=0.124 based on 402/3247 non-cleared transactions
[train] Fitting IsolationForest (n_estimators=200)…
[train] Score range (1st-99th pct): [0.4012, 0.6234]
[train] ML-flagged ∩ rule-non-cleared: 281 / 412 = 68.2% precision
[train] Recall against rule-engine labels: 69.9%
[train] Wrote artifacts/isolation_forest.joblib (1.2 MB)
[train] Model version: iforest-v1.0.0-20260428
```

The precision/recall numbers measure overlap with the rule engine — they're a sanity check, not a quality metric. Some IF disagreement with rules is expected and desirable.

### Run the service

```bash
uvicorn app.main:app --reload --port 8001
```

Then:
```bash
curl http://localhost:8001/health
# {"status":"ok","model_loaded":true,"model_version":"iforest-v1.0.0-20260428","uptime_seconds":4.7}
```

### Run tests

```bash
pytest -v
```

Tests for feature extraction run without a trained model. Tests that exercise `/score` are skipped if no model is present.

## Calling the service

Request body:

```json
{
  "transaction": {
    "transaction_id": "txn_0000123",
    "customer_id": "cus_10001",
    "amount_usd": 9500.00,
    "channel": "wire",
    "occurred_at": "2026-04-28T03:14:00Z",
    "origin_country": "GB",
    "destination_country": "AE",
    "counterparty_id": "cpt_unknown"
  },
  "customer": {
    "customer_id": "cus_10001",
    "account_age_days": 730,
    "total_transaction_count": 142,
    "is_pep": false,
    "has_sanctions_hit": false,
    "home_country": "GB"
  },
  "activity": {
    "velocity_1h": 7,
    "velocity_24h": 14,
    "customer_avg_amount": 2400.00,
    "customer_amount_stddev": 1100.00,
    "counterparty_seen_count": 0
  }
}
```

Response:

```json
{
  "transaction_id": "txn_0000123",
  "anomaly_score": 78.4,
  "is_anomaly": true,
  "confidence": 84.2,
  "contributions": [
    {
      "feature": "velocity_1h",
      "value": 7,
      "contribution": 14.6,
      "description": "Number of transactions in the last hour"
    },
    {
      "feature": "amount_zscore_for_customer",
      "value": 1.84,
      "contribution": 11.2,
      "description": "How unusual this amount is for this customer's history"
    },
    {
      "feature": "dest_is_fatf_grey",
      "value": true,
      "contribution": 8.4,
      "description": "Destination is on the FATF grey list"
    },
    "...12 more contributions sorted by magnitude..."
  ],
  "model_version": "iforest-v1.0.0-20260428",
  "scored_at": "2026-04-28T03:14:00.234Z"
}
```

## Production hardening (not done here)

If this were going to a real production environment, you'd want:

- **Model registry** — version models in S3 with a manifest, hot-swap without redeploy
- **Feature store** — Redis or Feast for the customer aggregates the orchestrator currently computes per request
- **Drift monitoring** — track feature distributions over time, alert when they shift
- **A/B canary** — route 5% of traffic to the new model version and compare scores before promoting
- **Authentication** — currently the service trusts callers; in production add mTLS or HMAC signatures from the orchestrator

These are documented in `docs/ROADMAP.md` (Q4 2026 and beyond).
