"""Export the FurnaceMind model's per-furnace input/output for the Melt Advisor tab -> data/melt_advisor.json.

Run with the model project's python (it has xgboost): 
  /home/david/Desktop/furnacemind-model/.venv/bin/python scripts/export_model_advisor.py
For each furnace: the last recorded melt (demo/melts.csv), the model's "usual" recipe and its cost-objective suggestion for that melt's ore
and context (optimizer.optimize.recommend), and the per-furnace average saving over ~272 taps (results/objective_comparison.json).
Reads the model folder only; writes nothing there.
"""
import json
import os
import sys
from pathlib import Path

import pandas as pd

MODEL = Path(os.environ.get("FM_MODEL_DIR", "/home/david/Desktop/furnacemind-model/demo"))
SIM_CHECK = Path(os.environ.get("FM_SIM_CHECK", "/home/david/Desktop/furnacemind/tests/cost_check_DEMO.json"))
OUT = Path(__file__).resolve().parent.parent / "data" / "melt_advisor.json"

os.chdir(MODEL)
sys.path.insert(0, str(MODEL))
from optimizer.optimize import recommend  # noqa: E402

melts = pd.read_csv("melts.csv")
cmp_ = json.load(open("results/objective_comparison.json"))
avg = {r["furnace_id"]: r for r in cmp_["per_furnace"] if r["objective"] == "cost"}
prices = cmp_["prices"]
sim = json.load(open(SIM_CHECK)) if SIM_CHECK.exists() else {}

furnaces = []
for f in sorted(melts.furnace_id.unique()):
    last = melts[melts.furnace_id == f].iloc[-1]
    r = recommend(int(f), {}, {}, True, "cost")
    rec, us = r["recommended"], r["usual"]
    keep = lambda d: {k: d[k] for k in ("recipe_kg", "change_vs_usual_pct", "si_target", "pred_mwh_per_t", "pred_mwh_per_t_p10_p90", "pred_metal_Si_p10_p50_p90",
                                         "p_si_below_16", "grade_safe", "pred_mn_recovery", "pred_metal_t_per_tap", "cost_gel_per_t") if k in d}
    a = avg[int(f)]
    furnaces.append({
        "furnace_id": int(f),
        "last_melt": {"timestamp": str(last.timestamp), "ore_form": last.ore_form,
                      **{k: round(float(last[k]), 3) for k in ("kg_ore", "kg_coke", "kg_quartzite", "kg_flux", "metal_t", "metal_Si", "metal_Mn", "mwh_per_t", "ore_MnO")}},
        "usual": keep(us),
        "suggested": keep(rec) if rec else None,
        "this_melt_saving": r.get("expected_savings"),
        "average_saving": {"cost_pct": a["cost_saving_pct"], "cost_gel_per_t": a["cost_saving_gel_per_t"], "mwh_pct": a["mwh_saving_pct"],
                           "mn_recovery_pts": a["mn_recovery_change_pts"], "si_target_change": a["si_target_change"]},
        "min_safe_si_target": r["calibration"]["min_safe_si_target"],
        "simulator_check": ({"closed_loop_gel_per_t": round(sim[str(f)]["b"]["save_gel"]["cost"]["mean"], 2),
                             "fixed_recipe_gel_per_t": round(sim[str(f)]["a"]["save_gel"]["cost"]["mean"], 2),
                             "fixed_recipe_in_spec": round(sim[str(f)]["a"]["stats"]["cost"]["in_spec"], 3),
                             "usual_in_spec": round(sim[str(f)]["a"]["stats"]["usual"]["in_spec"], 3)} if str(f) in sim else None),
    })

fleet = cmp_["mean_by_objective"]["cost"]
doc = {"source": "furnacemind-model/demo", "prices_gel": prices, "taps_evaluated": cmp_["taps_evaluated"],
       "fleet_average": {"cost_pct": fleet["cost_saving_pct"], "cost_gel_per_t": fleet["cost_saving_gel_per_t"], "mwh_pct": fleet["mwh_saving_pct"],
                         "mn_recovery_pts": fleet["mn_recovery_change_pts"], "gel_per_year_plant": cmp_["gel_per_year_plant"]["cost"]},
       "disclosure": "Prototype on simulated plant data. The demo data adds assumed flux and quartzite effects; they are not measured. "
                     "Next step: validation on real Zestafoni melt data.",
       "furnaces": furnaces}
OUT.parent.mkdir(exist_ok=True)
json.dump(doc, open(OUT, "w"), indent=1)
print("wrote", OUT, len(furnaces), "furnaces; fleet avg cost saving", fleet["cost_saving_pct"], "%")
