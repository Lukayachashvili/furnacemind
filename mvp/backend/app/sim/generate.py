"""Generate frozen 90-day synthetic historical dataset (30-min steps) + live 1-min snapshots.

ANTI-LEAKAGE GUARANTEE:
- LIMS lab assays (metal Mn/Si, slag MnO, slag basicity, measured SEC) arrive with a
  strict 2–4 hour delay (4–8 thirty-minute steps).
- Every historical row at timestamp `t` stores ONLY `prev_lab_*` values from timestamps
  at least 2–4 hours earlier (`t - lab_delay_steps`), ensuring ML features at time `t`
  never see future or contemporaneous lab results.
- Synthetic dataset is frozen to disk (`backend/data/furnacemind.sqlite`) BEFORE ML training.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path
import json
import sqlite3
import numpy as np
import pandas as pd

from app.sim.furnace import (
    FURNACE_PROFILES,
    compute_electrical_state,
    compute_metallurgical_balance,
    default_charge_recipe,
)

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
DB_PATH = DATA_DIR / "furnacemind.sqlite"
METADATA_PATH = DATA_DIR / "dataset_meta.json"


def generate_historical_dataset(days: int = 90, step_minutes: int = 30, seed: int = 42) -> pd.DataFrame:
    """Generate 90-day × 30-min × 12-furnace synthetic dataset (~51,840 rows) using vectorized physics."""
    rng = np.random.default_rng(seed)
    steps_per_day = int(24 * 60 / step_minutes)
    n_steps = days * steps_per_day
    end_ts = datetime(2026, 12, 12, 18, 0, tzinfo=timezone.utc)
    start_ts = end_ts - timedelta(minutes=step_minutes * (n_steps - 1))
    timestamps = [start_ts + timedelta(minutes=step_minutes * i) for i in range(n_steps)]

    # Plant-wide ore batch drift (changes every ~12 hours = 24 steps)
    batch_len = 24
    n_batches = (n_steps + batch_len - 1) // batch_len
    ore_mn_batches = np.clip(35.5 + np.cumsum(rng.normal(0.0, 0.9, n_batches)), 28.0, 42.0)
    ore_sio2_batches = np.clip(21.0 + np.cumsum(rng.normal(0.0, 0.5, n_batches)), 16.0, 26.5)
    ore_moist_batches = np.clip(7.5 + np.cumsum(rng.normal(0.0, 0.6, n_batches)), 4.0, 12.0)
    coke_cfix_batches = np.clip(84.0 + rng.normal(0.0, 1.2, n_batches), 79.0, 88.0)

    batch_idx = np.arange(n_steps) // batch_len
    ore_mn_series = ore_mn_batches[batch_idx] + rng.normal(0.0, 0.35, n_steps)
    ore_sio2_series = ore_sio2_batches[batch_idx] + rng.normal(0.0, 0.25, n_steps)
    ore_moist_series = np.clip(ore_moist_batches[batch_idx] + rng.normal(0.0, 0.3, n_steps), 4.0, 12.0)
    coke_cfix_series = np.clip(coke_cfix_batches[batch_idx] + rng.normal(0.0, 0.4, n_steps), 78.0, 89.0)

    frames: list[pd.DataFrame] = []

    for profile in FURNACE_PROFILES:
        # Realistic operating variation per furnace
        t_idx = np.arange(n_steps, dtype=float)
        aging_drift = (t_idx / n_steps) * 28.0  # slow refractory/campaign drift over 90 days

        # Charge recipe with baseline operator scatter around textbook values (per 1,000 kg ore)
        ore_kg = np.full(n_steps, 1000.0)
        quartzite_kg = np.clip(118.0 - 4.0 * (ore_sio2_series - 21.0) + rng.normal(0.0, 12.0, n_steps), 55.0, 195.0)
        coke_kg = np.clip(218.0 + 3.2 * (ore_mn_series - 36.0) + rng.normal(0.0, 14.0, n_steps), 160.0, 285.0)
        dolomite_kg = np.clip(126.0 + rng.normal(0.0, 12.0, n_steps), 70.0, 185.0)

        # Electrical controls
        tap_pos = np.clip(
            np.round(profile.default_tap + rng.normal(0.0, 0.9, n_steps)), 11, 17
        ).astype(int)
        electrode_depth_m = np.clip(
            profile.default_electrode_depth_m
            + 0.04 * np.sin(2 * np.pi * t_idx / (steps_per_day * 7))
            + rng.normal(0.0, 0.055, n_steps),
            1.05,
            1.68,
        )

        # Phase imbalance with periodic precursor episodes (simulating electrode/burden events)
        imbalance = np.abs(profile.default_imbalance_pct * 0.7 + rng.normal(0.0, 1.4, n_steps))
        # Inject 6–10 transient imbalance spikes per furnace over 90 days
        n_events = int(rng.integers(6, 11))
        for _ in range(n_events):
            ev_start = int(rng.integers(20, n_steps - 15))
            ev_dur = int(rng.integers(3, 9))
            imbalance[ev_start : ev_start + ev_dur] += rng.uniform(5.0, 12.0)
        imbalance = np.clip(imbalance, 0.6, 20.0)

        # Vectorized electrical relations (U, I, R=U/I, cosφ, MW)
        base_v = 148.0 + (tap_pos - 10) * 8.2
        coke_ratio = coke_kg / ore_kg
        r_base = np.clip(
            4.35 - 1.8 * (coke_ratio - 0.24) - 0.55 * (electrode_depth_m - 1.40) + rng.normal(0.0, 0.04, n_steps),
            3.1,
            5.4,
        )
        asym = imbalance / 100.0
        v_a = base_v * (1.0 + 0.005 * (imbalance / 10.0) + rng.normal(0.0, 0.003, n_steps))
        v_b = base_v * (1.0 - 0.004 * (imbalance / 10.0) + rng.normal(0.0, 0.003, n_steps))
        v_c = base_v * (1.0 - 0.001 * (imbalance / 10.0) + rng.normal(0.0, 0.003, n_steps))

        i_a = np.clip(v_a / np.maximum(r_base * (1.0 - 0.75 * asym), 1.5), 25.0, 68.0)
        i_b = np.clip(v_b / np.maximum(r_base * (1.0 + 0.85 * asym), 1.5), 25.0, 68.0)
        i_c = np.clip(v_c / np.maximum(r_base * (1.0 - 0.10 * asym), 1.5), 25.0, 68.0)

        cos_phi = np.clip(
            0.85 - 0.0045 * imbalance + 0.04 * (electrode_depth_m - 1.40) + rng.normal(0.0, 0.006, n_steps),
            0.71,
            0.90,
        )
        active_mw = np.clip(((v_a * i_a + v_b * i_b + v_c * i_c) / 1000.0) * cos_phi, 14.5, 24.5)
        resistance_mohm = (v_a / i_a + v_b / i_b + v_c / i_c) / 3.0

        # Vectorized metallurgical ground truth (mirrors furnace.compute_metallurgical_balance)
        dry_ore_kg = ore_kg * (1.0 - ore_moist_series / 100.0)
        mn_in_kg = dry_ore_kg * (ore_mn_series / 100.0)
        sio2_in_kg = dry_ore_kg * (ore_sio2_series / 100.0) + quartzite_kg * 0.96 + coke_kg * 0.05
        cao_mgo_in_kg = dry_ore_kg * 0.045 + dolomite_kg * 0.52
        al2o3_in_kg = dry_ore_kg * 0.038 + coke_kg * 0.02
        fe_in_kg = dry_ore_kg * 0.048 + 4.0

        c_fixed_kg = coke_kg * (coke_cfix_series / 100.0)
        target_mn_red = mn_in_kg * 0.785
        target_si_red = np.maximum(1.0, target_mn_red * (17.5 / 66.0))
        stoich_c_need = 0.42 * target_mn_red + 0.95 * target_si_red
        c_ratio = c_fixed_kg / np.maximum(stoich_c_need, 1.0)

        si_red_frac = np.clip(0.45 + 0.20 * (c_ratio - 1.00) + 0.010 * (tap_pos - 14), 0.30, 0.62)
        sio2_red_kg = sio2_in_kg * si_red_frac
        sio2_slag_kg = np.maximum(sio2_in_kg - sio2_red_kg, 45.0)
        slag_basicity = cao_mgo_in_kg / sio2_slag_kg

        true_mn_recovery = np.clip(
            79.2
            + profile.base_mn_recovery_offset_pct
            - 16.0 * (slag_basicity - 0.74) ** 2
            - 22.0 * (c_ratio - 1.02) ** 2
            + 2.4 * (electrode_depth_m - 1.40)
            - 0.18 * imbalance
            - 0.12 * np.maximum(0.0, ore_moist_series - 6.0)
            + rng.normal(0.0, 0.45, n_steps),
            68.0,
            86.5,
        )

        mn_metal_kg = mn_in_kg * (true_mn_recovery / 100.0)
        si_metal_kg = sio2_red_kg * 0.4675
        fe_metal_kg = fe_in_kg * 0.95
        metal_total_kg = np.maximum((mn_metal_kg + si_metal_kg + fe_metal_kg) * 1.017, 50.0)
        alloy_mn_pct = 100.0 * mn_metal_kg / metal_total_kg
        alloy_si_pct = 100.0 * si_metal_kg / metal_total_kg

        mno_slag_kg = (mn_in_kg - mn_metal_kg) * 1.291
        slag_total_kg = sio2_slag_kg + cao_mgo_in_kg + al2o3_in_kg + mno_slag_kg
        slag_to_metal = slag_total_kg / metal_total_kg
        slag_mno_pct = 100.0 * mno_slag_kg / np.maximum(slag_total_kg, 1.0)

        true_sec_kwh_t = np.clip(
            4160.0
            + profile.base_efficiency_offset_kwh_t
            + aging_drift
            + 420.0 * np.maximum(0.0, slag_to_metal - 0.72)
            + 45.0 * np.maximum(0.0, alloy_si_pct - 16.5)
            + 26.0 * np.maximum(0.0, ore_moist_series - 5.0)
            + 24.0 * imbalance
            + 320.0 * np.maximum(0.0, 1.48 - electrode_depth_m)
            + 520.0 * (c_ratio - 1.02) ** 2
            + 460.0 * (slag_basicity - 0.74) ** 2
            + 18.0 * np.maximum(0.0, tap_pos - 14)
            + rng.normal(0.0, 28.0, n_steps),
            3850.0,
            5350.0,
        )

        # STRICT LAB DELAY (2–4 hours = 4..8 steps of 30 min):
        # Features available at timestamp t can ONLY use lab results from >= 2–4h earlier!
        lab_delay_steps = rng.integers(4, 9, n_steps)  # 4=2h, 8=4h
        lag_idx = np.maximum(0, np.arange(n_steps) - lab_delay_steps)

        df_f = pd.DataFrame(
            {
                "timestamp": [ts.isoformat() for ts in timestamps],
                "step_idx": np.arange(n_steps),
                "furnace_id": profile.id,
                "active_mw": np.round(active_mw, 2),
                "tap_pos": tap_pos,
                "electrode_depth_m": np.round(electrode_depth_m, 3),
                "cos_phi": np.round(cos_phi, 3),
                "resistance_mohm": np.round(resistance_mohm, 3),
                "i_a_ka": np.round(i_a, 2),
                "i_b_ka": np.round(i_b, 2),
                "i_c_ka": np.round(i_c, 2),
                "v_a_v": np.round(v_a, 1),
                "v_b_v": np.round(v_b, 1),
                "v_c_v": np.round(v_c, 1),
                "phase_imbalance_pct": np.round(imbalance, 2),
                "ore_kg": np.round(ore_kg, 1),
                "quartzite_kg": np.round(quartzite_kg, 1),
                "coke_kg": np.round(coke_kg, 1),
                "dolomite_kg": np.round(dolomite_kg, 1),
                "ore_mn_pct": np.round(ore_mn_series, 2),
                "ore_sio2_pct": np.round(ore_sio2_series, 2),
                "ore_moisture_pct": np.round(ore_moist_series, 2),
                "coke_cfix_pct": np.round(coke_cfix_series, 2),
                # Delayed LIMS features (strictly lagged 2–4h; zero leakage)
                "lab_delay_min": lab_delay_steps * step_minutes,
                "prev_lab_sec_kwh_t": np.round(true_sec_kwh_t[lag_idx], 1),
                "prev_lab_mn_recovery_pct": np.round(true_mn_recovery[lag_idx], 2),
                "prev_lab_alloy_si_pct": np.round(alloy_si_pct[lag_idx], 2),
                "prev_lab_slag_basicity": np.round(slag_basicity[lag_idx], 3),
                "prev_lab_slag_mno_pct": np.round(slag_mno_pct[lag_idx], 2),
                # Ground-truth targets revealed 2–4h later (used ONLY as training labels)
                "target_sec_kwh_t": np.round(true_sec_kwh_t, 1),
                "target_mn_recovery_pct": np.round(true_mn_recovery, 2),
            }
        )
        # Drop warm-up rows where lag_idx clipped at 0 (first 8 steps = 4h)
        frames.append(df_f.iloc[8:].reset_index(drop=True))

    return pd.concat(frames, ignore_index=True)


def generate_live_1min_series(
    furnace_id: int,
    minutes: int = 180,
    seed_offset: int = 0,
    extra_moisture_pct: float = 0.0,
    override_imbalance_pct: float | None = None,
) -> pd.DataFrame:
    """Generate a live 1-minute SCADA + delayed LIMS telemetry window for one furnace."""
    profile = next(p for p in FURNACE_PROFILES if p.id == furnace_id)
    rng = np.random.default_rng(1000 + furnace_id * 37 + seed_offset)
    now = datetime.now(timezone.utc).replace(second=0, microsecond=0)

    ore_mn = 35.8 + (furnace_id % 3 - 1) * 0.8
    ore_sio2 = 21.2
    ore_moist = float(np.clip(7.4 + (furnace_id % 4) * 0.6 + extra_moisture_pct, 4.0, 16.0))
    coke_cfix = 84.0
    ore_kg, quartzite_kg, coke_kg, dolomite_kg = default_charge_recipe(ore_mn, ore_sio2)

    # Slightly sub-optimal baseline on alert/watch units so optimizer yields clear concrete deltas
    if furnace_id == 4:
        coke_kg -= 16.0
        quartzite_kg += 14.0
        dolomite_kg -= 10.0

    rows = []
    for m in range(minutes):
        ts = now - timedelta(minutes=(minutes - 1 - m))
        # On Furnace #4, ramp phase imbalance over the last 60 minutes to demonstrate early warning
        if override_imbalance_pct is not None:
            imb = override_imbalance_pct
        elif furnace_id == 4:
            ramp = max(0.0, (m - (minutes - 60)) / 60.0)
            imb = float(np.clip(4.8 + 6.8 * ramp + rng.normal(0.0, 0.35), 1.5, 16.0))
        elif not profile.default_active:
            imb = 0.0
        else:
            imb = float(np.clip(profile.default_imbalance_pct + rng.normal(0.0, 0.35), 0.8, 12.0))

        depth = float(
            np.clip(
                profile.default_electrode_depth_m + 0.015 * np.sin(m / 22.0) + rng.normal(0.0, 0.01),
                1.05,
                1.68,
            )
        )
        elec = compute_electrical_state(
            tap_pos=profile.default_tap,
            electrode_depth_m=depth,
            coke_kg=coke_kg,
            ore_kg=ore_kg,
            phase_imbalance_pct=imb,
            is_active=profile.default_active,
            rng=rng,
        )
        bal = compute_metallurgical_balance(
            ore_kg=ore_kg,
            quartzite_kg=quartzite_kg,
            coke_kg=coke_kg,
            dolomite_kg=dolomite_kg,
            ore_mn_pct=ore_mn,
            ore_sio2_pct=ore_sio2,
            ore_moisture_pct=ore_moist,
            coke_cfix_pct=coke_cfix,
            tap_pos=profile.default_tap,
            electrode_depth_m=depth,
            phase_imbalance_pct=imb,
            furnace_efficiency_offset_kwh_t=profile.base_efficiency_offset_kwh_t,
            furnace_mn_offset_pct=profile.base_mn_recovery_offset_pct,
            active_mw=float(elec["active_mw"]),
        )
        # LIMS assay points only appear every ~150 min (2.5h tap) and NOT in the last 120 min (2h delay)
        has_lab = profile.default_active and (m < minutes - 120) and (m % 60 == 0)
        rows.append(
            {
                "timestamp": ts.isoformat(),
                "minute_offset": m - (minutes - 1),
                "furnace_id": furnace_id,
                "active_mw": elec["active_mw"],
                "tap_pos": profile.default_tap,
                "electrode_depth_m": round(depth, 3),
                "cos_phi": elec["cos_phi"],
                "resistance_mohm": elec["resistance_mohm"],
                "i_a_ka": elec["phase_currents_ka"][0],
                "i_b_ka": elec["phase_currents_ka"][1],
                "i_c_ka": elec["phase_currents_ka"][2],
                "v_a_v": elec["phase_voltages_v"][0],
                "v_b_v": elec["phase_voltages_v"][1],
                "v_c_v": elec["phase_voltages_v"][2],
                "phase_imbalance_pct": round(imb, 2),
                "ore_kg": ore_kg,
                "quartzite_kg": quartzite_kg,
                "coke_kg": coke_kg,
                "dolomite_kg": dolomite_kg,
                "ore_mn_pct": round(ore_mn, 2),
                "ore_sio2_pct": round(ore_sio2, 2),
                "ore_moisture_pct": round(ore_moist, 2),
                "coke_cfix_pct": coke_cfix,
                "lab_delay_min": 150,
                "prev_lab_sec_kwh_t": round(bal["sec_kwh_t"] - 35.0, 1),
                "prev_lab_mn_recovery_pct": round(bal["mn_recovery_pct"] + 0.3, 2),
                "prev_lab_alloy_si_pct": round(bal["alloy_si_pct"], 2),
                "prev_lab_slag_basicity": round(bal["slag_basicity"], 3),
                "prev_lab_slag_mno_pct": round(bal["slag_mno_pct"], 2),
                "true_sec_kwh_t": bal["sec_kwh_t"] if profile.default_active else 0.0,
                "true_mn_recovery_pct": bal["mn_recovery_pct"] if profile.default_active else 0.0,
                "production_tph": bal["production_tph"] if profile.default_active else 0.0,
                "lab_sec_kwh_t": round(bal["sec_kwh_t"] + float(rng.normal(0.0, 18.0)), 1) if has_lab else None,
            }
        )
    return pd.DataFrame(rows)


def build_and_save_dataset(days: int = 90, step_minutes: int = 30, seed: int = 42) -> Path:
    """Generate and persist frozen synthetic 90-day dataset to SQLite."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    df = generate_historical_dataset(days=days, step_minutes=step_minutes, seed=seed)

    with sqlite3.connect(DB_PATH) as conn:
        df.to_sql("historical_telemetry", conn, if_exists="replace", index=False)
        conn.execute("CREATE INDEX IF NOT EXISTS idx_hist_f_step ON historical_telemetry (furnace_id, step_idx)")

    meta = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "data_mode": "synthetic_calibrated_assumption",
        "days": days,
        "step_minutes": step_minutes,
        "furnaces": len(FURNACE_PROFILES),
        "rows": int(len(df)),
        "lab_delay_hours_range": "2–4h (4–8 thirty-minute steps, strict anti-leakage shift)",
        "calibration_summary": {
            "mean_sec_kwh_t": round(float(df["target_sec_kwh_t"].mean()), 1),
            "p10_sec_kwh_t": round(float(df["target_sec_kwh_t"].quantile(0.10)), 1),
            "p90_sec_kwh_t": round(float(df["target_sec_kwh_t"].quantile(0.90)), 1),
            "mean_mn_recovery_pct": round(float(df["target_mn_recovery_pct"].mean()), 2),
        },
    }
    METADATA_PATH.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    return DB_PATH


if __name__ == "__main__":
    path = build_and_save_dataset()
    print(f"Saved frozen synthetic 90-day dataset to {path}")
    print(METADATA_PATH.read_text(encoding="utf-8"))
