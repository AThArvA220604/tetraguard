"""
Isolation Forest wrapper.

Two non-obvious bits of work happening here:

1. Score normalization. sklearn's IsolationForest gives `score_samples` in
   the range roughly (-0.5, 0.5) where MORE NEGATIVE = MORE ANOMALOUS. That's
   useless for a UI. We map it to a 0-100 "anomaly score" using thresholds
   computed at training time, so the same number always means the same thing.

2. Per-prediction feature contributions. IF doesn't expose this natively. We
   use leave-one-out perturbation: for each feature, replace its value with
   the training median and re-score. The delta = that feature's contribution.
   Costs ~15 extra forward passes per request. Accurate enough for
   explainability; not statistically exact like SHAP but the right tradeoff
   for an inline service.
"""

from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import joblib
import numpy as np
import structlog
from sklearn.ensemble import IsolationForest

from app.scoring.features import (
    FEATURE_NAMES,
    extract_features,
    feature_descriptions,
)

log = structlog.get_logger(__name__)


# ============================ Loaded model state ============================


class FraudModel:
    """Singleton wrapper around the trained Isolation Forest.

    Loads from disk once at startup. Inference is thread-safe because sklearn
    IsolationForest's predict path is read-only after fit.
    """

    def __init__(self):
        self.iforest: Optional[IsolationForest] = None
        self.feature_medians: Optional[np.ndarray] = None
        # Score-normalization constants from training time. Stored alongside
        # the model so test data is mapped to 0-100 the same way training data was.
        self.score_min: float = 0.0
        self.score_max: float = 1.0
        self.anomaly_threshold_raw: float = 0.0  # raw score above which we call "anomalous"
        self.version: str = "untrained"
        self.loaded_at: Optional[datetime] = None

    def is_loaded(self) -> bool:
        return self.iforest is not None

    def load(self, artifact_dir: Path) -> None:
        model_path = artifact_dir / "isolation_forest.joblib"
        meta_path = artifact_dir / "model_meta.json"

        if not model_path.exists() or not meta_path.exists():
            raise FileNotFoundError(
                f"Model artifacts missing in {artifact_dir}. "
                f"Run `python -m training.train` first."
            )

        self.iforest = joblib.load(model_path)
        with meta_path.open() as fh:
            meta = json.load(fh)

        self.feature_medians = np.array(meta["feature_medians"], dtype=np.float64)
        self.score_min = float(meta["score_min"])
        self.score_max = float(meta["score_max"])
        self.anomaly_threshold_raw = float(meta["anomaly_threshold_raw"])
        self.version = meta["model_version"]
        self.loaded_at = datetime.now(tz=timezone.utc)
        log.info(
            "model_loaded",
            version=self.version,
            n_estimators=self.iforest.n_estimators,
            score_range=(self.score_min, self.score_max),
        )

    # ------------------------------ Inference ------------------------------

    def score(self, request) -> dict:
        """Run a request through feature extraction → model → contributions.

        Returns a dict matching the ScoreResponse schema (the FastAPI handler
        wraps it in the Pydantic model).
        """
        if not self.is_loaded():
            raise RuntimeError("Model not loaded")

        start = time.perf_counter()

        x = extract_features(request)  # shape (15,)
        x_2d = x.reshape(1, -1)

        # Raw anomaly score. sklearn's `score_samples` returns the OPPOSITE of
        # the anomaly score in the original Liu et al. paper. More negative =
        # more anomalous. We negate so larger = more anomalous, then normalize.
        raw_score = -float(self.iforest.score_samples(x_2d)[0])
        normalized = self._normalize_score(raw_score)
        is_anomaly = raw_score >= self.anomaly_threshold_raw

        # Confidence from path-length variance across the trees. Tighter
        # consensus = higher confidence.
        confidence = self._confidence_for(x_2d)

        contributions = self._compute_contributions(x, raw_score)

        elapsed_ms = (time.perf_counter() - start) * 1000
        log.info(
            "scored",
            transaction_id=request.transaction.transaction_id,
            anomaly_score=normalized,
            is_anomaly=is_anomaly,
            elapsed_ms=round(elapsed_ms, 2),
        )

        return {
            "transaction_id": request.transaction.transaction_id,
            "anomaly_score": normalized,
            "is_anomaly": is_anomaly,
            "confidence": confidence,
            "contributions": contributions,
            "model_version": self.version,
            "scored_at": datetime.now(tz=timezone.utc),
        }

    def _normalize_score(self, raw: float) -> float:
        """Map raw IsolationForest score → 0-100 using training-time bounds."""
        if self.score_max == self.score_min:
            return 50.0
        normalized = (raw - self.score_min) / (self.score_max - self.score_min)
        return round(max(0.0, min(100.0, normalized * 100)), 2)

    def _confidence_for(self, x_2d: np.ndarray) -> float:
        """Path-length variance across the ensemble.

        A tighter ensemble (low std of per-tree path lengths) = higher confidence.
        Maps roughly to 0-100 by squashing through 1/(1+std).
        """
        # Each estimator's path length for this sample
        path_lengths = np.array(
            [tree.decision_path(x_2d).sum() for tree in self.iforest.estimators_]
        )
        std = float(path_lengths.std())
        # Map std → confidence. Lower std = higher confidence.
        # 1 / (1 + std) gives [0, 1]; *100 → percentage. Tuned by eye on training data.
        confidence = 100.0 / (1.0 + std * 0.05)
        return round(min(99.0, max(20.0, confidence)), 2)

    def _compute_contributions(
        self, x: np.ndarray, baseline_raw: float
    ) -> list[dict]:
        """Leave-one-out perturbation to estimate per-feature contribution.

        For each feature i: replace x[i] with the training median, re-score,
        and the delta is that feature's pull on the score. Positive delta =
        feature pushed the score toward "anomalous"; negative = toward "normal".
        """
        if self.feature_medians is None:
            return []

        descriptions = feature_descriptions()
        contributions = []

        # Vectorized: build a (15, 15) matrix where row i is x with feature i
        # replaced by the median. One predict call, 15 results.
        perturbed = np.tile(x, (len(FEATURE_NAMES), 1))
        for i in range(len(FEATURE_NAMES)):
            perturbed[i, i] = self.feature_medians[i]

        baseline_normalized = self._normalize_score(baseline_raw)
        perturbed_raw = -self.iforest.score_samples(perturbed)
        # Map each perturbed raw → normalized so contributions are in score points
        perturbed_normalized = np.array(
            [self._normalize_score(s) for s in perturbed_raw]
        )

        # If removing a feature DROPS the score, that feature was contributing
        # to anomalousness. So contribution = baseline - perturbed.
        deltas = baseline_normalized - perturbed_normalized

        for i, name in enumerate(FEATURE_NAMES):
            value = x[i]
            # Round contribution to 2 decimals; clip near-zero to suppress noise
            delta = float(deltas[i])
            if abs(delta) < 0.05:
                delta = 0.0
            contributions.append(
                {
                    "feature": name,
                    "value": _coerce_value_for_response(name, value),
                    "contribution": round(delta, 2),
                    "description": descriptions.get(name, name),
                }
            )

        # Sort by absolute contribution descending — most important features first
        contributions.sort(key=lambda c: abs(c["contribution"]), reverse=True)
        return contributions


def _coerce_value_for_response(name: str, value: float):
    """Make feature values round-trip nicely as JSON."""
    # Booleans-from-floats: render as actual bools so the UI can format them
    if name.startswith("dest_is_") or name.startswith("customer_pep") or name.startswith("customer_sanctions") or name == "is_weekend" or name == "is_cross_border":
        return bool(value)
    # Counts as ints
    if name in ("velocity_1h", "velocity_24h", "channel_encoded", "hour_of_day"):
        return int(value)
    return round(float(value), 4)


# ============================ Module singleton ============================


_model = FraudModel()


def get_model() -> FraudModel:
    return _model
