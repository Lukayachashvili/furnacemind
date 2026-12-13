"""Data check + feature building."""
import numpy as np
import pandas as pd

SPLIT = pd.Timestamp("2026-06-08")
ORE = ["ore_MnO", "ore_SiO2", "ore_FeO", "ore_CaO", "ore_MgO", "ore_Al2O3", "ore_P", "ore_moisture"]
CHARGE = ["kg_ore", "kg_coke", "kg_quartzite", "kg_flux"]
LAGGED = ["mwh_per_t", "metal_Si", "metal_Mn", "slag_basicity", "slag_t"]
AFTER_TAP = ["slag_t", "metal_Mn", "metal_Si", "metal_C", "slag_MnO", "slag_basicity"]
CATS = ["furnace_id", "electrode_mode", "ore_form"]
PHYS = ["tb_slag_t", "tb_slag_per_t", "si_above_16", "tb_basicity", "tb_c_ratio", "tb_mwh_per_t"]
CAL_START = pd.Timestamp("2026-04-08")  # last 2 months of training = conformal calibration set
# Grade (metal Si / Mn) residual models: features whose sign w.r.t. the charge levers is known are
# constrained; derived features with ambiguous sign (slag, basicity, energy) are left out.
GRADE_BASE = CATS + ORE + ["kg_ore", "days_since_relining", "hours_since_prev"] + [f"prev_{c}" for c in LAGGED]
GRADE = {
    "metal_Si": (GRADE_BASE + ["kg_quartzite", "tb_sio2_in_t", "kg_coke", "tb_c_ratio", "tb_metal_Si", "kg_flux"],
                 ["kg_quartzite", "tb_sio2_in_t", "kg_coke", "tb_c_ratio", "tb_metal_Si"]),
    "metal_Mn": (GRADE_BASE + ["kg_quartzite", "kg_coke", "tb_c_ratio", "tb_metal_Mn", "kg_flux"],
                 ["kg_coke", "tb_c_ratio", "tb_metal_Mn"]),
}
MWH_MONO = ["tb_slag_t", "tb_slag_per_t"]
ADVISOR = PHYS + CATS + ORE + CHARGE + ["days_since_relining", "hours_since_prev"] + [f"prev_{c}" for c in LAGGED]
AUDIT = ADVISOR + AFTER_TAP


def load_clean(path="melts.csv"):
    """Return cleaned frame and a list of (check, rows affected, action) log entries."""
    d = pd.read_csv(path, parse_dates=["timestamp"])
    log = []

    def check(name, mask, action):
        log.append((name, int(mask.sum()), action))
        return mask

    pct = ORE + ["metal_Mn", "metal_Si", "metal_C", "slag_MnO"]
    bad = check("percent outside 0-100", (d[pct] < 0).any(axis=1) | (d[pct] > 100).any(axis=1), "drop row")
    bad |= check("non-positive mass/energy", (d[CHARGE + ["metal_t", "slag_t", "mwh"]] <= 0).any(axis=1), "drop row")
    bad |= check("ore oxide sum > 100%", d[ORE[:-2]].sum(axis=1) > 100, "drop row")
    bad |= check("metal Mn+Si+C > 100%", d[["metal_Mn", "metal_Si", "metal_C"]].sum(axis=1) > 100, "drop row")
    mn_in = d.kg_ore / 1000 * d.ore_MnO / 100 * 54.94 / 70.94
    bad |= check("Mn recovery > 100% (mass balance)", d.metal_t * d.metal_Mn / 100 > mn_in, "drop row")
    bad |= check("mwh_per_t != mwh/metal_t", (d.mwh / d.metal_t - d.mwh_per_t).abs() > 1e-3, "drop row")
    bad |= check("duplicate furnace+timestamp", d.duplicated(["furnace_id", "timestamp"]), "drop row")
    spec = (d.metal_Mn >= 65) & d.metal_Si.between(16, 19) & (d.metal_C <= 2)
    check("in_spec disagrees with spec", spec != d.in_spec, "recompute in_spec")
    d["in_spec"] = spec
    check("missing ore_P", d.ore_P.isna(), "keep NaN (XGBoost handles missing)")
    check("missing slag_MnO", d.slag_MnO.isna(), "keep NaN (after-tap, audit only)")
    check("missing slag_basicity", d.slag_basicity.isna(), "keep NaN (after-tap, audit only)")
    d = d[~bad].sort_values(["timestamp", "furnace_id"]).reset_index(drop=True)
    g = d.groupby("furnace_id")
    d["hours_since_prev"] = g.timestamp.diff().dt.total_seconds() / 3600
    check("gap > 24 h since previous tap (outage)", d.hours_since_prev > 24, "keep, flag only")
    rel = g.days_since_relining.diff() < 0
    check("relining counter reset", rel, "keep (relining event)")
    for c in LAGGED:
        d[f"prev_{c}"] = g[c].shift(1)
    return d, log


def build(d, tb):
    p = tb.predict(d)
    X = pd.concat([d, p], axis=1)
    X["si_above_16"] = (X.tb_metal_Si - 16).clip(lower=0)
    for c in CATS:
        X[c] = X[c].astype("category")
    X["furnace_id"] = X.furnace_id.cat.set_categories(list(range(1, 12)))
    X["electrode_mode"] = X.electrode_mode.cat.set_categories(["auto", "manual"])
    X["ore_form"] = X.ore_form.cat.set_categories(["briquette", "lump", "sinter"])
    return X
