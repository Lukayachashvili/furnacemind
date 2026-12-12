"""Runtime soft-sensor predictor loading trained SEC and Mn-recovery models."""

from __future__ import annotations

import json
from typing import Any, Dict, Tuple
import joblib
import numpy as np
import pandas as pd

from app.ml.features import build_features
from app.ml.train import METRICS_PATH, MODEL_PATH, train_and_save_models


class SoftSensorPredictor:
    """Loads persisted ML artifacts (auto-training once if missing) and predicts SEC & Mn recovery."""

    def __init__(self) -> None:
        if not MODEL_PATH.exists() or not METRICS_PATH.exists():
            train_and_save_models()
        bundle = joblib.load(MODEL_PATH)
        self.sec_model = bundle["sec_model"]
        self.mn_model = bundle["mn_model"]
        self.ml_backend: str = bundle["ml_backend"]
        self.metrics: Dict[str, Any] = json.loads(METRICS_PATH.read_text(encoding="utf-8"))

    def predict_df(self, df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray]:
        X = build_features(df)
        sec = np.asarray(self.sec_model.predict(X), dtype=float)
        mn = np.asarray(self.mn_model.predict(X), dtype=float)
        return np.round(sec, 1), np.round(mn, 2)

    def predict_row(self, row: Dict[str, Any]) -> Tuple[float, float]:
        df = pd.DataFrame([row])
        sec, mn = self.predict_df(df)
        return float(sec[0]), float(mn[0])
