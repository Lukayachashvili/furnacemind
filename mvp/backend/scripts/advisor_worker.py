"""Advisor worker: line-delimited JSON on stdin/stdout. Runs under the MODEL project's python (xgboost, features) and imports the frozen simulator's
standard charge formula in place (script.BaselineOperator, not copied). Reads the model folder only.

ops:  defaults {furnace_id}                      -> last batch in melts.csv, furnace state, last 40 lab Si, ore ranges, current Si target
      recommend {furnace_id, ore, kg_ore, form, electrode_mode, days_since_relining}
"""
import json
import os
import sys

import numpy as np
import pandas as pd

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))   # repository root
MODEL = os.path.join(REPO, "model")
SIM = os.path.join(REPO, "simulator")
os.chdir(MODEL)
sys.path.insert(0, MODEL)
sys.path.insert(0, SIM)
from optimizer import optimize as O  # noqa: E402
import script as sim  # noqa: E402
import sim_api  # noqa: E402

ORE_UI = {"mno": "ore_MnO", "sio2": "ore_SiO2", "feo": "ore_FeO", "moist": "ore_moisture", "cao": "ore_CaO", "mgo": "ore_MgO", "al2o3": "ore_Al2O3", "p": "ore_P"}
_target_cache = {}


def hist():
    return O._state()["hist"]


def last_tap(f):
    h = hist()
    return h[h.furnace_id == f].iloc[-1]


def current_target(f):
    if f not in _target_cache:
        _target_cache[f] = O.recommend(f, {}, {}, True, "cost")["usual"]["si_target"]
    return _target_cache[f]


def defaults(f):
    h = hist()
    hf = h[h.furnace_id == f]
    t = hf.iloc[-1]
    ranges = {k: [float(h[c].quantile(0.01)), float(h[c].quantile(0.99))] for k, c in ORE_UI.items()}
    return {"furnace_id": f, "timestamp": str(t.timestamp), "form": str(t.ore_form), "kg_ore": float(t.kg_ore),
            "ore": {k: (None if pd.isna(t[c]) else float(t[c])) for k, c in ORE_UI.items()},
            "days_since_relining": float(t.days_since_relining), "electrode_mode": str(t.electrode_mode),
            "prev": {"metal_Si": float(t.metal_Si), "metal_t": float(t.metal_t)},
            "last40_si": [float(x) for x in hf.metal_Si.tail(40)], "current_si_target": float(current_target(f)),
            "ranges": ranges, "ore_forms": sorted(str(x) for x in h.ore_form.unique()),
            "spec": {"si": [sim.SPEC_SI_MIN, sim.SPEC_SI_MAX], "mn_min": sim.SPEC_MN_MIN, "c_max": sim.SPEC_C_MAX},
            "rules": {"trust": O.TRUST, "max_risk": O.MAX_RISK, "bounds_pct": [1, 99]}}


def standard_charge(f, ore, kg_ore, form, target):
    op = sim.BaselineOperator(sim_api.furnace_params(f)["target_basicity"])
    op.SI_MARGIN = target - sim.SPEC_SI_MIN
    meas = {k: float(ore[k]) for k in ("MnO", "SiO2", "FeO", "CaO", "MgO", "Al2O3", "moisture")}
    rec = op.recipe(meas, form)
    s = kg_ore / rec["kg_ore"]
    return {"kg_ore": kg_ore, "kg_coke": rec["kg_coke"] * s, "kg_quartzite": rec["kg_quartzite"] * s, "kg_flux": rec["kg_flux"] * s}


def predict(f, ore_full, ctx, ch):
    X = O._rows(f, ore_full, ctx, np.array([[ch["kg_coke"], ch["kg_quartzite"], ch["kg_flux"]]]))
    p = O._predict(X, f, True)
    g = lambda k: float(np.ravel(p[k])[0])
    return {"si": g("si"), "si_band": (g("si_p90") - g("si_p10")) / 2, "mwh": g("mwh"), "mwh_band": (g("mwh_p90") - g("mwh_p10")) / 2, "mn": g("mn"),
            "metal_t": g("metal_t"), "risk_si_low": g("p_si_low"), "mn_recovery": g("mn_recovery"), "min_safe_si": g("min_safe_si")}


def recommend(a):
    f = int(a["furnace_id"])
    o = a["ore"]
    ore_in = {ORE_UI[k]: float(v) for k, v in o.items() if k in ORE_UI and v not in (None, "")}
    ore_in["ore_form"] = a["form"]
    ore_in["kg_ore"] = float(a["kg_ore"])
    ctx = {"electrode_mode": a["electrode_mode"], "days_since_relining": int(float(a["days_since_relining"]))}
    r = O.recommend(f, ore_in, ctx, True, "cost")
    if r.get("recommended") is None:
        return {"status": "uncertain", "message": r.get("message")}
    ore_full, ctx_full = O.resolve_inputs(f, ore_in, ctx)
    frm, to = r["usual"]["si_target"], r["recommended"]["si_target"]
    ore_op = {k: float(ore_full[ORE_UI[kk]]) for k, kk in (("MnO", "mno"), ("SiO2", "sio2"), ("FeO", "feo"), ("CaO", "cao"), ("MgO", "mgo"), ("Al2O3", "al2o3"), ("moisture", "moist"))}
    usual = standard_charge(f, ore_op, float(a["kg_ore"]), a["form"], frm)
    raw = standard_charge(f, ore_op, float(a["kg_ore"]), a["form"], to)
    # the model was fitted within +-TRUST of the usual charge (optimize.TRUST = 8 %): each lever change is clamped to that range
    new, clamped = dict(raw), {}
    for k in ("kg_coke", "kg_quartzite", "kg_flux"):
        lo, hi = usual[k] * (1 - O.TRUST), usual[k] * (1 + O.TRUST)
        if not lo <= raw[k] <= hi:
            clamped[k] = {"raw_pct": 100 * (raw[k] / usual[k] - 1), "pct": 100 * (min(max(raw[k], lo), hi) / usual[k] - 1)}
            new[k] = min(max(raw[k], lo), hi)
    return {"status": "ok", "from": frm, "to": to, "usual_charge": usual, "new_charge": new, "raw_charge": raw, "clamped": clamped, "max_change_pct": 100 * O.TRUST,
            "pred": predict(f, ore_full, ctx_full, new), "pred_usual": predict(f, ore_full, ctx_full, usual),
            "model_free_optimum_kg": r["recommended"]["recipe_kg"], "min_safe_si_target": r["calibration"]["min_safe_si_target"]}


for line in sys.stdin:
    try:
        req = json.loads(line)
        res = defaults(int(req["furnace_id"])) if req["op"] == "defaults" else recommend(req)
        print(json.dumps({"ok": True, "result": res}), flush=True)
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": f"{type(e).__name__}: {e}"}), flush=True)
