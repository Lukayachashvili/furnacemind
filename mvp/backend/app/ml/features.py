"""Leak-free physics-informed feature engineering for the Metallurgical Soft-Sensor.

Only uses:
1. Real-time observable PLC/SCADA telemetry at timestamp t
2. Current ore batch analysis & feeder weights
3. LIMS lab values strictly lagged by 2–4 hours (`prev_lab_*`)
4. Public textbook stoichiometric features (never hidden simulator efficiency offsets)
"""

from __future__ import annotations

from typing import List
import numpy as np
import pandas as pd


FEATURE_COLUMNS: List[str] = [
    "furnace_id",
    "active_mw",
    "tap_pos",
    "electrode_depth_m",
    "cos_phi",
    "resistance_mohm",
    "i_a_ka",
    "i_b_ka",
    "i_c_ka",
    "phase_current_spread_ka",
    "phase_imbalance_pct",
    "ore_kg",
    "quartzite_kg",
    "coke_kg",
    "dolomite_kg",
    "ore_mn_pct",
    "ore_sio2_pct",
    "ore_moisture_pct",
    "coke_cfix_pct",
    "coke_to_ore_ratio",
    "flux_to_silica_ratio",
    "textbook_basicity_est",
    "textbook_c_ratio_est",
    "textbook_sec_baseline_kwh_t",
    "prev_lab_sec_kwh_t",
    "prev_lab_mn_recovery_pct",
    "prev_lab_alloy_si_pct",
    "prev_lab_slag_basicity",
    "prev_lab_slag_mno_pct",
    "lab_delay_min",
]


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    """Compute public physics-informed features strictly without target leakage."""
    out = pd.DataFrame(index=df.index)

    for col in [
        "furnace_id",
        "active_mw",
        "tap_pos",
        "electrode_depth_m",
        "cos_phi",
        "resistance_mohm",
        "i_a_ka",
        "i_b_ka",
        "i_c_ka",
        "phase_imbalance_pct",
        "ore_kg",
        "quartzite_kg",
        "coke_kg",
        "dolomite_kg",
        "ore_mn_pct",
        "ore_sio2_pct",
        "ore_moisture_pct",
        "coke_cfix_pct",
        "prev_lab_sec_kwh_t",
        "prev_lab_mn_recovery_pct",
        "prev_lab_alloy_si_pct",
        "prev_lab_slag_basicity",
        "prev_lab_slag_mno_pct",
        "lab_delay_min",
    ]:
        out[col] = df[col].astype(float)

    # Observable 3-phase current spread (key early indicator of phase imbalance / collapse)
    i_vals = np.vstack([out["i_a_ka"].to_numpy(), out["i_b_ka"].to_numpy(), out["i_c_ka"].to_numpy()])
    out["phase_current_spread_ka"] = np.max(i_vals, axis=0) - np.min(i_vals, axis=0)

    # Public textbook stoichiometric ratios (no hidden simulator parameters)
    dry_ore = out["ore_kg"] * (1.0 - out["ore_moisture_pct"] / 100.0)
    mn_in = dry_ore * (out["ore_mn_pct"] / 100.0)
    sio2_in = dry_ore * (out["ore_sio2_pct"] / 100.0) + out["quartzite_kg"] * 0.96 + out["coke_kg"] * 0.05
    cao_mgo_in = dry_ore * 0.045 + out["dolomite_kg"] * 0.52
    c_fixed = out["coke_kg"] * (out["coke_cfix_pct"] / 100.0)

    stoich_c = np.maximum(0.42 * (mn_in * 0.785) + 0.95 * (mn_in * 0.785 * (17.5 / 66.0)), 1.0)
    out["coke_to_ore_ratio"] = out["coke_kg"] / np.maximum(out["ore_kg"], 1.0)
    out["flux_to_silica_ratio"] = out["dolomite_kg"] / np.maximum(sio2_in, 1.0)
    out["textbook_basicity_est"] = cao_mgo_in / np.maximum(sio2_in * 0.49, 1.0)
    out["textbook_c_ratio_est"] = c_fixed / stoich_c

    # Public textbook energy estimate (fixed textbook coefficients, no hidden furnace offset)
    out["textbook_sec_baseline_kwh_t"] = (
        4180.0
        + 25.0 * np.maximum(0.0, out["ore_moisture_pct"] - 5.0)
        + 22.0 * out["phase_imbalance_pct"]
        + 300.0 * np.maximum(0.0, 1.48 - out["electrode_depth_m"])
    )

    return out[FEATURE_COLUMNS]
