"""Grade-safe charge recommender.

Default objective = cost per tonne of metal (GEL/t): electricity + ore + coke + quartzite + flux, divided by
predicted metal tonnage (Mn recovery model x Mn charged / predicted metal Mn%), so lost Mn is costed via ore.
objective="mwh" keeps the old behaviour: minimises predicted MWh/t over kg_coke, kg_quartzite, kg_flux subject to calibrated grade risk:
P(Si < 16) <= 2 %, P(Si > 19) <= 2 %, P(Mn < 65) <= 2 %. Probabilities are simulated from this furnace's
recent paired (Si, Mn) residuals: Mondrian conformal, latest 60 days, widened for drift. Point predictions
are physics (mass balance) + XGBoost residual + per-furnace recent bias (+ optional trial correction).
Search space: usual recipe +/-8 % per lever, clipped to the 5th-95th percentile of history.

CLI: python -m optimizer.optimize --furnace 3
"""
import argparse
import json
import os
import sys
from functools import lru_cache

import numpy as np
import pandas as pd
import xgboost as xgb

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from features import ADVISOR, GRADE, LAGGED, ORE, build, load_clean  # noqa: E402
from textbook import Textbook  # noqa: E402

LEVERS = ["kg_coke", "kg_quartzite", "kg_flux"]
SI_MIN, SI_MAX, MN_MIN = 16.0, 19.0, 65.0
MAX_RISK = 0.02
N_GRID = 14
N_SIMILAR = 150
TRUST = 0.08
GEL_PER_MWH = 150.0
MATERIALS = {"kg_ore": "ore_gel_per_t", "kg_coke": "coke_gel_per_t", "kg_quartzite": "quartzite_gel_per_t",
             "kg_flux": "flux_gel_per_t"}


def _load(name):
    m = xgb.XGBRegressor()
    m.load_model(os.path.join(ROOT, "models", name))
    return m


@lru_cache(maxsize=1)
def _state():
    summ = json.load(open(os.path.join(ROOT, "results/summary.json")))
    hist, _ = load_clean(os.path.join(ROOT, "melts.csv"))
    mond = json.load(open(os.path.join(ROOT, "models/mondrian.json")))
    trial_path = os.path.join(ROOT, "optimizer/trial_corrections.json")
    trial = {k: v for k, v in json.load(open(trial_path)).items() if not k.startswith("_")} if os.path.exists(trial_path) else {}
    sc = mond["scale"]
    # Mn widening tuned too small (test coverage 72 %), so use the most conservative factor for Mn tails
    sc["mn"] = {"s80": max(v["s80"] for v in sc.values()), "s02": max(v["s02"] for v in sc.values())}
    return dict(
        tb=Textbook.load(os.path.join(ROOT, "models/textbook.json")), hist=hist, mond=mond, scale=sc, trial=trial,
        prices=json.load(open(os.path.join(ROOT, "optimizer/prices.json"))),
        rec=_load("mn_recovery_residual.json"), rec_info=json.load(open(os.path.join(ROOT, "models/mn_recovery.json"))),
        mwh=_load("advisor_residual.json"), si=_load("grade_metal_Si_residual.json"), mn=_load("grade_metal_Mn_residual.json"),
        bounds={c: (hist[c].quantile(0.05), hist[c].quantile(0.95)) for c in LEVERS},
        t_per_year_furnace=summ["metal_t_per_year"] / hist.furnace_id.nunique(),
    )


def resolve_inputs(furnace_id, ore, context):
    """Fill every model input explicitly (defaults: this furnace's last recorded tap) so a run is reproducible."""
    h = _state()["hist"]
    last = h[h.furnace_id == furnace_id].iloc[-1]
    ore_full = {c: float(ore.get(c, last[c])) for c in ORE}
    ore_full["ore_form"] = ore.get("ore_form", last.ore_form)
    ore_full["kg_ore"] = float(ore.get("kg_ore", context.get("kg_ore", last.kg_ore)))
    ctx = {"electrode_mode": context.get("electrode_mode", "auto"),
           "days_since_relining": int(context.get("days_since_relining", last.days_since_relining)),
           "hours_since_prev": float(context.get("hours_since_prev", 3.0))}
    for c in LAGGED:
        ctx[f"prev_{c}"] = float(context.get(f"prev_{c}", last[c]))
    return ore_full, ctx


def _rows(furnace_id, ore_full, ctx, recipes):
    df = pd.DataFrame([{**ore_full, **ctx, "furnace_id": furnace_id}] * len(recipes))
    df[LEVERS] = recipes
    return build(df, _state()["tb"])


def _predict(X, furnace_id, use_trial=True):
    """Bias-corrected points, calibrated 10/90 bands and simulated off-spec risks for each row of X."""
    s = _state()
    cal = s["mond"]["furnaces"][str(furnace_id)]
    trial = s["trial"].get(str(furnace_id), {}) if use_trial else {}
    out = {}
    for k, tgt, model, cols in [("mwh", "mwh_per_t", s["mwh"], ADVISOR), ("si", "metal_Si", s["si"], GRADE["metal_Si"][0]),
                                ("mn", "metal_Mn", s["mn"], GRADE["metal_Mn"][0])]:
        pt = model.predict(X[cols]) + X[f"tb_{tgt}"].values + cal[f"{k}_bias"] + trial.get(f"{k}_bias", 0.0)
        r = np.asarray(cal[f"{k}_resid"])
        out[k] = pt
        out[f"{k}_p10"] = pt + s["scale"][k]["s80"] * np.quantile(r, 0.1)
        out[f"{k}_p90"] = pt + s["scale"][k]["s80"] * np.quantile(r, 0.9)
        out[f"{k}_sim"] = pt[:, None] + s["scale"][k]["s02"] * r[None, :]  # paired residual simulation
    si, mn = out.pop("si_sim"), out.pop("mn_sim")
    out.pop("mwh_sim")
    out["p_si_low"] = (si < SI_MIN).mean(axis=1)
    out["p_si_high"] = (si > SI_MAX).mean(axis=1)
    out["p_mn_low"] = (mn < MN_MIN).mean(axis=1)
    out["p_offspec"] = ((si < SI_MIN) | (si > SI_MAX) | (mn < MN_MIN)).mean(axis=1)
    # lowest mean Si that still keeps P(Si<16) <= 2 % on this furnace
    q = np.quantile(np.asarray(cal["si_resid"]) * s["scale"]["si"]["s02"], MAX_RISK)
    out["min_safe_si"] = SI_MIN - q
    # Mn recovery -> metal tonnage -> cost per tonne
    from train_recovery import COLS as REC_COLS, mn_in_t
    rec = s["rec"].predict(X[REC_COLS]) + s["tb"].r_mn + s["rec_info"]["furnace_bias_latest_60d"][str(furnace_id)]
    metal_t = mn_in_t(X).values * rec / (out["mn"] / 100)
    pr = s["prices"]
    material = sum(X[c].values / 1000 * pr[k] for c, k in MATERIALS.items())
    out["mn_recovery"] = rec
    out["metal_t"] = metal_t
    out["cost_power"] = out["mwh"] * pr["power_gel_per_mwh"]
    out["cost_material"] = material / metal_t
    out["cost"] = out["cost_power"] + out["cost_material"]
    return out


def usual_recipe(furnace_id, ore):
    """Median charge of this furnace's N_SIMILAR historical taps with the closest ore chemistry (same ore form)."""
    h = _state()["hist"]
    pool = h[h.furnace_id == furnace_id]
    pool = pool[pool.ore_form == ore["ore_form"]] if "ore_form" in ore else pool
    keys = [c for c in ["ore_MnO", "ore_SiO2", "ore_FeO", "ore_CaO", "ore_MgO"] if c in ore]
    if keys:
        z = ((pool[keys] - pd.Series({k: ore[k] for k in keys})) / h[keys].std()) ** 2
        pool = pool.loc[z.sum(axis=1).nsmallest(N_SIMILAR).index]
    return {c: float(pool[c].median()) for c in LEVERS}


def recommend(furnace_id, ore: dict, context: dict, use_trial_corrections=True, objective="cost") -> dict:
    s = _state()
    ore_full, ctx = resolve_inputs(furnace_id, ore, context)
    usual = usual_recipe(furnace_id, ore_full)
    lo_hi = {c: (max(s["bounds"][c][0], usual[c] * (1 - TRUST)), min(s["bounds"][c][1], usual[c] * (1 + TRUST)))
             for c in LEVERS}
    grid = np.array(np.meshgrid(*[np.linspace(*lo_hi[c], N_GRID) for c in LEVERS], indexing="ij")).reshape(3, -1).T
    grid = np.vstack([[usual[c] for c in LEVERS], grid])
    X = _rows(furnace_id, ore_full, ctx, grid)
    p = _predict(X, furnace_id, use_trial_corrections)
    safe = (p["p_si_low"] <= MAX_RISK) & (p["p_si_high"] <= MAX_RISK) & (p["p_mn_low"] <= MAX_RISK)
    r4 = lambda v: round(float(v), 4)
    fmt = lambda i: {
        "recipe_kg": {c: round(float(grid[i][k]), 1) for k, c in enumerate(LEVERS)},
        "change_vs_usual_pct": {c: round(100 * (float(grid[i][k]) / usual[c] - 1), 1) for k, c in enumerate(LEVERS)},
        "pred_mwh_per_t": r4(p["mwh"][i]), "pred_mwh_per_t_p10_p90": [r4(p["mwh_p10"][i]), r4(p["mwh_p90"][i])],
        "si_target": round(float(p["si"][i]), 2),
        "pred_metal_Si_p10_p50_p90": [round(float(p[k][i]), 2) for k in ("si_p10", "si", "si_p90")],
        "pred_metal_Mn_p10_p50_p90": [round(float(p[k][i]), 2) for k in ("mn_p10", "mn", "mn_p90")],
        "p_si_below_16": r4(p["p_si_low"][i]), "p_si_above_19": r4(p["p_si_high"][i]),
        "p_mn_below_65": r4(p["p_mn_low"][i]), "pred_offspec_share": r4(p["p_offspec"][i]),
        "grade_safe": bool(safe[i]),
        "pred_mn_recovery": r4(p["mn_recovery"][i]), "pred_metal_t_per_tap": round(float(p["metal_t"][i]), 3),
        "cost_gel_per_t": {"total": round(float(p["cost"][i]), 1), "power": round(float(p["cost_power"][i]), 1),
                           "materials": round(float(p["cost_material"][i]), 1)},
    }
    cal = s["mond"]["furnaces"][str(furnace_id)]
    out = {
        "furnace_id": furnace_id, "objective": objective,
        "inputs": {"ore": ore_full, "context": ctx},
        "calibration": {"window": s["mond"]["window"], "si_bias_recent": round(cal["si_bias"], 3),
                        "trial_si_bias": s["trial"].get(str(furnace_id), {}).get("si_bias", 0.0) if use_trial_corrections else 0.0,
                        "min_safe_si_target": round(float(p["min_safe_si"]), 2)},
        "search_bounds_kg": {c: [round(float(a), 1), round(float(b), 1)] for c, (a, b) in lo_hi.items()},
        "usual": fmt(0),
    }
    if not safe.any():
        out.update(recommended=None, expected_savings=None,
                   message="NO SAFE RECIPE: no charge within the trust region keeps P(Si<16), P(Si>19), P(Mn<65) <= 2%. "
                           "Raise Si target (more quartzite/coke) before seeking energy savings.")
        return out
    cand = np.where(safe)[0]
    key = "cost" if objective == "cost" else "mwh"
    best = int(cand[np.argmin(p[key][cand])])
    save = float(p["mwh"][0] - p["mwh"][best])
    out["recommended"] = fmt(best)
    if objective == "cost":
        # what the electricity-only optimum would have done (Mn check)
        e_best = int(cand[np.argmin(p["mwh"][cand])])
        out["mwh_only_alternative"] = fmt(e_best)
    if best == 0:
        out["message"] = f"usual recipe is already the lowest-{key} grade-safe option"
    elif not safe[0]:
        out["message"] = "usual recipe is NOT grade-safe; recommendation restores grade safety"
    out["expected_savings"] = {
        "mwh_per_t": r4(save), "pct": round(100 * save / float(p["mwh"][0]), 2),
        "mwh_per_tap": round(save * float(X.tb_metal_t.iloc[best]), 3),
        "gel_per_year_if_applied_on_this_furnace": round(save * s["t_per_year_furnace"] * GEL_PER_MWH),
        "within_mwh_band": bool(save < float(p["mwh_p90"][0] - p["mwh_p10"][0])),
        "cost_gel_per_t": round(float(p["cost"][0] - p["cost"][best]), 2),
        "cost_pct": round(100 * float(p["cost"][0] - p["cost"][best]) / float(p["cost"][0]), 2),
        "cost_gel_per_year_this_furnace": round(float(p["cost"][0] - p["cost"][best]) * s["t_per_year_furnace"]),
        "mn_recovery_change_pts": round(100 * float(p["mn_recovery"][best] - p["mn_recovery"][0]), 3),
    }
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Recommend a grade-safe charge for one tap")
    ap.add_argument("--furnace", type=int, default=3)
    ap.add_argument("--ore-MnO", type=float, default=45.5)
    ap.add_argument("--ore-SiO2", type=float, default=17.7)
    ap.add_argument("--ore-moisture", type=float, default=4.3)
    ap.add_argument("--ore-form", default="sinter", choices=["sinter", "briquette", "lump"])
    ap.add_argument("--electrode-mode", default="auto", choices=["auto", "manual"])
    ap.add_argument("--no-trial", action="store_true", help="ignore optimizer/trial_corrections.json")
    ap.add_argument("--objective", default="cost", choices=["cost", "mwh"])
    a = ap.parse_args()
    ore = {"ore_MnO": a.ore_MnO, "ore_SiO2": a.ore_SiO2, "ore_moisture": a.ore_moisture, "ore_form": a.ore_form}
    print(json.dumps(recommend(a.furnace, ore, {"electrode_mode": a.electrode_mode}, not a.no_trial, a.objective), indent=2))
