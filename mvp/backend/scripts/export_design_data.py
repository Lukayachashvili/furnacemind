"""Build data/design/audit.json and data/design/twin_race.json from our real output files. Run with the model project's python:

  /home/david/Desktop/furnacemind-model/.venv/bin/python scripts/export_design_data.py

Reads only (never writes) ../furnacemind-model (melts.csv, models/, results/) and ../furnacemind (tests/*.json, app_data/validation.json,
sim_api.py, script.py imported in place, not copied). Nothing is hard-coded except the owner mapping of model features, written into the JSON.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import shap
import xgboost as xgb

MODEL = Path("/home/david/Desktop/furnacemind-model")
SIM = Path("/home/david/Desktop/furnacemind")
OUT = Path(__file__).resolve().parent.parent / "data" / "design"
OUT.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(MODEL))
sys.path.insert(0, str(SIM))
sys.path.insert(0, str(SIM / "tests"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from features import ADVISOR, SPLIT, build, load_clean  # noqa: E402
from textbook import Textbook  # noqa: E402

B, BLOCK, WEEKS = 300, 50, 26
rng = np.random.default_rng(11)
validation = json.load(open(SIM / "app_data/validation.json"))
taps_per_day = float(validation["checks"][-1]["plant_range"][0] + 0.5)            # "about 8" (plant contact) -> 8
d, _ = load_clean(str(MODEL / "melts.csv"))
d = d.sort_values(["furnace_id", "timestamp"])
end = d.timestamp.max()
fur = sorted(int(x) for x in d.furnace_id.unique())

# ---- per-period furnace means, tons, bootstrap of the gap vs the median furnace -------------------------------------------------------
periods = {}
for key, days in (("30", 30), ("90", 90), ("all", None)):
    w = d if days is None else d[d.timestamp > end - pd.Timedelta(days=days)]
    span = (w.timestamp.max().floor("D") - w.timestamp.min().floor("D")).days + 1 if days is None else days
    g = {f: w[w.furnace_id == f] for f in fur}
    mean = {f: float(g[f].mwh_per_t.mean()) for f in fur}
    med = float(np.median(list(mean.values())))
    tons = {f: float(g[f].metal_t.sum() / span * 365) for f in fur}
    tons_full = {f: float(taps_per_day * 365 * g[f].metal_t.mean()) for f in fur}
    samples = {f: np.empty(B) for f in fur}
    boots = np.empty((B, len(fur)))
    for fi, f in enumerate(fur):
        x = g[f].mwh_per_t.values
        n = len(x)
        nb = -(-n // BLOCK)
        idx = (rng.integers(0, n - BLOCK + 1, (B, nb))[:, :, None] + np.arange(BLOCK)).reshape(B, -1)[:, :n]
        boots[:, fi] = x[idx].mean(axis=1)
    gaps = boots - np.median(boots, axis=1, keepdims=True)
    periods[key] = {"days": int(span), "taps": int(len(w)), "missing_ore_P_share": float(w.ore_P.isna().mean()),
                    "furnaces": {str(f): {"mean_mwh_per_t": mean[f], "taps": int(len(g[f])), "tons_per_year_actual": tons[f], "tons_per_year_full": tons_full[f],
                                          "gap_mwh_per_t": mean[f] - med, "gap_samples": [round(float(v), 5) for v in gaps[:, fi]]}
                                 for fi, f in enumerate(fur)},
                    "median_mwh_per_t": med}

# cross-check: the same method on the last 365 days must reproduce results/furnace_ranking.json
rk = json.load(open(MODEL / "results/furnace_ranking.json"))
w365 = d[d.timestamp > end - pd.Timedelta(days=365)]
m365 = w365.groupby("furnace_id").mwh_per_t.mean()
check = max(abs((m365[r["furnace_id"]] - m365.median()) * r["metal_t_per_year"] - r["excess_mwh_per_year_vs_median"]) for r in rk["furnaces"])
assert check < 1.0, check

# ---- weekly trend, last 26 weeks ----------------------------------------------------------------------------------------------------
dd = d[d.timestamp > end - pd.Timedelta(weeks=WEEKS)].copy()
dd["wk"] = ((dd.timestamp - (end - pd.Timedelta(weeks=WEEKS))).dt.days // 7).clip(upper=WEEKS - 1)
wk = dd.groupby(["wk", "furnace_id"]).mwh_per_t.mean().unstack()
trend = {"weeks": [str((end - pd.Timedelta(weeks=WEEKS - i)).date()) for i in range(WEEKS)], "median": [float(wk.loc[i].median()) for i in wk.index],
         "furnaces": {str(f): [None if pd.isna(wk.loc[i, f]) else float(wk.loc[i, f]) for i in wk.index] for f in fur}}

# ---- per-furnace drivers: SHAP of the advisor monotone physics model on the test taps, relative to the median furnace ---------------------
tb = Textbook.load(str(MODEL / "models/textbook.json"))
X = build(d, tb)
te = X[X.timestamp >= SPLIT]
m = xgb.XGBRegressor()
m.load_model(str(MODEL / "models/advisor_monotone_explain.json"))
S = pd.DataFrame(shap.TreeExplainer(m).shap_values(te[ADVISOR]), columns=ADVISOR, index=te.index)
GROUPS = {  # feature -> (design label key, owner)
    "days_since_relining": ("lining", "Maintenance"), "electrode_mode": ("electrode", "Maintenance"), "ore_moisture": ("moisture", "Ore handling"),
    "prev_mwh_per_t": ("carryover", "Operations · tapping practice"), "furnace_id": ("furnace", "Furnace condition"),
    **{c: ("recipe", "Recipe · Advisor") for c in ("kg_coke", "kg_quartzite", "kg_flux", "si_above_16", "tb_basicity", "tb_c_ratio")}}
mean_s = S.groupby(te.furnace_id.astype(int)).mean()
eff = {}
for c, (key, owner) in GROUPS.items():
    eff.setdefault(key, {"owner": owner, "features": [], "mwh_per_t": {str(f): 0.0 for f in fur}})
    eff[key]["features"].append(c)
    rel = mean_s[c] - mean_s[c].median()
    for f in fur:
        eff[key]["mwh_per_t"][str(f)] += float(rel[f])
state = {}
for f in fur:
    t = te[te.furnace_id.astype(int) == f]
    last = d[d.furnace_id == f].iloc[-1]
    state[str(f)] = {"days_since_relining": float(last.days_since_relining), "mean_moisture": float(t.ore_moisture.mean()),
                     "manual_share": float((t.electrode_mode.astype(str) == "manual").mean())}
fleet_state = {k: float(np.median([state[str(f)][k] for f in fur])) for k in ("mean_moisture", "manual_share")}

# ---- twin-verified Recipe part (cost_check.json variant b) ---------------------------------------------------------------------------
cc = json.load(open(SIM / "tests/cost_check.json"))
verified = {}
for f, it in cc.items():
    b = it["b"]
    s = b["save_mwh"]["cost"]
    safe = b["safe"]["cost"]
    verified[f] = {"saving_mwh_per_t": s["mean"], "ci": s["ci"], "real": s["real"], "grade_safe": safe,
                   "in_spec_usual": b["stats"]["usual"]["in_spec"], "in_spec_new": b["stats"]["cost"]["in_spec"],
                   "usual_mwh_per_t": b["stats"]["usual"]["mwh_per_t"], "si_target_usual": it["si_target"]["usual"], "si_target_new": it["si_target"]["cost"]}

# ---- recipe potential: live-twin check of each furnace's recommended Si target on its last recorded batch (100 taps, same method as the Advisor) --------
from optimizer.optimize import recommend  # noqa: E402
import twin_worker as tl  # noqa: E402  (same check the Advisor runs live)
potential = {}
for f in fur:
    r = recommend(f, {}, {}, True, "cost")
    pct, passed = 0.0, False
    o, c = r["inputs"]["ore"], r["inputs"]["context"]
    in_range = all(d[col].quantile(0.01) <= o[col] <= d[col].quantile(0.99) for col in ("ore_MnO", "ore_SiO2", "ore_FeO", "ore_moisture"))  # same ore gate as the Advisor
    if r.get("recommended") and in_range:
        res = tl.check({"furnace_id": f, "form": o["ore_form"], "days_since_relining": c["days_since_relining"], "prev_si": c["prev_metal_Si"],
                        "si_from": r["usual"]["si_target"], "si_to": r["recommended"]["si_target"],
                        "ore": {"mno": o["ore_MnO"], "sio2": o["ore_SiO2"], "feo": o["ore_FeO"], "moist": o["ore_moisture"], "cao": o["ore_CaO"], "mgo": o["ore_MgO"], "al2o3": o["ore_Al2O3"]}})
        passed = bool(res["grade_safe"] and res["real"] and res["saving_mwh_per_t"] > 0)
        pct = float(res["pct"]) if passed else 0.0
    potential[str(f)] = {"pct": pct, "passed": passed}
pa = periods["all"]
elec = {str(f): pa["furnaces"][str(f)]["mean_mwh_per_t"] * pa["furnaces"][str(f)]["tons_per_year_actual"] for f in fur}
fleet_pct = sum(potential[k]["pct"] * elec[k] for k in elec) / sum(elec.values())
import math  # noqa: E402
recipe_potential = {"per_furnace": potential, "fleet_pct": fleet_pct, "lo_pct": math.floor(fleet_pct * 10) / 10, "hi_pct": math.ceil(fleet_pct * 10) / 10,
                    "method": "live twin check, 100 taps, recommended vs usual Si target, last recorded batch of each furnace; a furnace counts only if the Advisor would advise it (ore in the 1-99% history range, twin check passed); others count as 0"}

audit = {"price_default_gel_per_mwh": float(__import__("cost_check").P["power"]), "taps_per_day_full_capacity": taps_per_day, "latest": str(end), "periods": periods,
         "trend": trend, "driver_groups": eff, "furnace_state": state, "fleet_state": fleet_state, "twin_verified": verified,
         "recipe_potential": recipe_potential, "ranking_crosscheck_max_abs_mwh": float(check), "ranking_window": rk["window"]}
json.dump(audit, open(OUT / "audit.json", "w"))
print("audit.json ok; ranking cross-check max abs diff (MWh/yr):", round(check, 4))

# ---- twin race: furnace 1, 500 taps, usual vs recommended Si target (OPTIMIZER_CHECK / COST_CHECK variant b), same seeds -----------------
import optimizer_check as oc  # noqa: E402
ex = {e["furnace_id"]: e for e in json.load(open(MODEL / "results/optimizer_examples.json"))["examples"]}
race = {}
for f in (1,):
    e = ex[f]
    o, ctx = e["inputs"]["ore"], e["inputs"]["context"]
    ore = {k: float(o[f"ore_{k}"]) for k in oc.ORE_KEYS}
    temps = oc.temp_path(f, oc.N_WARM + oc.N_TAPS)
    arms = {}
    for name in ("usual", "recommended"):
        a = oc.operator_arm(f, e[name]["si_target"], ore, ctx, temps, o["ore_form"])
        arms[name] = {"si_target": e[name]["si_target"], "mwh": [round(float(x), 4) for x in a.mwh],
                      "mwh_per_t": [round(float(x), 4) for x in a.mwh_per_t], "metal_Si": [round(float(x), 3) for x in a.metal_Si],
                      "metal_t": [round(float(x), 3) for x in a.metal_t], "in_spec": [bool(x) for x in a.in_spec]}
    race[str(f)] = arms
    ref = json.load(open(SIM / "tests/optimizer_check.json"))[str(f)]["b"]
    assert abs(np.mean(arms["usual"]["mwh_per_t"]) - ref["usual"]["mwh_per_t"]) < 1e-3, "race differs from OPTIMIZER_CHECK"
json.dump({"furnaces": race, "taps": oc.N_TAPS, "taps_per_day": taps_per_day}, open(OUT / "twin_race.json", "w"))
print("twin_race.json ok")
