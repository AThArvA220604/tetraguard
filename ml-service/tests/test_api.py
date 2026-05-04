"""
API integration tests.

These exercise the actual FastAPI app via the test client. They require the
model to be trained and present in artifacts/. If you're running locally and
haven't trained yet, run from ml-service/:
    npx tsx scripts/export-seed-for-training.ts  (in repo root)
    python -m training.train
"""

from datetime import datetime, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app

ARTIFACTS_PRESENT = (Path(__file__).parent.parent / "artifacts" / "isolation_forest.joblib").exists()
needs_model = pytest.mark.skipif(
    not ARTIFACTS_PRESENT,
    reason="Trained model not present. Run training first.",
)


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


# ---- Health endpoint always responds ----

def test_health_endpoint_responds(client):
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert "status" in body
    assert "uptime_seconds" in body


# ---- Score endpoint requires model ----

@needs_model
def test_score_endpoint_returns_valid_response(client):
    response = client.post(
        "/score",
        json={
            "transaction": {
                "transaction_id": "txn_test_001",
                "customer_id": "cus_test",
                "amount_usd": 9500.0,
                "channel": "wire",
                "occurred_at": datetime.now(timezone.utc).isoformat(),
                "origin_country": "US",
                "destination_country": "AE",
                "counterparty_id": "cpt_unknown",
            },
            "customer": {
                "customer_id": "cus_test",
                "account_age_days": 60,
                "total_transaction_count": 10,
                "is_pep": False,
                "has_sanctions_hit": False,
                "home_country": "US",
            },
            "activity": {
                "velocity_1h": 4,
                "velocity_24h": 12,
                "customer_avg_amount": 1500.0,
                "customer_amount_stddev": 800.0,
                "counterparty_seen_count": 0,
            },
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["transaction_id"] == "txn_test_001"
    assert 0 <= body["anomaly_score"] <= 100
    assert isinstance(body["is_anomaly"], bool)
    assert 0 <= body["confidence"] <= 100
    assert isinstance(body["contributions"], list)
    assert len(body["contributions"]) == 15  # one per feature


@needs_model
def test_clear_low_risk_transaction_scores_low(client):
    """A normal-looking transaction (small amount, established customer, US-to-US, business hours) should score low."""
    response = client.post(
        "/score",
        json={
            "transaction": {
                "transaction_id": "txn_clear",
                "customer_id": "cus_test",
                "amount_usd": 250.0,
                "channel": "ach",
                "occurred_at": "2024-01-03T14:00:00+00:00",
                "origin_country": "US",
                "destination_country": "US",
                "counterparty_id": "cpt_familiar",
            },
            "customer": {
                "customer_id": "cus_test",
                "account_age_days": 1500,
                "total_transaction_count": 800,
                "is_pep": False,
                "has_sanctions_hit": False,
                "home_country": "US",
            },
            "activity": {
                "velocity_1h": 1,
                "velocity_24h": 3,
                "customer_avg_amount": 300.0,
                "customer_amount_stddev": 100.0,
                "counterparty_seen_count": 50,
            },
        },
    )
    assert response.status_code == 200
    score = response.json()["anomaly_score"]
    # We don't assert a hard threshold because the threshold depends on
    # training data, but a very-clean transaction should at least be below
    # the median possible score.
    assert score < 70, f"Expected clean transaction to score < 70, got {score}"


@needs_model
def test_obviously_suspicious_transaction_scores_higher_than_clean(client):
    """A structuring-pattern transaction should score higher than a clean one."""
    suspicious = client.post(
        "/score",
        json={
            "transaction": {
                "transaction_id": "txn_susp",
                "customer_id": "cus_susp",
                "amount_usd": 9500.0,
                "channel": "wire",
                "occurred_at": "2024-01-06T03:00:00+00:00",  # Saturday 3am
                "origin_country": "US",
                "destination_country": "RU",  # sanctioned-adjacent
                "counterparty_id": "cpt_new",
            },
            "customer": {
                "customer_id": "cus_susp",
                "account_age_days": 30,
                "total_transaction_count": 4,
                "is_pep": False,
                "has_sanctions_hit": True,
                "home_country": "US",
            },
            "activity": {
                "velocity_1h": 8,
                "velocity_24h": 18,
                "customer_avg_amount": 200.0,
                "customer_amount_stddev": 100.0,
                "counterparty_seen_count": 0,
            },
        },
    ).json()

    clean = client.post(
        "/score",
        json={
            "transaction": {
                "transaction_id": "txn_clean2",
                "customer_id": "cus_clean",
                "amount_usd": 200.0,
                "channel": "ach",
                "occurred_at": "2024-01-03T14:00:00+00:00",
                "origin_country": "US",
                "destination_country": "US",
                "counterparty_id": "cpt_known",
            },
            "customer": {
                "customer_id": "cus_clean",
                "account_age_days": 2000,
                "total_transaction_count": 1200,
                "is_pep": False,
                "has_sanctions_hit": False,
                "home_country": "US",
            },
            "activity": {
                "velocity_1h": 1,
                "velocity_24h": 4,
                "customer_avg_amount": 250.0,
                "customer_amount_stddev": 75.0,
                "counterparty_seen_count": 80,
            },
        },
    ).json()

    assert suspicious["anomaly_score"] > clean["anomaly_score"]


@needs_model
def test_score_validation_rejects_negative_amount(client):
    """Pydantic validation: amount must be > 0."""
    response = client.post(
        "/score",
        json={
            "transaction": {
                "transaction_id": "bad",
                "customer_id": "cus_x",
                "amount_usd": -1.0,
                "channel": "wire",
                "occurred_at": datetime.now(timezone.utc).isoformat(),
            },
            "customer": {
                "customer_id": "cus_x",
                "account_age_days": 10,
                "total_transaction_count": 0,
            },
            "activity": {
                "velocity_1h": 0,
                "velocity_24h": 0,
                "customer_avg_amount": 0,
                "customer_amount_stddev": 0,
                "counterparty_seen_count": 0,
            },
        },
    )
    assert response.status_code == 422  # Unprocessable Entity (validation error)


def test_model_info_endpoint(client):
    """Model info should always respond — content depends on whether model is loaded."""
    response = client.get("/model/info")
    assert response.status_code == 200
