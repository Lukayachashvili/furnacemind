"""Per-furnace bias correction + Mondrian (per-furnace) split-conformal calibration.

Evaluation (test period): point models refit on train before CAL_START so every calibration
residual is out-of-sample. Two schemes:
  static  - per-furnace bias + residual quantiles from the last 2 months of training
  rolling - per-furnace bias + residual quantiles from the 60 days before each test month
Deployment: the full-train models with per-furnace residuals from the latest 60 days
-> models/mondrian.json (bias, residual pairs) used by the optimizer.
"""
import json

import numpy as np
import pandas as pd

from features import ADVISOR, CAL_START, GRADE, MWH_MONO, SPLIT, build, load_clean
from textbook import Textbook
from train import fit_xgb, mae
import xgboost as xgb

WINDOW = pd.Timedelta(days=60)
TARGETS = {"si": "metal_Si", "mn": "metal_Mn", "mwh": "mwh_per_t"}


def lo_hi(r, a=0.1):
    """Finite-sample conformal quantiles of signed residuals for a (1-2a) two-sided band."""
    r = np.sort(r)
    n = len(r)
    lo = r[max(int(np.floor(a * (n + 1))) - 1, 0)]
    hi = r[min(int(np.ceil((1 - a) * (n + 1))) - 1, n - 1)]
    return lo, hi


def point_preds(X, models, tb_off=True):
    out = {}
    for k, tgt in TARGETS.items():
        cols = ADVISOR if k == "mwh" else GRADE[tgt][0]
        out[k] = models[k].predict(X[cols]) + X[f"tb_{tgt}"].values
    return pd.DataFrame(out, index=X.index)


def fit_models(tr):
    m = {}
    for k, tgt in TARGETS.items():
        cols, mono = (ADVISOR, MWH_MONO) if k == "mwh" else GRADE[tgt]
        m[k] = fit_xgb(tr[cols], tr[tgt] - tr[f"tb_{tgt}"], monotone=mono)
    return m


def offsets(X, P, start, end):
    """Rolling-60d per-furnace bias + centred residual quantiles for every tap in [start, end).
    Calibration residuals come from the 60 days before the tap's month, same furnace."""
    ev = X[(X.timestamp >= start) & (X.timestamp < end)]
    res = {k: X[TARGETS[k]] - P[k] for k in TARGETS}
    cols = [f"{k}_{s}" for k in TARGETS for s in ("pt", "lo", "hi", "q02", "q98")]
    adj = pd.DataFrame(index=ev.index, columns=cols, dtype=float)
    fur = X.furnace_id.astype(int)
    for (f, per), blk in ev.groupby([ev.furnace_id.astype(int), ev.timestamp.dt.to_period("M")], observed=True):
        m0 = per.start_time
        cm = (X.timestamp >= m0 - WINDOW) & (X.timestamp < m0) & (fur == f)
        for k in TARGETS:
            r = res[k][cm].dropna()
            c = r - r.mean()
            lo, hi = lo_hi(c)
            q02, q98 = lo_hi(c, 0.02)
            adj.loc[blk.index, f"{k}_pt"] = P.loc[blk.index, k] + r.mean()
            adj.loc[blk.index, [f"{k}_lo", f"{k}_hi", f"{k}_q02", f"{k}_q98"]] = [lo, hi, q02, q98]
    return ev, adj


def tune_scale(ev, adj):
    """Smallest widening factor per target so the 80% band covers 80% and <=2% fall below the q02 bound."""
    out = {}
    grid = np.arange(1.0, 2.51, 0.02)
    for k, tgt in TARGETS.items():
        y, pt = ev[tgt].values, adj[f"{k}_pt"].values
        cov = lambda s: np.mean((y >= pt + s * adj[f"{k}_lo"]) & (y <= pt + s * adj[f"{k}_hi"]))
        tail = lambda s: max(np.mean(y < pt + s * adj[f"{k}_q02"]), np.mean(y > pt + s * adj[f"{k}_q98"]))
        out[k] = {"s80": float(next((g for g in grid if cov(g) >= 0.80), grid[-1])),
                  "s02": float(next((g for g in grid if tail(g) <= 0.02), grid[-1]))}
    return out


def report(ev, adj, P, scale, label):
    rows = []
    for f, g in ev.groupby(ev.furnace_id.astype(int), observed=True):
        a = adj.loc[g.index]
        row = {"furnace_id": int(f), "scheme": label}
        for k, tgt in TARGETS.items():
            y, pt = g[tgt], a[f"{k}_pt"]
            s80, s02 = (scale[k]["s80"], scale[k]["s02"]) if scale else (1, 1)
            row[f"{k}_bias_raw"] = round(float((y - P.loc[g.index, k]).mean()), 3)
            row[f"{k}_mae_raw"] = round(mae(y, P.loc[g.index, k]), 3)
            row[f"{k}_bias_corrected"] = round(float((y - pt).mean()), 3)
            row[f"{k}_mae_corrected"] = round(mae(y, pt), 3)
            row[f"{k}_cover_80"] = round(float(((y >= pt + s80 * a[f"{k}_lo"]) & (y <= pt + s80 * a[f"{k}_hi"])).mean()), 3)
            row[f"{k}_below_q02"] = round(float((y < pt + s02 * a[f"{k}_q02"]).mean()), 4)
        row["si_below16_actual"] = round(float((g.metal_Si < 16).mean()), 4)
        rows.append(row)
    return pd.DataFrame(rows)


def main():
    d, _ = load_clean()
    tb = Textbook.load("models/textbook.json")
    X = build(d, tb)
    X = X.rename(columns={"tb_mwh_per_t_": "tb_mwh_per_t"}).loc[:, lambda x: ~x.columns.duplicated()]
    # 1) tune the drift widening factor out-of-sample BEFORE the test period
    tune_cut = CAL_START - WINDOW
    print("fitting tuning models (before", tune_cut, ") ...")
    Pt = point_preds(X, fit_models(X[X.timestamp < tune_cut]))
    scale = tune_scale(*offsets(X, Pt, CAL_START, SPLIT))
    print("widening factors", scale)
    # 2) evaluate on test with models fit before CAL_START (rolling windows are out-of-sample)
    print("fitting evaluation models (before", CAL_START, ") ...")
    P = point_preds(X, fit_models(X[X.timestamp < CAL_START]))
    ev_te, adj_te = offsets(X, P, SPLIT, X.timestamp.max() + pd.Timedelta(seconds=1))
    ev = pd.concat([report(ev_te, adj_te, P, None, "mondrian_rolling_60d"),
                    report(ev_te, adj_te, P, scale, "mondrian_rolling_60d_widened")])
    pd.set_option("display.width", 250)
    show = ["furnace_id", "scheme", "si_bias_raw", "si_bias_corrected", "si_mae_raw", "si_mae_corrected",
            "si_cover_80", "si_below_q02", "mwh_cover_80", "mn_cover_80", "mn_below_q02"]
    print(ev[show].to_string(index=False))
    print(ev.groupby("scheme")[show[2:]].mean().round(3).to_string())

    # --- deployment calibration: full-train models, latest 60 days, per furnace ---
    full = {}
    for k, tgt in TARGETS.items():
        m = xgb.XGBRegressor()
        m.load_model(f"models/{'advisor' if k == 'mwh' else 'grade_' + tgt}_residual.json")
        full[k] = m
    recent = X[X.timestamp > X.timestamp.max() - WINDOW]
    Pr = point_preds(recent, full)
    dep = {"window": [str(recent.timestamp.min()), str(recent.timestamp.max())], "scale": scale, "furnaces": {}}
    for f, g in recent.groupby(recent.furnace_id.astype(int), observed=True):
        e = {}
        for k, tgt in TARGETS.items():
            r = (g[tgt] - Pr.loc[g.index, k])
            e[f"{k}_bias"] = float(r.mean())
            e[f"{k}_resid"] = (r - r.mean()).round(4).tolist()  # paired by tap (same order for all targets)
        dep["furnaces"][str(int(f))] = e
    json.dump(dep, open("models/mondrian.json", "w"))
    summ = json.load(open("results/summary.json"))
    summ["mondrian_calibration"] = {
        "method": "per-furnace bias + per-furnace split-conformal residual quantiles; evaluation models fit before "
                  + str(CAL_START) + "; deployment uses latest 60 days with full-train models",
        "per_furnace_test": ev.to_dict("records"),
        "mean_over_furnaces": ev.groupby("scheme").mean(numeric_only=True).drop(columns="furnace_id").round(4).to_dict("index"),
        "deployment_bias": {f: {k: round(v[f"{k}_bias"], 3) for k in TARGETS} for f, v in dep["furnaces"].items()},
    }
    json.dump(summ, open("results/summary.json", "w"), indent=2)


if __name__ == "__main__":
    main()
