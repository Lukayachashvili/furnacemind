"""Physics-based Submerged Arc Furnace (SAF) synthetic model.

IMPORTANT DISCLOSURE:
All furnace physics coefficients and synthetic profiles are marked as
synthetic/calibrated [Assumption], calibrated against published Zestafoni
plant facts [Verified] and smelter interview observations [Contact]:
- 12 electric arc furnaces installed [Verified], 11 operating [Contact]
- Furnace No. 26 rated 22.5 MW [Verified]
- Specific energy consumption (SEC): 4.5–4.9 MWh/t baseline [Contact]
- Industry SiMn benchmark: 3,800–4,500+ kWh/t [Industry]
- Production rate: ~4.5–5.5 t/h per active furnace (~68 t/day or ~8.5 t/tap [Contact])
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Tuple
import math
import numpy as np


NOMINAL_MW = 22.5  # Verified for Zestafoni rebuilt Furnace No. 26; applied across fleet [Assumption]
CO2_KG_PER_KWH_GEORGIA = 0.18  # Approximate Georgia marginal grid factor [Assumption]


@dataclass(frozen=True)
class FurnaceProfile:
    id: int
    code: str
    name: str
    nominal_mw: float
    base_efficiency_offset_kwh_t: float  # Structural aging/size offset (hidden in real plant)
    base_mn_recovery_offset_pct: float
    default_active: bool
    default_tap: int
    default_electrode_depth_m: float
    default_imbalance_pct: float
    upgrade_note: str


# Calibrated 12-furnace fleet [Assumption]:
# 11 operating (F-01..F-11), 1 scheduled standby/relining slot (F-12),
# matching 12 installed [Verified] / 11 operating [Contact].
# F-04 carries an active phase-imbalance precursor for the live hackathon demo.
FURNACE_PROFILES: List[FurnaceProfile] = [
    FurnaceProfile(1, "F-01", "Furnace #1 (Legacy)", 22.5, 95.0, -0.7, True, 14, 1.32, 3.2, "Standard SAF"),
    FurnaceProfile(2, "F-02", "Furnace #2 (Legacy)", 22.5, 65.0, -0.4, True, 14, 1.38, 2.8, "Standard SAF"),
    FurnaceProfile(3, "F-03", "Furnace #3 (Mid-Life)", 22.5, 40.0, -0.1, True, 15, 1.42, 2.5, "Standard SAF"),
    FurnaceProfile(4, "F-04", "Furnace #4 (Alert Unit)", 22.5, 140.0, -1.2, True, 16, 1.18, 11.4, "Active phase imbalance demo unit"),
    FurnaceProfile(5, "F-05", "Furnace #5 (Legacy)", 22.5, 80.0, -0.5, True, 14, 1.34, 3.6, "Standard SAF"),
    FurnaceProfile(6, "F-06", "Furnace #6 (Mid-Life)", 22.5, 20.0, 0.2, True, 15, 1.46, 2.1, "Standard SAF"),
    FurnaceProfile(7, "F-07", "Furnace #7 (Watch Unit)", 22.5, 110.0, -0.9, True, 15, 1.24, 6.8, "Elevated slag/imbalance watch"),
    FurnaceProfile(8, "F-08", "Furnace #8 (Mid-Life)", 22.5, 30.0, 0.1, True, 14, 1.44, 2.4, "Standard SAF"),
    FurnaceProfile(9, "F-09", "Furnace #9 (Legacy)", 22.5, 75.0, -0.5, True, 14, 1.36, 3.0, "Standard SAF"),
    FurnaceProfile(10, "F-10", "Furnace #26 (Upgraded)", 22.5, -95.0, 1.1, True, 14, 1.54, 1.7, "Rebuilt 22.5 MW w/ Elkem refractory [Verified]"),
    FurnaceProfile(11, "F-11", "Furnace #28 (Modern)", 22.5, -110.0, 1.3, True, 14, 1.56, 1.5, "Modernized high-efficiency unit [Verified]"),
    FurnaceProfile(12, "F-12", "Furnace #12 (Standby)", 22.5, 55.0, -0.3, False, 10, 1.10, 0.0, "Scheduled electrode/relining standby (11/12 operating [Contact])"),
]


def get_furnace_profile(furnace_id: int) -> FurnaceProfile:
    for p in FURNACE_PROFILES:
        if p.id == furnace_id:
            return p
    raise ValueError(f"Unknown furnace_id: {furnace_id}. Expected 1..12.")


def tap_to_line_voltage(tap_pos: int) -> float:
    """Secondary phase-to-neutral voltage (V) from transformer tap position (10..18).

    Typical SiMn SAF secondary voltage spans ~150–215 V [Industry / Assumption].
    """
    clamped = max(10, min(18, int(tap_pos)))
    return 148.0 + (clamped - 10) * 8.2


def compute_electrical_state(
    tap_pos: int,
    electrode_depth_m: float,
    coke_kg: float,
    ore_kg: float,
    phase_imbalance_pct: float,
    is_active: bool = True,
    rng: np.random.Generator | None = None,
) -> Dict[str, object]:
    """Compute realistic 3-phase electrical parameters (U, I, R=U/I, cosφ, MW).

    Physics relations [Industry / Assumption]:
    - Higher coke ratio lowers charge bed resistance R.
    - Deeper electrode immersion lowers arc impedance and improves cosφ.
    - Phase imbalance causes asymmetric phase currents I_a, I_b, I_c and lowers cosφ.
    - R = U / I (in mOhm, where U in V and I in kA -> V / kA = mOhm).
    """
    if not is_active:
        return {
            "phase_voltages_v": [0.0, 0.0, 0.0],
            "phase_currents_ka": [0.0, 0.0, 0.0],
            "resistance_mohm": 0.0,
            "cos_phi": 0.0,
            "active_mw": 0.0,
        }

    noise = (lambda s: float(rng.normal(0.0, s))) if rng is not None else (lambda s: 0.0)
    base_v = tap_to_line_voltage(tap_pos)
    coke_ratio = coke_kg / max(ore_kg, 1.0)

    # Base bed resistance ~3.7–4.6 mOhm depending on coke conductivity and electrode depth
    r_base = 4.35 - 1.8 * (coke_ratio - 0.24) - 0.55 * (electrode_depth_m - 1.40) + noise(0.04)
    r_base = float(np.clip(r_base, 3.1, 5.4))

    # Three-phase voltages (slight transformer/bus asymmetry)
    v_a = base_v * (1.0 + 0.005 * (phase_imbalance_pct / 10.0) + noise(0.003))
    v_b = base_v * (1.0 - 0.004 * (phase_imbalance_pct / 10.0) + noise(0.003))
    v_c = base_v * (1.0 - 0.001 * (phase_imbalance_pct / 10.0) + noise(0.003))

    # Phase resistances diverge under phase imbalance (e.g., broken/short electrode or crusting)
    asym = phase_imbalance_pct / 100.0
    r_a = r_base * (1.0 - 0.75 * asym)
    r_b = r_base * (1.0 + 0.85 * asym)
    r_c = r_base * (1.0 - 0.10 * asym)

    # Ohm's law per phase: I (kA) = U (V) / R (mOhm)
    i_a = float(np.clip(v_a / max(r_a, 1.5), 25.0, 68.0))
    i_b = float(np.clip(v_b / max(r_b, 1.5), 25.0, 68.0))
    i_c = float(np.clip(v_c / max(r_c, 1.5), 25.0, 68.0))

    # Power factor cosφ degrades with shallow electrodes and phase imbalance
    cos_phi = 0.85 - 0.0045 * phase_imbalance_pct + 0.04 * (electrode_depth_m - 1.40) + noise(0.005)
    cos_phi = float(np.clip(cos_phi, 0.71, 0.90))

    # 3-phase active power P = sum(V_ph * I_ph) * cos_phi / 1000 (MW)
    apparent_mva = (v_a * i_a + v_b * i_b + v_c * i_c) / 1000.0
    active_mw = float(np.clip(apparent_mva * cos_phi, 14.5, 24.5))
    mean_r = float(np.mean([v_a / i_a, v_b / i_b, v_c / i_c]))

    return {
        "phase_voltages_v": [round(v_a, 1), round(v_b, 1), round(v_c, 1)],
        "phase_currents_ka": [round(i_a, 2), round(i_b, 2), round(i_c, 2)],
        "resistance_mohm": round(mean_r, 3),
        "cos_phi": round(cos_phi, 3),
        "active_mw": round(active_mw, 2),
    }


def compute_metallurgical_balance(
    ore_kg: float,
    quartzite_kg: float,
    coke_kg: float,
    dolomite_kg: float,
    ore_mn_pct: float,
    ore_sio2_pct: float,
    ore_moisture_pct: float,
    coke_cfix_pct: float,
    tap_pos: int,
    electrode_depth_m: float,
    phase_imbalance_pct: float,
    furnace_efficiency_offset_kwh_t: float = 0.0,
    furnace_mn_offset_pct: float = 0.0,
    active_mw: float = NOMINAL_MW,
    rounded: bool = True,
) -> Dict[str, float]:
    """Stoichiometric + empirical SAF mass/energy balance for SiMn65 [Assumption].

    Calibrated to Zestafoni actuals:
    - SEC baseline: 4,500–4,900 kWh/t (4.5–4.9 MWh/t) [Contact]
    - Production rate: ~4.5–5.5 t/h at ~22.5 MW nominal [Assumption]
    - Slag basicity B = (CaO + MgO) / SiO2 target ~0.62–0.85 [Industry]
    - SiMn65 spec: Mn >= 65.0%, Si in [16.0%, 20.0%] [Industry]
    """
    dry_ore_kg = ore_kg * (1.0 - ore_moisture_pct / 100.0)
    mn_in_kg = dry_ore_kg * (ore_mn_pct / 100.0)
    # Typical gangue assumptions for beneficiated Chiatura Mn concentrate [Assumption]
    ore_cao_mgo_pct = 4.5
    ore_fe_pct = 4.8
    ore_al2o3_pct = 3.8

    # Oxide inputs (kg per 1,000 kg ore charge)
    sio2_in_kg = dry_ore_kg * (ore_sio2_pct / 100.0) + quartzite_kg * 0.96 + coke_kg * 0.05
    cao_mgo_in_kg = dry_ore_kg * (ore_cao_mgo_pct / 100.0) + dolomite_kg * 0.52
    al2o3_in_kg = dry_ore_kg * (ore_al2o3_pct / 100.0) + coke_kg * 0.02
    fe_in_kg = dry_ore_kg * (ore_fe_pct / 100.0) + 4.0

    # Fixed carbon available for MnO + SiO2 reduction (includes pre-reduction & Boudouard demand)
    c_fixed_kg = coke_kg * (coke_cfix_pct / 100.0)
    target_mn_reduced = mn_in_kg * 0.785
    target_si_reduced = max(1.0, target_mn_reduced * (17.5 / 66.0))
    stoich_c_need = 0.42 * target_mn_reduced + 0.95 * target_si_reduced
    c_ratio = c_fixed_kg / max(stoich_c_need, 1.0)

    # SiO2 reduction fraction (~42–48% of total burden SiO2 reduces into SiMn65 metal)
    si_reduction_frac = float(np.clip(0.45 + 0.20 * (c_ratio - 1.00) + 0.010 * (tap_pos - 14), 0.30, 0.62))
    sio2_reduced_kg = sio2_in_kg * si_reduction_frac
    sio2_slag_kg = max(sio2_in_kg - sio2_reduced_kg, 45.0)
    slag_basicity = cao_mgo_in_kg / sio2_slag_kg

    # Manganese recovery (%) depends on basicity (optimal ~0.74), carbon balance (optimal ~1.02),
    # electrode immersion, and phase stability.
    mn_recovery = (
        79.2
        + furnace_mn_offset_pct
        - 16.0 * (slag_basicity - 0.74) ** 2
        - 22.0 * (c_ratio - 1.02) ** 2
        + 2.4 * (electrode_depth_m - 1.40)
        - 0.18 * phase_imbalance_pct
        - 0.12 * max(0.0, ore_moisture_pct - 6.0)
    )
    mn_recovery = float(np.clip(mn_recovery, 68.0, 86.5))

    mn_metal_kg = mn_in_kg * (mn_recovery / 100.0)
    # Atomic weight ratio Si / SiO2 = 28.085 / 60.08 = 0.4675
    si_metal_kg = sio2_reduced_kg * 0.4675
    fe_metal_kg = fe_in_kg * 0.95
    metal_base_kg = mn_metal_kg + si_metal_kg + fe_metal_kg
    c_metal_kg = metal_base_kg * 0.017  # ~1.7% C in SiMn65
    metal_total_kg = max(metal_base_kg + c_metal_kg, 50.0)

    alloy_mn_pct = 100.0 * mn_metal_kg / metal_total_kg
    alloy_si_pct = 100.0 * si_metal_kg / metal_total_kg

    # Unreduced MnO enters slag (MnO/Mn = 70.94/54.94 = 1.291)
    mno_slag_kg = (mn_in_kg - mn_metal_kg) * 1.291
    slag_total_kg = sio2_slag_kg + cao_mgo_in_kg + al2o3_in_kg + mno_slag_kg
    slag_to_metal = slag_total_kg / metal_total_kg
    slag_mno_pct = 100.0 * mno_slag_kg / max(slag_total_kg, 1.0)

    # Specific Energy Consumption (kWh/t of SiMn alloy):
    # Calibrated so baseline fleet sits squarely in 4,500–4,900 kWh/t [Contact]
    # and optimized burden + stable operation pulls toward 4,300–4,550 kWh/t [Assumption].
    sec_kwh_t = (
        4160.0
        + furnace_efficiency_offset_kwh_t
        + 420.0 * max(0.0, slag_to_metal - 0.72)            # Slag melting energy (~500 kWh/t slag)
        + 45.0 * max(0.0, alloy_si_pct - 16.5)              # Extra endothermic Si reduction above min spec
        + 26.0 * max(0.0, ore_moisture_pct - 5.0)           # Moisture evaporation & burden cooling
        + 24.0 * phase_imbalance_pct                        # Electrical & crater imbalance losses
        + 320.0 * max(0.0, 1.48 - electrode_depth_m)        # Shallow electrode top-heat loss
        + 520.0 * (c_ratio - 1.02) ** 2                     # Off-stoichiometric carbon penalty
        + 460.0 * (slag_basicity - 0.74) ** 2               # Suboptimal slag viscosity/chemistry penalty
        + 18.0 * max(0.0, tap_pos - 14)                     # High-tap arc heat loss
    )
    sec_kwh_t = float(np.clip(sec_kwh_t, 3850.0, 5350.0))

    # Production rate (t/h) = active_mw * 1000 / sec_kwh_t -> ~4.5–5.5 t/h at 22.5 MW
    production_tph = (active_mw * 1000.0) / sec_kwh_t if active_mw > 0 else 0.0

    if not rounded:
        return {
            "sec_kwh_t": sec_kwh_t,
            "mn_recovery_pct": mn_recovery,
            "alloy_mn_pct": alloy_mn_pct,
            "alloy_si_pct": alloy_si_pct,
            "slag_basicity": slag_basicity,
            "slag_mno_pct": slag_mno_pct,
            "slag_to_metal": slag_to_metal,
            "c_ratio": c_ratio,
            "production_tph": production_tph,
        }

    return {
        "sec_kwh_t": round(sec_kwh_t, 1),
        "mn_recovery_pct": round(mn_recovery, 2),
        "alloy_mn_pct": round(alloy_mn_pct, 2),
        "alloy_si_pct": round(alloy_si_pct, 2),
        "slag_basicity": round(slag_basicity, 3),
        "slag_mno_pct": round(slag_mno_pct, 2),
        "slag_to_metal": round(slag_to_metal, 3),
        "c_ratio": round(c_ratio, 3),
        "production_tph": round(production_tph, 2),
    }


def default_charge_recipe(ore_mn_pct: float = 36.0, ore_sio2_pct: float = 21.0) -> Tuple[float, float, float, float]:
    """Plant-style textbook baseline charge recipe (kg per 1,000 kg ore) targeting SiMn65 [Assumption]."""
    ore_kg = 1000.0
    # Baseline plant aims conservatively at higher Si safety margin & slightly excess quartzite/flux
    quartzite_kg = float(np.clip(118.0 - 4.0 * (ore_sio2_pct - 21.0), 60.0, 185.0))
    coke_kg = float(np.clip(218.0 + 3.2 * (ore_mn_pct - 36.0), 165.0, 275.0))
    dolomite_kg = 126.0
    return (round(ore_kg, 1), round(quartzite_kg, 1), round(coke_kg, 1), round(dolomite_kg, 1))


def compute_efficiency_score(sec_kwh_t: float, phase_imbalance_pct: float, is_active: bool) -> int:
    """0–100 operator efficiency score derived from SEC and electrical stability."""
    if not is_active:
        return 0
    # 4,400 kWh/t -> ~96, 4,900 kWh/t -> ~60, minus imbalance penalty
    raw = 100.0 - (sec_kwh_t - 4320.0) * 0.068 - phase_imbalance_pct * 1.4
    return int(np.clip(round(raw), 15, 99))
