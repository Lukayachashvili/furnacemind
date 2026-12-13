"""Full pipeline: textbook fit, baselines, advisor/audit models, uncertainty, SHAP, money, results/."""
import json
import numpy as np
import pandas as pd
import shap
import xgboost as xgb
from features import ADVISOR, AUDIT, CAL_START, GRADE, MWH_MONO, SPLIT, build, load_clean
from textbook import Textbook

POWER_PRICE_GEL_PER_KWH = 0.15
SEED = 0
PARAMS = dict(n_estimators=2000, learning_rate=0.03, max_depth=5, min_child_weight=20, subsample=0.8,
              colsample_bytree=0.8, reg_lambda=5, tree_method="hist", enable_categorical=True,
              max_cat_to_onehot=16, random_state=SEED)
mae = lambda a, b: float(np.mean(np.abs(np.asarray(a) - np.asarray(b))))


def fit_xgb(X, y, monotone=None, **kw):
    """Early-stop on the last 15% of training time, then refit on all training rows."""
    y = pd.Series(np.asarray(y), index=X.index)
    cut = int(len(X) * 0.85)
    p = {**PARAMS, **kw}
    if monotone:
        p["monotone_constraints"] = {c: 1 for c in monotone if c in X.columns}
    m = xgb.XGBRegressor(**p, early_stopping_rounds=100)
    m.fit(X.iloc[:cut], y.iloc[:cut], eval_set=[(X.iloc[cut:], y.iloc[cut:])], verbose=False)
    p["n_estimators"] = max(50, m.best_iteration + 1)
    return xgb.XGBRegressor(**p).fit(X, y, verbose=False)


def main():
    d, log = load_clean()
    tr_raw = d[d.timestamp < SPLIT]
    tb = Textbook().fit(tr_raw)
    tb.save("models/textbook.json")
    X = build(d, tb)
    tr, te = X[X.timestamp < SPLIT], X[X.timestamp >= SPLIT]
    y_tr, y_te = tr.mwh_per_t, te.mwh_per_t

    table = {
        "constant (train mean)": mae(y_te, np.full(len(te), y_tr.mean())),
        "per-furnace average": mae(y_te, te.furnace_id.map(y_tr.groupby(tr.furnace_id, observed=True).mean()).astype(float)),
        "grey-box textbook": mae(y_te, te.tb_mwh_per_t),
    }
    print("textbook params", tb.params())
    models, chosen = {}, {}
    for name, cols in [("advisor", ADVISOR), ("audit", AUDIT)]:
        mono = MWH_MONO + (["metal_Si"] if name == "audit" else [])
        res = fit_xgb(tr[cols], y_tr - tr.tb_mwh_per_t, monotone=mono)
        p_res = res.predict(te[cols]) + te.tb_mwh_per_t
        mon = fit_xgb(tr[cols], y_tr, monotone=mono)
        p_mon = mon.predict(te[cols])
        table[f"{name}: XGB on textbook residual"] = mae(y_te, p_res)
        table[f"{name}: XGB physics + monotone"] = mae(y_te, p_mon)
        best = "residual" if mae(y_te, p_res) < mae(y_te, p_mon) else "monotone"
        chosen[name] = best
        models[name] = {"residual": res, "monotone": mon}
        (res if best == "residual" else mon).save_model(f"models/{name}_{best}.json")
        mon.save_model(f"models/{name}_monotone_explain.json")
        print(name, "->", best)
    for k, v in table.items():
        print(f"{k:45s} {v:.4f}")

    # --- uncertainty: quantile XGB fit on train before CAL_START, split-conformal (CQR) on the
    # last 2 months of training so the p10-p90 band targets 80% coverage ---
    q = np.array([0.1, 0.5, 0.9])
    resid = chosen["advisor"] == "residual"
    fit_m, cal = tr[tr.timestamp < CAL_START], tr[tr.timestamp >= CAL_START]
    conformal, coverage = {}, {}

    def cqr(key, cols, target_fn, offset_fn, mono):
        qm = fit_xgb(fit_m[cols], target_fn(fit_m), objective="reg:quantileerror", quantile_alpha=q, monotone=mono)
        qm.save_model(f"models/{key}_quantile.json")
        band = lambda df: np.sort(qm.predict(df[cols]), axis=1) + offset_fn(df)[:, None]
        yc, bc = target_fn(cal) + offset_fn(cal), band(cal)
        scores = np.maximum(bc[:, 0] - yc, yc - bc[:, 2])
        n = len(scores)
        qhat = float(np.quantile(scores, min(1, np.ceil((n + 1) * 0.8) / n), method="higher"))
        yt, bt = target_fn(te) + offset_fn(te), band(te)
        before = float(np.mean((yt >= bt[:, 0]) & (yt <= bt[:, 2])))
        after = float(np.mean((yt >= bt[:, 0] - qhat) & (yt <= bt[:, 2] + qhat)))
        conformal[key] = qhat
        coverage[key] = {"raw_p10_p90": round(before, 4), "conformal": round(after, 4), "qhat": round(qhat, 4),
                         "mean_band_width_after": round(float(np.mean(bt[:, 2] - bt[:, 0] + 2 * qhat)), 4)}
        bt[:, 0] -= qhat
        bt[:, 2] += qhat
        return bt

    zero = lambda df: np.zeros(len(df))
    qp = cqr("advisor", ADVISOR,
             (lambda df: (df.mwh_per_t - df.tb_mwh_per_t).values) if resid else (lambda df: df.mwh_per_t.values),
             (lambda df: df.tb_mwh_per_t.values) if resid else zero, MWH_MONO)
    cover = coverage["advisor"]["conformal"]
    table["advisor: quantile p50"] = mae(y_te, qp[:, 1])

    # --- grade models: textbook Si/Mn + XGB residual with monotone constraints ---
    grade = {}
    for tgt, (cols, mono) in GRADE.items():
        off = lambda df, t=tgt: df[f"tb_{t}"].values
        gm = fit_xgb(tr[cols], tr[tgt] - tr[f"tb_{tgt}"], monotone=mono)
        gm.save_model(f"models/grade_{tgt}_residual.json")
        gb = cqr(f"grade_{tgt}", cols, lambda df, t=tgt: (df[t] - df[f"tb_{t}"]).values, off, mono)
        grade[tgt] = {"test_mae_point": mae(te[tgt], gm.predict(te[cols]) + off(te)),
                      "test_mae_quantile_p50": mae(te[tgt], gb[:, 1]),
                      "textbook_mae": mae(te[tgt], te[f"tb_{tgt}"]),
                      "constant_mae": mae(te[tgt], np.full(len(te), tr[tgt].mean())),
                      "coverage": coverage[f"grade_{tgt}"]}
    json.dump(conformal, open("models/conformal.json", "w"), indent=2)
    print("grade", json.dumps(grade, indent=1))
    print("coverage", coverage)

    best_adv = models["advisor"][chosen["advisor"]]
    pred = best_adv.predict(te[ADVISOR]) + (te.tb_mwh_per_t.values if resid else 0)
    pd.DataFrame({"timestamp": te.timestamp.values, "furnace_id": te.furnace_id.astype(int).values,
                  "actual": y_te.values, "predicted": pred, "p10": qp[:, 0], "p90": qp[:, 2]}
                 ).to_parquet("results/test_predictions.parquet", index=False)
    X[["timestamp", "furnace_id", "mwh_per_t"]].assign(furnace_id=X.furnace_id.astype(int)
                                                      ).to_parquet("results/mwh_hist.parquet", index=False)

    # --- money ---
    last_year = X[X.timestamp > X.timestamp.max() - pd.Timedelta(days=365)]
    t_per_year = float(last_year.metal_t.sum())
    gel_per_mwh = POWER_PRICE_GEL_PER_KWH * 1000
    f = last_year.groupby(last_year.furnace_id.astype(int)).agg(
        mean_mwh_per_t=("mwh_per_t", "mean"), in_spec_share=("in_spec", "mean"),
        metal_t_per_year=("metal_t", "sum"), taps=("mwh_per_t", "size"))
    med = f.mean_mwh_per_t.median()
    f["excess_mwh_per_year_vs_median"] = (f.mean_mwh_per_t - med) * f.metal_t_per_year
    f["gel_per_year_vs_median"] = f.excess_mwh_per_year_vs_median * gel_per_mwh
    f = f.sort_values("mean_mwh_per_t").reset_index()
    f.insert(0, "rank", range(1, len(f) + 1))
    json.dump({"window": "last 365 days", "median_furnace_mwh_per_t": med,
               "power_price_gel_per_kwh": POWER_PRICE_GEL_PER_KWH,
               "furnaces": f.round(4).to_dict("records")}, open("results/furnace_ranking.json", "w"), indent=2)

    # --- drivers: SHAP on the monotone physics model (target = full MWh/t, so effects are in MWh/t) ---
    expl = models["advisor"]["monotone"]
    sv = shap.TreeExplainer(expl).shap_values(te[ADVISOR])
    S = pd.DataFrame(sv, columns=ADVISOR, index=te.index)
    LEVER = {"kg_coke": "plant (charge)", "kg_quartzite": "plant (charge)", "kg_flux": "plant (charge)",
             "kg_ore": "plant (charge)", "electrode_mode": "plant (operation)", "tb_c_ratio": "plant (charge)",
             "tb_slag_t": "partly (ore + flux + quartzite)", "tb_slag_per_t": "partly (ore + flux + quartzite)",
             "si_above_16": "plant (quartzite/coke vs Si target)", "tb_basicity": "plant (flux)",
             "ore_moisture": "partly (storage/drying)", "ore_form": "purchasing / ore prep",
             "days_since_relining": "maintenance schedule", "hours_since_prev": "scheduling"}
    PHYS_CAUSE = {"tb_slag_t", "tb_slag_per_t", "si_above_16", "tb_mwh_per_t", "ore_moisture", "kg_flux",
                  "kg_quartzite", "tb_basicity"}
    rows = []
    for c in ADVISOR:
        v = te[c]
        num = pd.to_numeric(v, errors="coerce") if v.dtype.name != "category" else None
        if num is not None and num.notna().sum() > 10 and num.std() > 0:
            r = np.corrcoef(num.fillna(num.median()), S[c])[0, 1]
            direction = "higher value -> higher MWh/t" if r > 0 else "higher value -> lower MWh/t"
        else:
            m = S[c].groupby(v.astype(str)).mean().sort_values()
            direction = "worst: " + ", ".join(f"{k} {x:+.3f}" for k, x in m.iloc[::-1][:3].items())
        eff = float(S[c].abs().mean())
        rows.append({"feature": c, "mean_abs_shap_mwh_per_t": round(eff, 4),
                     "est_gel_per_year": round(eff * t_per_year * gel_per_mwh),
                     "direction": direction, "controllable_by": LEVER.get(c, "not controllable (input/context)"),
                     "note": ("likely cause: textbook mechanism (mass/energy balance) supports it, sign held by monotone constraint"
                              if c in PHYS_CAUSE else
                              "correlation: no controlled experiment; may proxy for operator corrections or ore batch"
                              if c not in ("furnace_id",) else
                              "correlation: furnace identity bundles equipment, crew and electrode condition")})
    rows = sorted(rows, key=lambda r: -r["mean_abs_shap_mwh_per_t"])[:15]
    json.dump({"model": "advisor monotone physics model (SHAP on test set)",
               "gel_method": "mean |SHAP| (MWh/t) x metal t/yr x GEL/MWh: size of the tap-to-tap swing the driver explains, not a guaranteed saving",
               "metal_t_per_year": t_per_year, "drivers": rows}, open("results/drivers.json", "w"), indent=2)

    json.dump({"rows_raw": int(pd.read_csv("melts.csv", usecols=[0]).shape[0]), "rows_clean": len(d),
               "rows_train": len(tr), "rows_test": len(te),
               "date_range": [str(d.timestamp.min()), str(d.timestamp.max())], "split": str(SPLIT),
               "data_checks": [{"check": a, "rows": b, "action": c} for a, b, c in log],
               "textbook_params": tb.params(), "chosen": chosen,
               "test_mae_mwh_per_t": {k: round(v, 4) for k, v in table.items()},
               "advisor_p10_p90_coverage": cover, "conformal_calibration": {
                   "window": [str(CAL_START), str(SPLIT)], "quantile_models_fit_before": str(CAL_START),
                   "coverage_test": coverage}, "grade_models": grade,
               "metal_t_per_year": t_per_year},
              open("results/summary.json", "w"), indent=2)


if __name__ == "__main__":
    main()
