"""Mn recovery model for the cost objective.

recovery = metal Mn (t) / Mn charged in ore (t). Physics anchor: textbook constant r_mn.
XGBoost learns the residual with monotone +1 on predicted slag basicity, coke ratio and kg_coke
(more basic slag and more carbon -> more MnO reduced). Train < SPLIT, test after; per-furnace bias
from the latest 60 days is stored for the optimizer.
"""
import json

import numpy as np
import pandas as pd

from features import GRADE_BASE, SPLIT, build, load_clean
from textbook import MN_MNO, Textbook

COLS = GRADE_BASE + ["kg_quartzite", "kg_coke", "kg_flux", "tb_basicity", "tb_c_ratio", "tb_slag_per_t"]
MONO = ["tb_basicity", "tb_c_ratio", "kg_coke"]


def mn_in_t(d):
    return d.kg_ore / 1000 * d.ore_MnO / 100 * MN_MNO


def main():
    from train import fit_xgb, mae

    d, _ = load_clean()
    tb = Textbook.load("models/textbook.json")
    X = build(d, tb)
    X["mn_rec"] = X.metal_t * X.metal_Mn / 100 / mn_in_t(X)
    tr, te = X[X.timestamp < SPLIT], X[X.timestamp >= SPLIT]
    m = fit_xgb(tr[COLS], tr.mn_rec - tb.r_mn, monotone=MONO)
    m.save_model("models/mn_recovery_residual.json")
    pred = lambda df: m.predict(df[COLS]) + tb.r_mn
    recent = X[X.timestamp > X.timestamp.max() - pd.Timedelta(days=60)]
    bias = (recent.mn_rec - pred(recent)).groupby(recent.furnace_id.astype(int), observed=True).mean()
    # slope check: model response to +0.1 predicted basicity on test rows
    up = te.copy()
    up["tb_basicity"] += 0.1
    rep = {"test_mae_point_recovery": round(mae(te.mn_rec, pred(te)), 5),
           "test_mae_constant": round(mae(te.mn_rec, np.full(len(te), tr.mn_rec.mean())), 5),
           "mean_recovery_train": round(float(tr.mn_rec.mean()), 4),
           "model_d_recovery_per_plus_0p1_basicity": round(float((pred(up) - pred(te)).mean()), 5),
           "data_corr_flux_vs_measured_basicity": round(float(X.kg_flux.corr(X.slag_basicity)), 3),
           "data_corr_recovery_vs_measured_basicity": round(float(X.mn_rec.corr(X.slag_basicity)), 3),
           "furnace_bias_latest_60d": {str(k): round(float(v), 5) for k, v in bias.items()}}
    json.dump(rep, open("models/mn_recovery.json", "w"), indent=2)
    print(json.dumps(rep, indent=1))


if __name__ == "__main__":
    main()
