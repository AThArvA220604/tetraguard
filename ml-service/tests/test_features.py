"""
Feature extraction tests.

These guard the train-serve contract. If anyone changes feature extraction
(reorders features, changes encoding, etc.) without updating the training
pipeline, these tests fail loudly.
"""

from datetime import datetime, timezone

import pytest

from app.models.schemas import (
    CustomerContext,
    RecentActivity,
    ScoreRequest,
    TransactionInput,
)
from app.scoring.features import (
    CHANNEL_ENCODING,
    FATF_GREY,
    FEATURE_NAMES,
    SANCTIONED_ADJACENT,
    extract_features,
)


def make_request(**overrides) -> ScoreRequest:
    """Build a ScoreRequest with sensible defaults; override fields for a specific test."""
    defaults = {
        "tx_amount": 5000.0,
        "tx_channel": "wire",
        "tx_origin": "US",
        "tx_dest": "GB",
        "tx_hour": 14,
        "tx_weekday": 2,  # Wed
        "is_pep": False,
        "has_sanctions_hit": False,
        "account_age_days": 365,
        "total_tx_count": 50,
        "velocity_1h": 1,
        "velocity_24h": 5,
        "customer_avg": 4000.0,
        "customer_std": 1500.0,
        "counterparty_seen_count": 3,
    }
    defaults.update(overrides)

    # Build a datetime with the desired hour and weekday
    # 2024-01-03 was a Wednesday (weekday=2). Adjust day to control weekday.
    base_day = 3 + (defaults["tx_weekday"] - 2)
    occurred_at = datetime(2024, 1, max(1, base_day), defaults["tx_hour"], 0, 0, tzinfo=timezone.utc)

    return ScoreRequest(
        transaction=TransactionInput(
            transaction_id="txn_test",
            customer_id="cus_test",
            amount_usd=defaults["tx_amount"],
            channel=defaults["tx_channel"],
            occurred_at=occurred_at,
            origin_country=defaults["tx_origin"],
            destination_country=defaults["tx_dest"],
            counterparty_id="cpt_test",
        ),
        customer=CustomerContext(
            customer_id="cus_test",
            account_age_days=defaults["account_age_days"],
            total_transaction_count=defaults["total_tx_count"],
            is_pep=defaults["is_pep"],
            has_sanctions_hit=defaults["has_sanctions_hit"],
        ),
        activity=RecentActivity(
            velocity_1h=defaults["velocity_1h"],
            velocity_24h=defaults["velocity_24h"],
            customer_avg_amount=defaults["customer_avg"],
            customer_amount_stddev=defaults["customer_std"],
            counterparty_seen_count=defaults["counterparty_seen_count"],
        ),
    )


def test_feature_vector_has_expected_dimensions():
    """The trained model expects exactly 15 features."""
    x = extract_features(make_request())
    assert x.shape == (15,), f"Expected 15 features, got {x.shape}"
    assert len(FEATURE_NAMES) == 15


def test_feature_names_unique():
    """No duplicate feature names — each must be a stable key."""
    assert len(FEATURE_NAMES) == len(set(FEATURE_NAMES))


def test_amount_log_increases_monotonically_with_amount():
    """Doubling the amount should increase amount_log."""
    small = extract_features(make_request(tx_amount=100))
    big = extract_features(make_request(tx_amount=10_000))
    amount_log_idx = FEATURE_NAMES.index("amount_log")
    assert big[amount_log_idx] > small[amount_log_idx]


def test_fatf_grey_flag_set_for_grey_list_destinations():
    """All known FATF grey-list countries should set the flag."""
    fatf_idx = FEATURE_NAMES.index("dest_is_fatf_grey")
    for country in FATF_GREY:
        x = extract_features(make_request(tx_dest=country))
        assert x[fatf_idx] == 1.0, f"Expected fatf flag for {country}"


def test_sanctioned_adjacent_flag_set_for_those_countries():
    sanc_idx = FEATURE_NAMES.index("dest_is_sanctioned_adjacent")
    for country in SANCTIONED_ADJACENT:
        x = extract_features(make_request(tx_dest=country))
        assert x[sanc_idx] == 1.0


def test_cross_border_flag_zero_when_origin_equals_destination():
    cb_idx = FEATURE_NAMES.index("is_cross_border")
    x = extract_features(make_request(tx_origin="US", tx_dest="US"))
    assert x[cb_idx] == 0.0
    x = extract_features(make_request(tx_origin="US", tx_dest="GB"))
    assert x[cb_idx] == 1.0


def test_counterparty_novelty_one_for_new_counterparty():
    """counterparty_seen_count=0 should give novelty=1.0 (brand new)."""
    novelty_idx = FEATURE_NAMES.index("counterparty_novelty")
    x = extract_features(make_request(counterparty_seen_count=0))
    assert x[novelty_idx] == pytest.approx(1.0)


def test_counterparty_novelty_decays_with_familiarity():
    """As counterparty_seen_count grows, novelty must decrease."""
    novelty_idx = FEATURE_NAMES.index("counterparty_novelty")
    x_new = extract_features(make_request(counterparty_seen_count=0))
    x_familiar = extract_features(make_request(counterparty_seen_count=100))
    assert x_new[novelty_idx] > x_familiar[novelty_idx]


def test_pep_and_sanctions_flags_round_trip():
    pep_idx = FEATURE_NAMES.index("customer_pep")
    sanc_idx = FEATURE_NAMES.index("customer_sanctions_hit")

    x = extract_features(make_request(is_pep=True, has_sanctions_hit=False))
    assert x[pep_idx] == 1.0 and x[sanc_idx] == 0.0

    x = extract_features(make_request(is_pep=False, has_sanctions_hit=True))
    assert x[pep_idx] == 0.0 and x[sanc_idx] == 1.0


def test_channel_encoding_matches_constants():
    """Channel encoding constants must match what's in features.py."""
    ch_idx = FEATURE_NAMES.index("channel_encoded")
    for channel, expected in CHANNEL_ENCODING.items():
        x = extract_features(make_request(tx_channel=channel))
        assert x[ch_idx] == expected, f"channel={channel}: expected {expected}, got {x[ch_idx]}"


def test_amount_zscore_clipped_to_safe_range():
    """A massive outlier amount with low stddev shouldn't blow up the score."""
    z_idx = FEATURE_NAMES.index("amount_zscore_for_customer")
    x = extract_features(make_request(
        tx_amount=10_000_000.0,
        customer_avg=100.0,
        customer_std=50.0,
    ))
    assert -5.0 <= x[z_idx] <= 5.0
