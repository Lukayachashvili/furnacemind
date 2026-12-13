"""Closed-loop / fixed-recipe check of the model's cost-objective recommendations in the frozen simulator (v2).

Reads (read-only) ../model/results/optimizer_examples.json for the recorded ore, kg_ore and context of furnaces 1, 3, 8, and the
recommendations of optimizer.optimize.recommend(objective="cost"|"mwh") for exactly those inputs (saved by the caller to cost_recs.json).
Arms: usual, electricity-only ("mwh"), cost. Same seeds, ore and temperature path in every arm (paired). 500 counted taps per arm.
  (a) fixed recipes: the kg of coke, quartzite, flux the model recommends, held fixed.
  (b) closed loop: the baseline operator (post-lab reductant correction) working to each arm's Si target, as in OPTIMIZER_CHECK (b).
GEL/t = MWh/t * 131 + (ore 540, coke 950, quartzite 110, flux 270 GEL/t) charged per tonne of metal.
Rules as in OPTIMIZER_CHECK: grade SAFE if in-spec share >= usual - 1 point and Si<16 in <= 5% of taps; saving REAL if paired 95% CI > 0.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import optimizer_check as oc  # noqa: E402
from optimizer_check import ROOT, RES, ORE_KEYS, N_TAPS, N_WARM, block_ci, temp_path, fixed_arm, operator_arm  # noqa: E402
sim = oc.sim

P = {"power": 131.0, "ore": 540.0, "coke": 950.0, "quartzite": 110.0, "flux": 270.0}
ARMS = ("usual", "mwh", "cost")
LABEL = {"usual": "usual", "mwh": "electricity-only", "cost": "cost objective"}
OUT = Path(__file__).resolve().parent
import os
TAG = os.environ.get("COST_TAG", "")           # "_DEMO" reads cost_recs_DEMO.json / examples_DEMO.json, writes COST_CHECK_DEMO.md


def enrich(df, kg, ore, power=P["power"]):
    d = df.copy()
    d["kg_ore"] = kg["kg_ore"] if "kg_ore" not in d else d["kg_ore"]
    for c in ("kg_coke", "kg_quartzite", "kg_flux"):
        if c not in d:
            d[c] = kg[c]
    mn_in = d.kg_ore / 1000 * (1 - ore["moisture"] / 100) * ore["MnO"] / 100 / sim.MN_TO_MNO
    d["mn_rec"] = d.metal_t * d.metal_Mn / 100 / mn_in
    d["coke_per_t"] = d.kg_coke / d.metal_t
    mat = (d.kg_ore * P["ore"] + d.kg_coke * P["coke"] + d.kg_quartzite * P["quartzite"] + d.kg_flux * P["flux"]) / 1000
    d["gel_per_t"] = d.mwh_per_t * power + mat / d.metal_t
    d["gel_per_t_150"] = d.mwh_per_t * 150.0 + mat / d.metal_t
    return d


def summ(d):
    return {"mwh_per_t": d.mwh_per_t.mean(), "coke_per_t": d.coke_per_t.mean(), "mn_rec": 100 * d.mn_rec.mean(), "si_mean": d.metal_Si.mean(),
            "si_lt_16": (d.metal_Si < 16).mean(), "in_spec": d.in_spec.mean(), "metal_t": d.metal_t.mean(), "gel_per_t": d.gel_per_t.mean(),
            "gel_per_t_150": d.gel_per_t_150.mean(), "kg_coke": d.kg_coke.mean()}


def diff(u, r, col, rng):
    x = (u[col] - r[col]).values
    lo, hi = block_ci(x, rng)
    return {"mean": float(x.mean()), "ci": (lo, hi), "real": bool(lo > 0)}


def main():
    recs = json.load(open(OUT / f"cost_recs{TAG}.json"))
    ex = {e["furnace_id"]: e for e in json.load(open(OUT / f"examples{TAG}.json" if TAG else RES / "optimizer_examples.json"))["examples"]}
    res = {}
    for f in (1, 3, 8):
        e = ex[f]
        ore_rec, ctx = e["inputs"]["ore"], e["inputs"]["context"]
        ore = {k: float(ore_rec[f"ore_{k}"]) for k in ORE_KEYS}
        form, kg_ore = ore_rec["ore_form"], float(ore_rec["kg_ore"])
        r = recs[str(f)]
        pick = {"usual": r["cost"]["usual"], "mwh": r["mwh"]["recommended"], "cost": r["cost"]["recommended"]}
        temps = temp_path(f, N_WARM + N_TAPS)
        rng = np.random.default_rng(7)
        item = {"recipe": {n: pick[n]["recipe_kg"] for n in ARMS}, "si_target": {n: pick[n]["si_target"] for n in ARMS},
                "model": {n: {"mwh": pick[n]["pred_mwh_per_t"], "gel": pick[n]["cost_gel_per_t"]["total"], "mn_rec": pick[n]["pred_mn_recovery"],
                              "metal_t": pick[n]["pred_metal_t_per_tap"], "si_p50": pick[n]["pred_metal_Si_p10_p50_p90"][1],
                              "p_si_lt_16": pick[n]["p_si_below_16"]} for n in ARMS}}
        for mode in ("a", "b"):
            d = {}
            for n in ARMS:
                if mode == "a":
                    kg = {"kg_ore": kg_ore, **pick[n]["recipe_kg"], "form": form}
                    d[n] = enrich(fixed_arm(f, kg, ore, ctx, temps), kg, ore)
                else:
                    d[n] = enrich(operator_arm(f, pick[n]["si_target"], ore, ctx, temps, form), {}, ore)
            s = {n: summ(d[n]) for n in ARMS}
            item[mode] = {"stats": s, "safe": {n: bool(s[n]["in_spec"] >= s["usual"]["in_spec"] - 0.01 and s[n]["si_lt_16"] <= 0.05) for n in ("mwh", "cost")},
                          "save_mwh": {n: diff(d["usual"], d[n], "mwh_per_t", rng) for n in ("mwh", "cost")},
                          "save_gel": {n: diff(d["usual"], d[n], "gel_per_t", rng) for n in ("mwh", "cost")},
                          "save_gel_150": {n: diff(d["usual"], d[n], "gel_per_t_150", rng) for n in ("mwh", "cost")}}
        res[f] = item

    pct = lambda x: f"{100 * x:.1f}%"
    md = ["# Cost-objective check in the frozen simulator", "",
          "Furnaces 1, 3, 8 (the recorded ore, `kg_ore` and context of each example in `optimizer_examples.json`, read-only; recommendations from "
          "`optimizer.optimize.recommend` for those exact inputs, objective `cost` and `mwh`). Three arms per furnace: **usual**, **electricity-only** "
          f"(`mwh`), **cost**. Same seeds, ore and temperature path in every arm; {N_TAPS} counted taps per arm (closed loop: {N_WARM} warm-up taps first). "
          "Frozen v2 physics via `sim_api.run_charge`; `script.py` untouched.", "",
          "**Prices.** GEL/t = MWh/t × 131 + materials per tonne of metal (ore 540, coke 950, quartzite 110, flux 270 GEL/t). "
          "Note: `optimizer/prices.json` currently holds **150** GEL/MWh, and the model chose its recipes with 150, not 131. I did not edit that file. "
          "GEL/t savings at 150 are given in brackets. Prices are the model folder's placeholders, not plant contract prices.", "",
          "**(a) Fixed recipes** = the model's kg of coke, quartzite, flux held fixed. **(b) Closed loop** = the baseline operator with its post-lab reductant "
          "correction working to each arm's Si target (as in OPTIMIZER_CHECK (b)); the operator computes its own kg, so (b) can only express the *Si target*, not the model's "
          "coke cut. The cost objective's main lever is coke (−3% to −8%), so **(a) is the test of the recipe; (b) is the test of the target.**", "",
          "Rules (as before): saving REAL if the paired 95% CI (moving-block bootstrap, 50-tap blocks) lies wholly above 0; grade SAFE if in-spec ≥ usual − 1 point and Si < 16 in ≤ 5% of taps.", ""]
    for mode, title in (("a", "(a) Fixed recipes"), ("b", "(b) Closed loop to the Si target")):
        md += [f"## {title}", "", "| Furnace | Arm | Si target | MWh/t | Coke kg/t | Mn recovery | Si mean | Si<16 | In spec | Metal t/tap | GEL/t |", "|---|---|---|---|---|---|---|---|---|---|---|"]
        for f, it in res.items():
            for n in ARMS:
                s = it[mode]["stats"][n]
                md.append(f"| {f} | {LABEL[n]} | {it['si_target'][n]:.2f} | {s['mwh_per_t']:.3f} | {s['coke_per_t']:.1f} | {s['mn_rec']:.2f}% | {s['si_mean']:.2f} | {pct(s['si_lt_16'])} | "
                          f"{pct(s['in_spec'])} | {s['metal_t']:.2f} | {s['gel_per_t']:.1f} |")
        md += ["", "Savings vs usual (paired, 95% CI):", "", "| Furnace | Arm | MWh/t saving | GEL/t saving at 131 | at 150 | Real? | Grade safe? |", "|---|---|---|---|---|---|---|"]
        for f, it in res.items():
            for n in ("mwh", "cost"):
                m, g, g5 = it[mode]["save_mwh"][n], it[mode]["save_gel"][n], it[mode]["save_gel_150"][n]
                md.append(f"| {f} | {LABEL[n]} | {m['mean']:+.3f} ({m['ci'][0]:+.3f} to {m['ci'][1]:+.3f}) | **{g['mean']:+.1f}** ({g['ci'][0]:+.1f} to {g['ci'][1]:+.1f}) | "
                          f"[{g5['mean']:+.1f}] | {'YES' if g['real'] else 'NO'} | **{'YES' if it[mode]['safe'][n] else 'NO'}** |")
        md.append("")
    md += ["## What the model predicted for the same recipes (fixed recipes)", "", "| Furnace | Arm | Pred MWh/t | Sim MWh/t | Pred GEL/t (at 150) | Sim GEL/t (at 150) | Pred Mn rec | Sim Mn rec | Pred metal t | Sim metal t | Pred Si p50 | Sim Si mean | Pred P(Si<16) | Sim Si<16 |", "|" + "---|" * 14]
    for f, it in res.items():
        for n in ARMS:
            m, s = it["model"][n], it["a"]["stats"][n]
            md.append(f"| {f} | {LABEL[n]} | {m['mwh']:.3f} | {s['mwh_per_t']:.3f} | {m['gel']:.0f} | {s['gel_per_t_150']:.0f} | {100 * m['mn_rec']:.1f}% | {s['mn_rec']:.1f}% | "
                      f"{m['metal_t']:.2f} | {s['metal_t']:.2f} | {m['si_p50']:.2f} | {s['si_mean']:.2f} | {pct(m['p_si_lt_16'])} | {pct(s['si_lt_16'])} |")
    md += ["", "## Reading the result", "", "@@READING@@", ""]
    text = "\n".join(md) + "\n"
    (OUT / f"COST_CHECK{TAG}.md").write_text(text)
    json.dump(res, open(OUT / f"cost_check{TAG}.json", "w"), indent=2, default=str)
    print(text)


if __name__ == "__main__":
    main()
