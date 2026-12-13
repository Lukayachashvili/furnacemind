"""Live twin check worker (line-delimited JSON on stdin/stdout), run under the MODEL project's python.
Imports the frozen simulator (script.py) and sim_api in place; changes neither. For the entered ore it runs the baseline operator
(post-lab reductant correction, as in OPTIMIZER_CHECK/COST_CHECK variant b) at the usual and the recommended Si target, with the same
seeds and the same furnace temperature path in both arms (paired), and reports the saving and the grade.
Fewer taps than the stored 500-tap run: N_WARM warm-up + N_TAPS counted.
"""
import json
import os
import sys
import time

import numpy as np

SIM = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), "simulator")
os.chdir(SIM)
sys.path.insert(0, SIM)
import script as sim  # noqa: E402
import sim_api  # noqa: E402

N_WARM, N_TAPS, BLOCK, N_BOOT = 30, 100, 20, 1000
ORE_KEYS = ("MnO", "SiO2", "FeO", "CaO", "MgO", "Al2O3", "moisture")
UI = {"mno": "MnO", "sio2": "SiO2", "feo": "FeO", "moist": "moisture", "cao": "CaO", "mgo": "MgO", "al2o3": "Al2O3"}


def temp_path(f, n):  # same AR(1) furnace-temperature path as tests/optimizer_check.py
    r = np.random.default_rng(900 + f)
    t = np.empty(n)
    t[0] = r.normal(0, 0.35 / np.sqrt(1 - 0.85 ** 2))
    for i in range(1, n):
        t[i] = 0.85 * t[i - 1] + r.normal(0, 0.35)
    return t


def arm(f, target, ore, days, form, temps, heel0):
    op = sim.BaselineOperator(sim_api.furnace_params(f)["target_basicity"])
    op.SI_MARGIN = target - sim.SPEC_SI_MIN
    heel, rows = heel0, []
    for i in range(len(temps)):
        rec = op.recipe(ore, form)
        o = sim_api.run_charge(f, rec, ore, {"days_since_relining": days, "electrode_broken": 0, "temp_state": temps[i], "heel_si": heel}, seed=100_000 * f + i)
        op.correct(o["metal_Si"], rec["si_target"])
        heel = o["heel_si"]
        rows.append(o)
    return rows[-N_TAPS:]


def block_ci(x, rng):
    n = len(x)
    nb = -(-n // BLOCK)
    idx = (rng.integers(0, n - BLOCK + 1, (N_BOOT, nb))[:, :, None] + np.arange(BLOCK)).reshape(N_BOOT, -1)[:, :n]
    s = x[idx].mean(axis=1)
    return float(np.percentile(s, 2.5)), float(np.percentile(s, 97.5))


def check(a):
    t0 = time.time()
    f = int(a["furnace_id"])
    ore = {UI[k]: float(v) for k, v in a["ore"].items() if k in UI and v is not None}
    temps = temp_path(f, N_WARM + N_TAPS)
    heel0 = float(a["prev_si"])
    u = arm(f, float(a["si_from"]), ore, float(a["days_since_relining"]), a["form"], temps, heel0)
    r = arm(f, float(a["si_to"]), ore, float(a["days_since_relining"]), a["form"], temps, heel0)
    mu = np.array([x["mwh_per_t"] for x in u]); mr = np.array([x["mwh_per_t"] for x in r])
    d = mu - mr
    lo, hi = block_ci(d, np.random.default_rng(7))
    st = lambda rows: {"in_spec": float(np.mean([x["in_spec"] for x in rows])), "si_lt_16": float(np.mean([x["metal_Si"] < 16 for x in rows])), "mwh": float(np.mean([x["mwh_per_t"] for x in rows]))}
    su, sr = st(u), st(r)
    safe = sr["in_spec"] >= su["in_spec"] - 0.01 and sr["si_lt_16"] <= 0.05
    return {"status": "ok", "taps": N_TAPS, "saving_mwh_per_t": float(d.mean()), "ci": [lo, hi], "real": lo > 0, "pct": float(100 * d.mean() / su["mwh"]),
            "usual": su, "new": sr, "grade_safe": bool(safe), "seconds": round(time.time() - t0, 2)}


if __name__ == "__main__":
    sim_api.furnace_params(1)  # warm: rebuilds the frozen furnace parameters once
    print(json.dumps({"ready": True}), flush=True)
    for line in sys.stdin:
        try:
            q = json.loads(line)
            print(json.dumps({"ok": True, "result": {"status": "ok"} if q.get("op") == "ping" else check(q)}), flush=True)
        except Exception as e:  # noqa: BLE001
            print(json.dumps({"ok": False, "error": f"{type(e).__name__}: {e}"}), flush=True)
