"""
FurnaceMind - silicomanganese furnace simulator (hackathon version)

Generates realistic melt records like the ones the plant keeps in its computer,
calibrated to figures from Zestafoni (plant contact, Dec 2026):
  - 11 furnaces, about 8 taps per furnace per day
  - 8-9 t metal and 6-7 t slag per tap
  - 4.5-4.9 MWh per ton of metal
  - recipe recalculated per ore batch, Si corrected with reductant after the lab result
  - off-spec metal is rare

Outputs:
  data/melts.csv   - what the plant would record (the model may read this)
  data/hidden.csv  - simulator's hidden truth (the model must NEVER read this;
                     only used for the recovery test)

All physics here is deliberately simplified. Numbers are plausible, not exact.
Freeze this file once calibration checks pass, before building the model.
"""

import os
import numpy as np
import pandas as pd

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
SEED = 42
N_FURNACES = 11
TAP_INTERVAL_H = 3.0            # 8 taps per furnace per day
START = pd.Timestamp("2025-03-20")   # plant restarted in March 2025
END = pd.Timestamp("2026-12-09")     # data export date: no records in the future
DAYS = (END - START).days            # ~21 months: train to 2026-09-20, test after

# Downtime
RELINE_DOWN_DAYS = (7, 14)      # furnace cold for relining (min, max days)
STOP_PROB_PER_TAP = 0.002       # unplanned stop (power cut, breakout, tapping hole)
STOP_TAPS = (2, 16)             # unplanned stop length in skipped taps (6 h - 2 days)
TAP_JITTER_MIN = 20             # tap time scatter around the 3 h schedule (sd, minutes)

# Product spec (silicomanganese grade, illustrative)
SPEC_MN_MIN = 65.0
SPEC_SI_MIN, SPEC_SI_MAX = 16.0, 19.0
SPEC_C_MAX = 2.0

# Molar mass ratios
MN_TO_MNO = 70.94 / 54.94
SI_IN_SIO2 = 28.09 / 60.08
FE_IN_FEO = 55.85 / 71.85

# Energy model (hidden truth). MWh per unit.
E_PER_T_METAL = 2.7             # base reduction + heating of metal
E_PER_T_SI = 6.0                # extra for reducing silicon (most energy-hungry)
E_PER_T_SLAG = 0.55             # heating and melting slag
E_PER_T_WATER = 0.7             # drying moisture
E_FIXED_LOSS = 2.5              # heat losses per tap (walls, top, cooling)

QUARTZITE_SIO2 = 0.97
COKE_FIXED_C = 0.85
FLUX_CAO = 0.55                 # dolomite-like flux
FLUX_MGO = 0.35

rng = np.random.default_rng(SEED)


# ---------------------------------------------------------------------------
# Ore batches: slow drift + jumps when the ore source changes
# ---------------------------------------------------------------------------
def make_ore_batches(n_days):
    """One ore batch every ~2 days, plant-wide. Returns DataFrame of TRUE composition (%)."""
    n = n_days // 2 + 1
    base = {"MnO": 46.0, "SiO2": 18.0, "FeO": 7.0, "CaO": 2.2,
            "MgO": 1.3, "Al2O3": 1.8, "P": 0.15}
    rows, state = [], dict(base)
    for i in range(n):
        if rng.random() < 1 / 30:          # ore source change every ~2 months
            state["MnO"] = base["MnO"] + rng.normal(0, 2.5)
            state["SiO2"] = base["SiO2"] + rng.normal(0, 2.0)
            state["CaO"] = base["CaO"] + rng.normal(0, 0.6)
        for k, sd in [("MnO", 0.5), ("SiO2", 0.4), ("FeO", 0.2), ("CaO", 0.15),
                      ("MgO", 0.08), ("Al2O3", 0.1), ("P", 0.005)]:
            state[k] += rng.normal(0, sd) + 0.05 * (base[k] - state[k])
        row = {k: max(v, 0.01) for k, v in state.items()}
        # moisture: wetter in the rainy season (simple seasonal wave)
        day = i * 2
        row["moisture"] = max(0.5, 4.0 + 2.0 * np.sin(2 * np.pi * day / 365) + rng.normal(0, 0.7))
        row["form"] = rng.choice(["sinter", "briquette", "lump"], p=[0.6, 0.25, 0.15])
        rows.append(row)
    return pd.DataFrame(rows)


# ---------------------------------------------------------------------------
# Hidden physics: what really happens in the furnace
# ---------------------------------------------------------------------------
def true_recoveries(coke_ratio, basicity, furnace, electrode_broken, temp_state, form):
    """Hidden manganese and silicon recoveries (fractions)."""
    rec_mn = (0.80 + 0.10 * (basicity - 0.4) + furnace["mn_offset"]
              - 0.02 * electrode_broken + 0.01 * temp_state)
    rec_si = (0.52 + 0.30 * (coke_ratio - 1.0) + 0.03 * temp_state
              + furnace["si_offset"] - 0.03 * electrode_broken)
    if form == "lump":
        rec_mn -= 0.01            # lumps: worse gas flow, slightly worse reduction
    return float(np.clip(rec_mn, 0.70, 0.88)), float(np.clip(rec_si, 0.30, 0.70))


def run_furnace_physics(charge, ore_true, furnace, electrode_broken, temp_state):
    """Charge (kg) + true ore analysis -> metal, slag, energy. All hidden truth."""
    ore_t = charge["kg_ore"] / 1000
    dry = ore_t * (1 - ore_true["moisture"] / 100)
    mn_in = dry * ore_true["MnO"] / 100 / MN_TO_MNO
    sio2_in = dry * ore_true["SiO2"] / 100 + charge["kg_quartzite"] / 1000 * QUARTZITE_SIO2
    fe_in = dry * ore_true["FeO"] / 100 * FE_IN_FEO
    cao = dry * ore_true["CaO"] / 100 + charge["kg_flux"] / 1000 * FLUX_CAO
    mgo = dry * ore_true["MgO"] / 100 + charge["kg_flux"] / 1000 * FLUX_MGO
    al2o3 = dry * ore_true["Al2O3"] / 100

    # carbon needed for full target reduction (stoichiometric), vs carbon supplied
    c_supplied = charge["kg_coke"] / 1000 * COKE_FIXED_C
    c_needed = mn_in * 0.80 * 12 / 54.94 + sio2_in * 0.5 * SI_IN_SIO2 * 24 / 28.09 \
        + fe_in * 12 / 55.85 + 0.13
    coke_ratio = c_supplied / c_needed

    # first pass basicity estimate from unreduced silica
    basicity_guess = (cao + mgo) / max(sio2_in * 0.5, 0.1)
    rec_mn, rec_si = true_recoveries(coke_ratio, basicity_guess, furnace,
                                     electrode_broken, temp_state, charge["form"])

    mn_t = mn_in * rec_mn
    si_t = sio2_in * rec_si * SI_IN_SIO2
    fe_t = fe_in * 0.95
    c_t = 0.015 * (mn_t + si_t + fe_t) * (1 + 0.3 * (coke_ratio - 1))
    metal_t = mn_t + si_t + fe_t + c_t

    slag_mno = mn_in * (1 - rec_mn) * MN_TO_MNO
    slag_sio2 = sio2_in * (1 - rec_si)
    slag_t = slag_mno + slag_sio2 + cao + mgo + al2o3 + fe_in * 0.05 / FE_IN_FEO
    basicity = (cao + mgo) / slag_sio2

    water_t = ore_t * ore_true["moisture"] / 100
    mwh = (E_PER_T_METAL * metal_t + E_PER_T_SI * si_t + E_PER_T_SLAG * slag_t
           + E_PER_T_WATER * water_t + E_FIXED_LOSS)
    mwh *= furnace["eff"] * (1 + furnace["age_loss"]) * (1 + 0.06 * electrode_broken)
    mwh *= 1 + rng.normal(0, 0.012)          # unexplained variation

    return {
        "metal_t": metal_t, "slag_t": slag_t, "mwh": mwh,
        "metal_Mn": 100 * mn_t / metal_t, "metal_Si": 100 * si_t / metal_t,
        "metal_C": 100 * c_t / metal_t,
        "slag_MnO": 100 * slag_mno / slag_t, "slag_basicity": basicity,
        "hidden_rec_mn": rec_mn, "hidden_rec_si": rec_si, "hidden_coke_ratio": coke_ratio,
    }


# ---------------------------------------------------------------------------
# Baseline operator: how the plant works today
# ---------------------------------------------------------------------------
class BaselineOperator:
    """Textbook recipe from the MEASURED ore analysis, fixed coefficients,
    Si target = spec minimum + safety margin, Si corrected one charge late."""

    TEXTBOOK_REC_MN = 0.80
    TEXTBOOK_REC_SI = 0.51
    SI_MARGIN = 1.5
    TARGET_METAL_T = 8.8

    TEXTBOOK_SLAG_SIO2 = 0.49    # share of charged SiO2 expected to stay in slag
    FLUX_MIN_T, FLUX_MAX_T = 0.10, 0.50

    def __init__(self, target_basicity):
        self.coke_corr = 1.0
        self.target_basicity = target_basicity   # each furnace crew has its own habit

    def recipe(self, ore_meas, form):
        si_target = SPEC_SI_MIN + self.SI_MARGIN
        mn_target_t = self.TARGET_METAL_T * 0.67
        si_target_t = self.TARGET_METAL_T * si_target / 100

        dry_frac = 1 - ore_meas["moisture"] / 100
        mn_per_t_ore = dry_frac * ore_meas["MnO"] / 100 / MN_TO_MNO
        ore_t = mn_target_t / (mn_per_t_ore * self.TEXTBOOK_REC_MN)

        sio2_needed = si_target_t / (self.TEXTBOOK_REC_SI * SI_IN_SIO2)
        sio2_from_ore = ore_t * dry_frac * ore_meas["SiO2"] / 100
        quartz_t = max(0.0, (sio2_needed - sio2_from_ore) / QUARTZITE_SIO2)

        mn_in = ore_t * mn_per_t_ore
        fe_in = ore_t * dry_frac * ore_meas["FeO"] / 100 * FE_IN_FEO
        c_needed = mn_in * 0.80 * 12 / 54.94 + sio2_needed * 0.5 * SI_IN_SIO2 * 24 / 28.09 \
            + fe_in * 12 / 55.85 + 0.13
        coke_t = c_needed / COKE_FIXED_C * 1.04 * self.coke_corr
        # flux tops up CaO+MgO to the crew's target slag basicity
        sio2_in = sio2_from_ore + quartz_t * QUARTZITE_SIO2
        base_ore = ore_t * dry_frac * (ore_meas["CaO"] + ore_meas["MgO"]) / 100
        flux_t = (self.target_basicity * sio2_in * self.TEXTBOOK_SLAG_SIO2 - base_ore) / (FLUX_CAO + FLUX_MGO)
        flux_t = float(np.clip(flux_t, self.FLUX_MIN_T, self.FLUX_MAX_T))
        return {"kg_ore": ore_t * 1000, "kg_quartzite": quartz_t * 1000,
                "kg_coke": coke_t * 1000, "kg_flux": flux_t * 1000,
                "si_target": si_target, "form": form}

    def correct(self, lab_si, si_target):
        # lab result arrives before the next charge: adjust reductant
        if lab_si < si_target - 0.5:
            self.coke_corr += 0.03
        elif lab_si > si_target + 0.8:
            self.coke_corr -= 0.03
        self.coke_corr = float(np.clip(self.coke_corr, 0.85, 1.2))


# ---------------------------------------------------------------------------
# Main simulation loop
# ---------------------------------------------------------------------------
def make_furnaces():
    furnaces = []
    for f in range(N_FURNACES):
        furnaces.append({
            "id": f + 1,
            "eff": rng.normal(1.0, 0.025),          # some furnaces are less efficient
            "mn_offset": rng.normal(0, 0.012),
            "si_offset": rng.normal(0, 0.02),
            "age_days": rng.integers(0, 400),         # days since last relining
            "reline_every": rng.integers(420, 560),
            "age_loss": 0.0,
            "target_basicity": rng.normal(0.30, 0.03),
        })
    return furnaces


def simulate():
    ores = make_ore_batches(DAYS)
    furnaces = make_furnaces()
    taps_per_day = int(24 / TAP_INTERVAL_H)
    records, hidden = [], []

    for fz in furnaces:
        op = BaselineOperator(fz["target_basicity"])
        heel_si = None
        temp_state = 0.0
        broken_left = 0
        down_days = 0
        stop_left = 0
        for d in range(DAYS):
            if down_days > 0:                          # cold for relining: no taps
                down_days -= 1
                if down_days == 0:
                    heel_si, temp_state = None, -1.5   # restart: empty hearth, cold furnace
                continue
            fz["age_days"] += 1
            if fz["age_days"] > fz["reline_every"]:
                fz["age_days"] = 0                     # relining: efficiency restored
                down_days = int(rng.integers(*RELINE_DOWN_DAYS))
                continue
            fz["age_loss"] = 0.04 * fz["age_days"] / 365
            ore_true = ores.iloc[d // 2]
            # measured analysis = true + sampling error
            ore_meas = ore_true.copy()
            for k in ["MnO", "SiO2", "FeO", "CaO", "MgO", "Al2O3"]:
                ore_meas[k] = ore_true[k] * (1 + rng.normal(0, 0.025))
            # a moisture analysis can't read below zero
            ore_meas["moisture"] = max(0.1, ore_true["moisture"] + rng.normal(0, 0.4))

            for t in range(taps_per_day):
                if stop_left == 0 and rng.random() < STOP_PROB_PER_TAP:
                    stop_left = int(rng.integers(*STOP_TAPS))
                if stop_left > 0:                      # unplanned stop: furnace cools
                    stop_left -= 1
                    temp_state -= 0.15
                    continue
                ts = START + pd.Timedelta(days=d, hours=t * TAP_INTERVAL_H,
                                          minutes=float(np.clip(rng.normal(0, TAP_JITTER_MIN), -60, 60)))
                ts = max(ts.floor("min"), START)       # jitter must not put a tap before the restart
                temp_state = 0.85 * temp_state + rng.normal(0, 0.35)
                if broken_left == 0 and rng.random() < 0.004:
                    broken_left = rng.integers(3, 12)  # electrode broken for a few taps
                electrode_broken = 1 if broken_left > 0 else 0
                broken_left = max(0, broken_left - 1)

                charge = op.recipe(ore_meas, ore_true["form"])
                out = run_furnace_physics(charge, ore_true, fz, electrode_broken, temp_state)

                # metal heel: tapped metal partly mixed with previous melts
                if heel_si is not None:
                    out["metal_Si"] = 0.8 * out["metal_Si"] + 0.2 * heel_si
                heel_si = out["metal_Si"]

                # lab measurement noise
                lab_si = out["metal_Si"] + rng.normal(0, 0.15)
                lab_mn = out["metal_Mn"] + rng.normal(0, 0.3)
                op.correct(lab_si, charge["si_target"])

                in_spec = (lab_mn >= SPEC_MN_MIN and SPEC_SI_MIN <= lab_si <= SPEC_SI_MAX
                           and out["metal_C"] <= SPEC_C_MAX)
                rec = {
                    "timestamp": ts, "furnace_id": fz["id"],
                    "days_since_relining": fz["age_days"],
                    "ore_MnO": ore_meas["MnO"], "ore_SiO2": ore_meas["SiO2"],
                    "ore_FeO": ore_meas["FeO"], "ore_CaO": ore_meas["CaO"],
                    "ore_MgO": ore_meas["MgO"], "ore_Al2O3": ore_meas["Al2O3"],
                    "ore_P": ore_meas["P"], "ore_moisture": ore_meas["moisture"],
                    "ore_form": charge["form"],
                    "kg_ore": charge["kg_ore"], "kg_coke": charge["kg_coke"],
                    "kg_quartzite": charge["kg_quartzite"], "kg_flux": charge["kg_flux"],
                    "electrode_mode": "manual" if electrode_broken else "auto",
                    "metal_t": out["metal_t"] * (1 + rng.normal(0, 0.01)),
                    "slag_t": out["slag_t"] * (1 + rng.normal(0, 0.03)),
                    "metal_Mn": lab_mn, "metal_Si": lab_si, "metal_C": out["metal_C"],
                    "slag_MnO": out["slag_MnO"] + rng.normal(0, 0.5),
                    "slag_basicity": out["slag_basicity"],
                    "mwh": out["mwh"],
                    "in_spec": in_spec,
                }
                rec["mwh_per_t"] = rec["mwh"] / rec["metal_t"]
                records.append(rec)
                hidden.append({
                    "timestamp": ts, "furnace_id": fz["id"],
                    "rec_mn": out["hidden_rec_mn"], "rec_si": out["hidden_rec_si"],
                    "coke_ratio": out["hidden_coke_ratio"], "temp_state": temp_state,
                    "furnace_eff": fz["eff"], "age_loss": fz["age_loss"],
                    "electrode_broken": electrode_broken,
                })

    melts = pd.DataFrame(records).sort_values(["timestamp", "furnace_id"]).reset_index(drop=True)
    hid = pd.DataFrame(hidden).sort_values(["timestamp", "furnace_id"]).reset_index(drop=True)

    # realism: a few missing lab values
    for col in ["slag_MnO", "slag_basicity", "ore_P"]:
        mask = rng.random(len(melts)) < 0.01
        melts.loc[mask, col] = np.nan
    melts["melt_id"] = np.arange(1, len(melts) + 1)
    return melts, hid


# ---------------------------------------------------------------------------
# Calibration checks against the plant's figures
# ---------------------------------------------------------------------------
def checks(m):
    def rng_str(s):
        return f"mean {s.mean():.2f}, p10 {s.quantile(.1):.2f}, p90 {s.quantile(.9):.2f}"
    print("Rows:", len(m))
    print("Metal t per tap  (target 8-9):     ", rng_str(m.metal_t))
    print("Slag t per tap   (target 6-7):     ", rng_str(m.slag_t))
    print("MWh per t metal  (target 4.5-4.9): ", rng_str(m.mwh_per_t))
    print("Metal Si %       (spec 16-19):     ", rng_str(m.metal_Si))
    print("Metal Mn %       (spec >= 65):     ", rng_str(m.metal_Mn))
    print("Off-spec share   (target rare):     {:.1%}".format(1 - m.in_spec.mean()))
    per_f = m.groupby("furnace_id").mwh_per_t.mean()
    print("Last record:", m.timestamp.max(), "(export date", END.date(), ")")
    print("Negative moisture rows:", int((m.ore_moisture < 0).sum()))
    print("Flux kg: min {:.0f}, mean {:.0f}, max {:.0f}".format(m.kg_flux.min(), m.kg_flux.mean(), m.kg_flux.max()))
    full = DAYS * 24 / TAP_INTERVAL_H * N_FURNACES
    print("Taps lost to downtime: {:.1%}".format(1 - len(m) / full))
    print("MWh/t by furnace: min {:.2f}, max {:.2f}".format(per_f.min(), per_f.max()))
    ok = (8.0 <= m.metal_t.mean() <= 9.0 and 6.0 <= m.slag_t.mean() <= 7.0
          and 4.4 <= m.mwh_per_t.mean() <= 5.0 and (1 - m.in_spec.mean()) < 0.05
          and m.timestamp.max() < END and (m.ore_moisture >= 0).all() and m.kg_flux.std() > 0)
    print("CALIBRATION:", "PASS" if ok else "FAIL - adjust constants before freezing")
    return ok


if __name__ == "__main__":
    os.makedirs("data", exist_ok=True)
    melts, hid = simulate()
    checks(melts)
    melts.to_csv("data/melts.csv", index=False)
    hid.to_csv("data/hidden.csv", index=False)
    print("Saved data/melts.csv and data/hidden.csv")