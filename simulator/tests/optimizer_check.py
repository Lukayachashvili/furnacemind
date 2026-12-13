"""Check the optimizer's recommendations in the frozen simulator (v2).

Reads (read-only) ../model/results/optimizer_examples.json. Each example records the ore analysis and kg_ore of the
furnace's last recorded tap, the context (days since relining, electrode mode, previous-tap Si) and, for the usual and the
recommended option, a recipe and a Si target. For furnaces 1, 3 and 8 this script runs 500 taps per arm through
sim_api.run_charge with the SAME seeds, ore and furnace temperature path in every arm (paired comparison):

  (a) fixed recipes   usual recipe vs recommended recipe, held fixed for 500 taps
  (b) closed loop     the baseline operator (script.BaselineOperator) working to the usual Si target vs the recommended Si target,
                      with its post-lab reductant correction after every tap. 100 warm-up taps (discarded) let the correction settle,
                      then 500 counted taps. The operator computes its own kg_ore/quartzite/coke/flux for the target, so (b) tests the Si
                      target, not the optimizer's kg numbers.

The recorded ore analysis is used as the TRUE ore (the true analysis is unknowable); in (b) it is also what the operator sees, so there is
no sampling error. State: days_since_relining from the context, electrode auto, metal heel starts at prev_metal_Si, furnace temperature
a stationary AR(1) path shared by all arms.

Rules, fixed before running:
  saving is REAL   the 95% CI of the paired difference (usual minus recommended MWh/t) lies entirely above 0
  grade is SAFE    recommended in-spec share >= usual in-spec share - 1 percentage point, and Si < 16 in at most 5% of taps
CIs: moving-block bootstrap (50-tap blocks, 4,000 resamples) because taps on a furnace are autocorrelated.
Writes tests/OPTIMIZER_CHECK.md and tests/optimizer_check.json.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import script as sim  # noqa: E402
import sim_api  # noqa: E402

RES = ROOT.parent / "model" / "results"
OUT = Path(__file__).resolve().parent
N_TAPS, N_WARM, BLOCK, N_BOOT = 500, 100, 50, 4000
ORE_KEYS = ("MnO", "SiO2", "FeO", "CaO", "MgO", "Al2O3", "moisture")


READING = """\
- **Fixed recipes (a): the saving is real but small, and it is the lower silicon.** Savings are 0.029 / 0.040 / 0.010 MWh/t (0.2–0.9%) for furnaces 1 / 3 / 8, against the model's 0.073 / 0.061 / 0.005: about 40% and 66% of the claim on furnaces 1 and 3, twice it on furnace 8. Mean Si falls 17.61 → 17.30, 17.54 → 16.83 and 17.05 → 16.74. In the same-product control (recommended coke and flux, quartzite raised until Si matches the usual recipe) the saving is +0.003, −0.014 and −0.015 MWh/t: nothing is left once Si is held equal.
- **Closed loop (b): lowering the Si target saves about 0.03 MWh/t (0.6–0.7%) and the grade holds.** Furnaces 1 and 3 save 0.032 and 0.030 MWh/t with the target cut by 0.44 and 0.50 points, roughly 0.06–0.07 MWh/t per point of Si. Si < 16 stays at 0.2% or less and in spec stays at 99.8% or more, because the operator's reductant correction pulls Si back toward the target. Furnace 8's recommended target (16.98) is the same as the usual one (16.97), so there is no saving: 0.000 simulated against 0.005 predicted.
- **Grade rule on (a):** the recommended fixed recipe fails the rule on furnaces 3 and 8 (in spec 98.6% → 95.8%, a 2.8-point drop against the 1-point limit), though Si < 16 stays under 5%. It passes on furnace 1.
- **Si bias.** The model's median Si and the simulated mean differ by +0.36 / +0.49 (furnace 1, usual / recommended), 0.00 / −0.21 (furnace 3) and +0.08 / −0.24 (furnace 8). The sign is not consistent and the size reaches half a point, so there is no single correction that fixes it. The operator running to a target ends 0.13–0.16 points above it (the correction only trims when Si is more than 0.8 above target).
- **Bands.** Only 42–77% of simulated taps fall inside the model's p10–p90 Si band (80% expected), and the model's P(Si < 16) for the recommended recipe (1.2–1.7%) is below the simulated 4.2% on furnaces 3 and 8. The simulated Si spread is about 0.4–0.5 points (sd) with the recipe fixed and 0.4 under the operator loop. The bands are too narrow.
- **Energy.** Simulated MWh/t is 0.03–0.08 above the model's prediction on every arm (about 1%).
- **Bottom line.** The optimizer's recipe-level advice does not save energy at equal Si. The supportable claim is that cutting the Si target by about half a point saves about 0.03 MWh/t per tap on furnaces where the target actually moves, with the operator's correction keeping the grade. The model's 0.073 and 0.061 MWh/t on furnaces 1 and 3 are about twice what the closed loop gives, and its Si bands do not hold up as stated.
- The earlier version of this check (default ore, older examples file) is superseded by this one.
"""

def block_ci(x, rng):
    n = len(x)
    nb = -(-n // BLOCK)
    idx = (rng.integers(0, n - BLOCK + 1, (N_BOOT, nb))[:, :, None] + np.arange(BLOCK)).reshape(N_BOOT, -1)[:, :n]
    s = x[idx].mean(axis=1)
    return float(np.percentile(s, 2.5)), float(np.percentile(s, 97.5))


def temp_path(f, n):
    r = np.random.default_rng(900 + f)
    t = np.empty(n)
    t[0] = r.normal(0, 0.35 / np.sqrt(1 - 0.85 ** 2))
    for i in range(1, n):
        t[i] = 0.85 * t[i - 1] + r.normal(0, 0.35)
    return t


def fixed_arm(f, recipe, ore, ctx, temps):
    """Recipe held fixed. temps/seeds cover warm-up + counted taps; only the last N_TAPS are returned."""
    rows, heel = [], ctx["prev_metal_Si"]
    for i in range(len(temps)):
        o = sim_api.run_charge(f, recipe, ore, {"days_since_relining": ctx["days_since_relining"], "electrode_broken": 0,
                                                 "temp_state": temps[i], "heel_si": heel}, seed=100_000 * f + i)
        heel = o["heel_si"]
        rows.append(o)
    return pd.DataFrame(rows).iloc[-N_TAPS:].reset_index(drop=True)


def operator_arm(f, si_target, ore, ctx, temps, form):
    """Baseline operator working to si_target, correcting reductant after every lab result."""
    op = sim.BaselineOperator(sim_api.furnace_params(f)["target_basicity"])
    op.SI_MARGIN = si_target - sim.SPEC_SI_MIN
    rows, heel = [], ctx["prev_metal_Si"]
    for i in range(len(temps)):
        rec = op.recipe(ore, form)
        o = sim_api.run_charge(f, rec, ore, {"days_since_relining": ctx["days_since_relining"], "electrode_broken": 0,
                                              "temp_state": temps[i], "heel_si": heel}, seed=100_000 * f + i)
        op.correct(o["metal_Si"], rec["si_target"])
        heel = o["heel_si"]
        o["coke_corr"] = op.coke_corr
        o["kg_coke"], o["kg_quartzite"], o["kg_flux"], o["kg_ore"] = rec["kg_coke"], rec["kg_quartzite"], rec["kg_flux"], rec["kg_ore"]
        rows.append(o)
    return pd.DataFrame(rows).iloc[-N_TAPS:].reset_index(drop=True)


def stats(a, rng):
    lo, hi = block_ci(a.mwh_per_t.values, rng)
    return {"mwh_per_t": float(a.mwh_per_t.mean()), "ci": (lo, hi), "si_mean": float(a.metal_Si.mean()), "si_sd": float(a.metal_Si.std()),
            "si_lt_16": float((a.metal_Si < 16).mean()), "si_gt_19": float((a.metal_Si > 19).mean()),
            "mn_lt_65": float((a.metal_Mn < 65).mean()), "in_spec": float(a.in_spec.mean()), "metal_t": float(a.metal_t.mean())}


def compare(u, r, rng):
    d = (u.mwh_per_t - r.mwh_per_t).values
    lo, hi = block_ci(d, rng)
    return {"mean": float(d.mean()), "ci": (lo, hi), "pct": float(100 * d.mean() / u.mwh_per_t.mean()), "real": bool(lo > 0)}


def safe(us, rs):
    return bool(rs["in_spec"] >= us["in_spec"] - 0.01 and rs["si_lt_16"] <= 0.05)


def main():
    examples = json.load(open(RES / "optimizer_examples.json"))
    ex_list = examples["examples"] if isinstance(examples, dict) else examples
    ex_by_f = {e["furnace_id"]: e for e in ex_list}
    out = {}
    for f in (1, 3, 8):
        e = ex_by_f[f]
        ore_rec, ctx = e["inputs"]["ore"], e["inputs"]["context"]
        ore = {k: float(ore_rec[f"ore_{k}"]) for k in ORE_KEYS}
        form = ore_rec["ore_form"]
        kg_ore = float(ore_rec["kg_ore"])
        temps = temp_path(f, N_WARM + N_TAPS)
        rng = np.random.default_rng(7)
        res = {"furnace": f, "ctx": ctx, "ore": ore, "kg_ore": kg_ore, "calibration": e["calibration"]}

        # (a) fixed recipes
        rec_kg = {n: {"kg_ore": kg_ore, **e[n]["recipe_kg"], "form": form} for n in ("usual", "recommended")}
        a = {n: fixed_arm(f, rec_kg[n], ore, ctx, temps) for n in rec_kg}
        res["a"] = {"usual": stats(a["usual"], rng), "recommended": stats(a["recommended"], rng), "saving": compare(a["usual"], a["recommended"], rng)}
        res["a"]["safe"] = safe(res["a"]["usual"], res["a"]["recommended"])
        # same-product control: recommended coke/flux, quartzite rescaled until mean Si equals the usual recipe's
        lo_s, hi_s = 0.85, 1.4
        for _ in range(14):
            mid = (lo_s + hi_s) / 2
            m = fixed_arm(f, {**rec_kg["recommended"], "kg_quartzite": rec_kg["recommended"]["kg_quartzite"] * mid}, ore, ctx, temps)
            lo_s, hi_s = (mid, hi_s) if m.metal_Si.mean() < a["usual"].metal_Si.mean() else (lo_s, mid)
        sc = (lo_s + hi_s) / 2
        m = fixed_arm(f, {**rec_kg["recommended"], "kg_quartzite": rec_kg["recommended"]["kg_quartzite"] * sc}, ore, ctx, temps)
        res["a"]["si_matched"] = {"scale": sc, "kg_quartzite": rec_kg["recommended"]["kg_quartzite"] * sc, **stats(m, rng),
                                  "saving": compare(a["usual"], m, rng)}

        # (b) closed loop to the Si target
        tg = {n: e[n]["si_target"] for n in ("usual", "recommended")}
        b = {n: operator_arm(f, tg[n], ore, ctx, temps, form) for n in tg}
        res["b"] = {"si_target": tg, "usual": stats(b["usual"], rng), "recommended": stats(b["recommended"], rng),
                    "saving": compare(b["usual"], b["recommended"], rng),
                    "coke_mean": {n: float(b[n].kg_coke.mean()) for n in b}, "quartzite_mean": {n: float(b[n].kg_quartzite.mean()) for n in b}}
        res["b"]["safe"] = safe(res["b"]["usual"], res["b"]["recommended"])

        # model's own predictions
        res["model"] = {n: {"si_p10_p50_p90": e[n]["pred_metal_Si_p10_p50_p90"], "mwh": e[n]["pred_mwh_per_t"], "p_si_below_16": e[n]["p_si_below_16"],
                            "pred_offspec": e[n]["pred_offspec_share"], "grade_safe": e[n]["grade_safe"]} for n in ("usual", "recommended")}
        res["model"]["saving"] = e["expected_savings"]["mwh_per_t"]
        for n, arm in (("usual", a["usual"]), ("recommended", a["recommended"])):
            p10, _, p90 = e[n]["pred_metal_Si_p10_p50_p90"]
            res["model"][n]["sim_in_band"] = float(arm.metal_Si.between(p10, p90).mean())
        out[f] = res

    f3 = lambda x: f"{x:.3f}"
    pct = lambda x: f"{100 * x:.1f}%"
    ci = lambda t: f"{t[0]:.3f}–{t[1]:.3f}"
    sci = lambda s: f"**{s['mean']:+.3f}** ({s['ci'][0]:+.3f} to {s['ci'][1]:+.3f})"
    md = ["# Optimizer check in the frozen simulator (rerun with the recorded ore and context)", "",
          "Source: `../model/results/optimizer_examples.json` (read-only), furnaces 1, 3 and 8. Every arm uses the same seeds, the same ore and the "
          "same furnace temperature path, so comparisons are paired. 500 counted taps per arm through `sim_api.run_charge` (frozen v2 physics).", "",
          "**Inputs taken from the file** (the ore analysis, `kg_ore` and context of each furnace's last recorded tap): "
          + "; ".join(f"furnace {f}: MnO {r['ore']['MnO']:.1f}, SiO₂ {r['ore']['SiO2']:.1f}, moisture {r['ore']['moisture']:.1f}, kg_ore {r['kg_ore']:,.0f}, "
                      f"{r['ctx']['days_since_relining']} days since relining" for f, r in out.items()) + ". Electrodes auto, metal heel starts at the recorded previous-tap Si.", "",
          "**Assumption:** the recorded analysis is a *measurement*; its true value is unknowable, so it is used as the true ore. There is therefore no ore sampling error in this test.", "",
          "**(a) Fixed recipes:** the usual and the recommended kg of coke, quartzite and flux, held fixed for 500 taps. "
          "**(b) Closed loop:** the baseline operator (textbook recipe, reductant corrected after every lab result) working to the usual Si target vs the recommended Si target, "
          f"after {N_WARM} warm-up taps. The operator computes its own charge for each target, so (b) tests the Si target rather than the kg numbers in the file.", "",
          "**Rules, fixed before running.** Saving is *real* if the 95% CI of the paired difference (usual − recommended) lies entirely above 0. Grade is *safe* if the "
          "recommended in-spec share is at least the usual share minus 1 percentage point and Si < 16 occurs in at most 5% of taps. CIs: moving-block bootstrap "
          "(50-tap blocks), because taps on a furnace are autocorrelated. They cover tap-to-tap noise only; paired arms share all random draws, so the saving CIs are narrow.", "",
          "## (a) Fixed recipes", "",
          "| Furnace | Usual MWh/t (95% CI) | Recommended MWh/t (95% CI) | Saving MWh/t (95% CI) | Saving % | Model predicted saving | Real? |", "|---|---|---|---|---|---|---|"]
    for f, r in out.items():
        a = r["a"]
        md.append(f"| {f} | {f3(a['usual']['mwh_per_t'])} ({ci(a['usual']['ci'])}) | {f3(a['recommended']['mwh_per_t'])} ({ci(a['recommended']['ci'])}) | {sci(a['saving'])} | "
                  f"{a['saving']['pct']:.1f}% | {r['model']['saving']:.3f} | **{'YES' if a['saving']['real'] else 'NO'}** |")
    md += ["", "| Furnace | Recipe | Mean Si % (sd) | Si < 16 | Si > 19 | In spec | Safe? |", "|---|---|---|---|---|---|---|"]
    for f, r in out.items():
        for n in ("usual", "recommended"):
            s = r["a"][n]
            md.append(f"| {f} | {n} | {s['si_mean']:.2f} ({s['si_sd']:.2f}) | {pct(s['si_lt_16'])} | {pct(s['si_gt_19'])} | {pct(s['in_spec'])} | "
                      f"{('**' + ('YES' if r['a']['safe'] else 'NO') + '**') if n == 'recommended' else ''} |")
    md += ["", "## (b) Closed loop: operating to the Si target with the post-lab reductant correction", "",
           "| Furnace | Si target usual → recommended | Usual MWh/t (95% CI) | Recommended MWh/t (95% CI) | Saving MWh/t (95% CI) | Saving % | Real? |", "|---|---|---|---|---|---|---|"]
    for f, r in out.items():
        b = r["b"]
        md.append(f"| {f} | {b['si_target']['usual']:.2f} → {b['si_target']['recommended']:.2f} | {f3(b['usual']['mwh_per_t'])} ({ci(b['usual']['ci'])}) | "
                  f"{f3(b['recommended']['mwh_per_t'])} ({ci(b['recommended']['ci'])}) | {sci(b['saving'])} | {b['saving']['pct']:.1f}% | **{'YES' if b['saving']['real'] else 'NO'}** |")
    md += ["", "| Furnace | Target | Mean Si % (sd) | Si < 16 | Si > 19 | In spec | Mean coke / quartzite kg | Safe? |", "|---|---|---|---|---|---|---|---|"]
    for f, r in out.items():
        for n in ("usual", "recommended"):
            s = r["b"][n]
            md.append(f"| {f} | {n} ({r['b']['si_target'][n]:.2f}) | {s['si_mean']:.2f} ({s['si_sd']:.2f}) | {pct(s['si_lt_16'])} | {pct(s['si_gt_19'])} | {pct(s['in_spec'])} | "
                      f"{r['b']['coke_mean'][n]:.0f} / {r['b']['quartzite_mean'][n]:.0f} | {('**' + ('YES' if r['b']['safe'] else 'NO') + '**') if n == 'recommended' else ''} |")
    md += ["", "## Si bias: model prediction vs simulated mean", "",
           "Bias = simulated mean Si − the model's predicted median Si for the same recipe (fixed recipe, (a)). A negative number means the model over-predicts silicon. "
           "'In band' is the share of simulated taps inside the model's predicted p10–p90 Si band (80% expected). The model's own recent-history bias estimate is shown for reference.", "",
           "| Furnace | Recipe | Model Si p10 / p50 / p90 | Simulated mean Si | Bias (sim − model) | Simulated taps in p10–p90 | Model P(Si<16) | Simulated Si<16 | Model's own recent bias |", "|---|---|---|---|---|---|---|---|---|"]
    for f, r in out.items():
        for n in ("usual", "recommended"):
            m, s = r["model"][n], r["a"][n]
            md.append(f"| {f} | {n} | {m['si_p10_p50_p90'][0]:.2f} / {m['si_p10_p50_p90'][1]:.2f} / {m['si_p10_p50_p90'][2]:.2f} | {s['si_mean']:.2f} | "
                      f"**{s['si_mean'] - m['si_p10_p50_p90'][1]:+.2f}** | {pct(m['sim_in_band'])} | {pct(m['p_si_below_16'])} | {pct(s['si_lt_16'])} | {r['calibration']['si_bias_recent']:+.3f} |")
    md += ["", "Operating to a target ((b)): simulated mean Si against the target the operator was aiming at:", "",
           "| Furnace | Target | Simulated mean Si | Difference |", "|---|---|---|---|"]
    for f, r in out.items():
        for n in ("usual", "recommended"):
            md.append(f"| {f} | {n} | {r['b']['si_target'][n]:.2f} → {r['b'][n]['si_mean']:.2f} | {r['b'][n]['si_mean'] - r['b']['si_target'][n]:+.2f} |")
    md += ["", "MWh/t bias, fixed recipes: " + "; ".join(
        f"furnace {f} usual {r['a']['usual']['mwh_per_t'] - r['model']['usual']['mwh']:+.3f}, recommended {r['a']['recommended']['mwh_per_t'] - r['model']['recommended']['mwh']:+.3f}"
        for f, r in out.items()) + " (simulated − model).", "",
           "## Same-product control for (a)", "",
           "Recommended coke and flux, with quartzite rescaled until mean Si equals the usual recipe's mean Si.", "",
           "| Furnace | Quartzite kg (recommended → rescaled) | Mean Si usual / rescaled | Si < 16 | In spec | Saving at equal Si (95% CI) |", "|---|---|---|---|---|---|"]
    for f, r in out.items():
        m = r["a"]["si_matched"]
        md.append(f"| {f} | {r['model']['recommended'] and ex_by_f[f]['recommended']['recipe_kg']['kg_quartzite']:.0f} → {m['kg_quartzite']:.0f} ({m['scale']:.3f}×) | "
                  f"{r['a']['usual']['si_mean']:.2f} / {m['si_mean']:.2f} | {pct(m['si_lt_16'])} | {pct(m['in_spec'])} | {sci(m['saving'])} |")
    md += ["", "## Verdict", ""]
    for f, r in out.items():
        a, b = r["a"], r["b"]
        md.append(f"- **Furnace {f}.** (a) fixed recipes: saving {a['saving']['mean']:+.3f} MWh/t ({'real' if a['saving']['real'] else 'not shown'}), grade {'safe' if a['safe'] else 'NOT safe'} "
                  f"(Si<16 {pct(a['usual']['si_lt_16'])} → {pct(a['recommended']['si_lt_16'])}, in spec {pct(a['usual']['in_spec'])} → {pct(a['recommended']['in_spec'])}). "
                  f"(b) closed loop: saving {b['saving']['mean']:+.3f} MWh/t ({'real' if b['saving']['real'] else 'not shown'}), grade {'safe' if b['safe'] else 'NOT safe'} "
                  f"(Si<16 {pct(b['usual']['si_lt_16'])} → {pct(b['recommended']['si_lt_16'])}, in spec {pct(b['usual']['in_spec'])} → {pct(b['recommended']['in_spec'])}).")
    md += ["", "### Reading the result", "", READING, "",
           "Not tested: ore changes within the run, ore sampling error, electrode breaks, other furnaces, other ore batches. The saving CIs reflect tap noise only."]
    text = "\n".join(md) + "\n"
    (OUT / "OPTIMIZER_CHECK.md").write_text(text)
    json.dump(out, open(OUT / "optimizer_check.json", "w"), indent=2, default=str)
    print(text)


if __name__ == "__main__":
    main()
