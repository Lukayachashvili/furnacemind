"""Compare objective='cost' vs objective='mwh' on 25 random recent taps per furnace (recorded ore + context).
Writes results/objective_comparison.json."""
import json
import pandas as pd
from features import LAGGED, ORE
from optimizer.optimize import _state, recommend

h = _state()["hist"]
recent = h[h.timestamp > h.timestamp.max() - pd.Timedelta(days=60)]
rows = []
for f, g in recent.groupby("furnace_id"):
    for _, t in g.sample(25, random_state=0).iterrows():
        ore = {c: t[c] for c in ORE} | {"ore_form": t.ore_form, "kg_ore": t.kg_ore}
        ctx = {"electrode_mode": t.electrode_mode, "days_since_relining": t.days_since_relining,
               "hours_since_prev": t.hours_since_prev if t.hours_since_prev == t.hours_since_prev else 3.0}
        ctx |= {f"prev_{c}": t[f"prev_{c}"] for c in LAGGED}
        r = recommend(int(f), ore, ctx, objective="cost")
        if r["recommended"] is None:
            continue
        u, c, m = r["usual"], r["recommended"], r["mwh_only_alternative"]
        for name, x in [("cost", c), ("mwh", m)]:
            rows.append({"furnace_id": int(f), "objective": name,
                         "mwh_saving_pct": 100 * (u["pred_mwh_per_t"] - x["pred_mwh_per_t"]) / u["pred_mwh_per_t"],
                         "cost_saving_pct": 100 * (u["cost_gel_per_t"]["total"] - x["cost_gel_per_t"]["total"]) / u["cost_gel_per_t"]["total"],
                         "cost_saving_gel_per_t": u["cost_gel_per_t"]["total"] - x["cost_gel_per_t"]["total"],
                         "mn_recovery_change_pts": 100 * (x["pred_mn_recovery"] - u["pred_mn_recovery"]),
                         "si_target_change": x["si_target"] - u["si_target"],
                         "coke_pct": x["change_vs_usual_pct"]["kg_coke"], "quartzite_pct": x["change_vs_usual_pct"]["kg_quartzite"],
                         "flux_pct": x["change_vs_usual_pct"]["kg_flux"]})
d = pd.DataFrame(rows)
agg = d.groupby("objective").mean(numeric_only=True).drop(columns="furnace_id").round(3)
print(agg.T.to_string())
t_year = _state()["t_per_year_furnace"] * 11
out = {"prices": _state()["prices"], "taps_evaluated": int(len(d) / 2),
       "mean_by_objective": agg.to_dict("index"),
       "gel_per_year_plant": {k: round(v["cost_saving_gel_per_t"] * t_year) for k, v in agg.to_dict("index").items()},
       "per_furnace": d.groupby(["objective", "furnace_id"]).mean(numeric_only=True).round(3).reset_index().to_dict("records")}
json.dump(out, open("results/objective_comparison.json", "w"), indent=2)
print(out["gel_per_year_plant"])
