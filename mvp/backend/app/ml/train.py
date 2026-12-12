"""Train physics-informed ML soft-sensor models for SEC (kWh/t) and Mn recovery (%).

Tries LightGBM first; falls back cleanly to scikit-learn GradientBoostingRegressor /
HistGradientBoostingRegressor if LightGBM native runtime (libomp) is unavailable.
Uses strict chronological train/test split (first 80% days train, last 20% test).
"""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
import json
import sqlite3
from typing import Any, Dict, Tuple
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error

from app.ml.features import FEATURE_COLUMNS, build_features
from app.sim.generate import DB_PATH, METADATA_PATH, build_and_save_dataset

ARTIFACTS_DIR = Path(__file__).resolve().parents[2] / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "soft_sensor.joblib"
METRICS_PATH = ARTIFACTS_DIR / "metrics.json"


def _create_regressor(seed: int = 42) -> Tuple[Any, str]:
    """Return LightGBM regressor if importable, otherwise sklearn HistGradientBoostingRegressor."""
    try:
        import lightgbm as lgb  # type: ignore

        model = lgb.LGBMRegressor(
            n_estimators=220,
            learning_rate=0.06,
            num_leaves=31,
            subsample=0.85,
            colsample_bytree=0.85,
            random_state=seed,
            verbose=-1,
        )
        # Quick smoke test to ensure native libomp loads cleanly on macOS
        _x = np.array([[0.0, 1.0], [1.0, 0.0], [2.0, 3.0], [3.0, 2.0]])
        _y = np.array([1.0, 2.0, 3.0, 4.0])
        model.fit(_x, _y)
        return (
            lgb.LGBMRegressor(
                n_estimators=220,
                learning_rate=0.06,
                num_leaves=31,
                subsample=0.85,
                colsample_bytree=0.85,
                random_state=seed,
                verbose=-1,
            ),
            "LightGBM",
        )
    except Exception:
        return (
            HistGradientBoostingRegressor(
                max_iter=200,
                learning_rate=0.06,
                max_leaf_nodes=31,
                random_state=seed,
            ),
            "sklearn.HistGradientBoostingRegressor (fallback)",
        )


def _extract_feature_importances(model: Any, X_test: pd.DataFrame, y_test: np.ndarray) -> Dict[str, float]:
    """Extract normalized top feature importances for explainability."""
    if hasattr(model, "feature_importances_"):
        raw = np.asarray(model.feature_importances_, dtype=float)
        total = float(raw.sum()) or 1.0
        pairs = sorted(zip(FEATURE_COLUMNS, raw / total), key=lambda kv: kv[1], reverse=True)
        return {k: round(float(v), 4) for k, v in pairs[:8]}

    # Permutation importance fallback on subset for HistGradientBoostingRegressor
    rng = np.random.default_rng(42)
    sample_idx = rng.choice(len(X_test), size=min(1500, len(X_test)), replace=False)
    Xs = X_test.iloc[sample_idx].copy()
    ys = y_test[sample_idx]
    base_mae = float(mean_absolute_error(ys, model.predict(Xs)))
    deltas = []
    for col in FEATURE_COLUMNS:
        Xp = Xs.copy()
        Xp[col] = rng.permutation(Xp[col].to_numpy())
        imp = max(0.0, float(mean_absolute_error(ys, model.predict(Xp))) - base_mae)
        deltas.append((col, imp))
    total = sum(v for _, v in deltas) or 1.0
    pairs = sorted(((k, v / total) for k, v in deltas), key=lambda kv: kv[1], reverse=True)
    return {k: round(float(v), 4) for k, v in pairs[:8]}


def train_and_save_models() -> Dict[str, Any]:
    """Load frozen synthetic dataset, train SEC & Mn-recovery soft-sensors, persist artifacts."""
    if not DB_PATH.exists():
        build_and_save_dataset()

    with sqlite3.connect(DB_PATH) as conn:
        df = pd.read_sql_query("SELECT * FROM historical_telemetry ORDER BY step_idx, furnace_id", conn)

    X = build_features(df)
    y_sec = df["target_sec_kwh_t"].to_numpy(dtype=float)
    y_mn = df["target_mn_recovery_pct"].to_numpy(dtype=float)

    # Strict chronological time split: first 80% steps train, last 20% steps test
    max_step = int(df["step_idx"].max())
    split_step = int(max_step * 0.80)
    train_mask = (df["step_idx"] <= split_step).to_numpy()
    test_mask = ~train_mask

    X_train, X_test = X.loc[train_mask], X.loc[test_mask]
    y_sec_train, y_sec_test = y_sec[train_mask], y_sec[test_mask]
    y_mn_train, y_mn_test = y_mn[train_mask], y_mn[test_mask]

    sec_model, backend_name = _create_regressor(seed=42)
    mn_model, _ = _create_regressor(seed=43)

    sec_model.fit(X_train, y_sec_train)
    mn_model.fit(X_train, y_mn_train)

    sec_pred = sec_model.predict(X_test)
    mn_pred = mn_model.predict(X_test)

    sec_metrics = {
        "target": "SEC",
        "unit": "kWh/t",
        "mae": round(float(mean_absolute_error(y_sec_test, sec_pred)), 2),
        "rmse": round(float(root_mean_squared_error(y_sec_test, sec_pred)), 2),
        "r2": round(float(r2_score(y_sec_test, sec_pred)), 4),
        "train_rows": int(train_mask.sum()),
        "test_rows": int(test_mask.sum()),
    }
    mn_metrics = {
        "target": "Mn Recovery",
        "unit": "%",
        "mae": round(float(mean_absolute_error(y_mn_test, mn_pred)), 3),
        "rmse": round(float(root_mean_squared_error(y_mn_test, mn_pred)), 3),
        "r2": round(float(r2_score(y_mn_test, mn_pred)), 4),
        "train_rows": int(train_mask.sum()),
        "test_rows": int(test_mask.sum()),
    }

    top_features = _extract_feature_importances(sec_model, X_test, y_sec_test)

    meta = json.loads(METADATA_PATH.read_text(encoding="utf-8")) if METADATA_PATH.exists() else {}
    metrics_payload = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "ml_backend": backend_name,
        "dataset_days": int(meta.get("days", 90)),
        "step_minutes": int(meta.get("step_minutes", 30)),
        "lab_delay_hours_range": "2–4 hours",
        "leakage_prevention": "Chronological 80/20 time split; all LIMS features strictly lagged by 2–4h (4–8 steps).",
        "sec_model": sec_metrics,
        "mn_recovery_model": mn_metrics,
        "top_sec_features": top_features,
        "data_note": "Trained on frozen synthetic 12-furnace SAF dataset calibrated to Zestafoni figures [Assumption].",
    }

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "sec_model": sec_model,
            "mn_model": mn_model,
            "feature_columns": FEATURE_COLUMNS,
            "ml_backend": backend_name,
        },
        MODEL_PATH,
    )
    METRICS_PATH.write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")
    return metrics_payload


if __name__ == "__main__":
    result = train_and_save_models()
    print(json.dumps(result, indent=2))
