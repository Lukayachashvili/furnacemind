"""Physics sanity tests for the advisor/grade models used by the optimizer.

Run: .venv/bin/python -m pytest tests/ -v   (or .venv/bin/python tests/test_physics.py)
"""
import os
import sys

import numpy as np
import pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from features import ADVISOR, SPLIT, build  # noqa: E402
from optimizer.optimize import MAX_RISK, _predict, _state, recommend  # noqa: E402

N = 500
STEP = 0.05


def _sample():
    s = _state()
    h = s["hist"]
    return h[h.timestamp >= SPLIT].sample(N, random_state=0).reset_index(drop=True), s


def _si_change(lever):
    raw, s = _sample()
    up = raw.copy()
    up[lever] *= 1 + STEP
    a, b = _predict(build(raw, s["tb"]), 1), _predict(build(up, s["tb"]), 1)
    stack = lambda p: np.column_stack([p["si_p10"], p["si"], p["si_p90"]])
    return stack(b) - stack(a)


def test_more_quartzite_raises_si():
    d = _si_change("kg_quartzite")
    assert (d[:, 1] > 0).all(), f"Si p50 fell for {(d[:, 1] <= 0).sum()}/{N} taps when quartzite +5%"
    assert (d[:, [0, 2]] >= -1e-9).all(), "Si band moved down when quartzite rose"


def test_more_coke_raises_si():
    d = _si_change("kg_coke")
    assert (d[:, 1] > 0).all(), f"Si p50 fell for {(d[:, 1] <= 0).sum()}/{N} taps when coke +5%"
    assert (d[:, [0, 2]] >= -1e-9).all(), "Si band moved down when coke rose"


def test_more_slag_never_lowers_mwh():
    raw, s = _sample()
    X = build(raw, s["tb"])
    up = X.copy()
    up["tb_slag_t"] *= 1 + STEP
    up["tb_slag_per_t"] *= 1 + STEP
    up["tb_mwh_per_t"] += s["tb"].e_slag * X.tb_slag_t * STEP / X.tb_metal_t  # textbook energy of extra slag
    a, b = _predict(X, 1), _predict(up, 1)
    for k in ["mwh", "mwh_p10", "mwh_p90"]:
        assert (b[k] - a[k] >= -1e-9).all(), f"{k} fell for {(b[k] < a[k] - 1e-9).sum()}/{N} taps with more slag"


def test_recommendation_is_grade_safe():
    for f in (1, 3, 8):
        r = recommend(f, {"ore_form": "sinter"}, {})
        rec = r["recommended"]
        if rec is None:
            continue  # "no safe recipe" is an allowed, explicit answer
        assert rec["p_si_below_16"] <= MAX_RISK, f"F{f}: P(Si<16)={rec['p_si_below_16']}"
        assert rec["p_si_above_19"] <= MAX_RISK and rec["p_mn_below_65"] <= MAX_RISK, f"F{f}: grade risk too high"


def test_more_basic_slag_never_lowers_mn_recovery():
    raw, s = _sample()
    X = build(raw, s["tb"])
    up = X.copy()
    up["tb_basicity"] += 0.05
    a, b = _predict(X, 1), _predict(up, 1)
    assert (b["mn_recovery"] - a["mn_recovery"] >= -1e-9).all(), "Mn recovery fell with more basic slag"


if __name__ == "__main__":
    fails = 0
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            try:
                fn()
                print("PASS", name)
            except AssertionError as e:
                fails += 1
                print("FAIL", name, "-", e)
    if fails:
        raise SystemExit(f"{fails} physics test(s) FAILED")
