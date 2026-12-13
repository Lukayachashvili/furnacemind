"""Data API for the three design screens (Audit, Advisor, Twin check). Every number is read from our real output files:
  data/design/audit.json, twin_race.json   (built by scripts/export_design_data.py from melts.csv, the model and the simulator checks)
  furnacemind/tests/{cost_check,optimizer_check}.json, RECOVERY.md, null_world/CHECKS.txt, app_data/validation.json, data/v2/FROZEN.md
  model/results/{summary,optimizer_examples}.json
The Advisor calls the model live through scripts/advisor_worker.py (model project's python).
Nothing is hard-coded; a value that cannot be found is returned as null and shown as "—" by the frontend.
"""
from __future__ import annotations

import json
import os
import re
import select
import subprocess
import sys
import threading
import time
from pathlib import Path
from typing import Any, Dict

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

HERE = Path(__file__).resolve().parent.parent
DATA = HERE / "data" / "design"
REPO = HERE.parent.parent                       # repository root: model/ (model code, data, results) and simulator/ (frozen simulator, twin checks)
SIM = Path(os.environ.get("FM_SIM_DIR", REPO / "simulator"))
MODEL = Path(os.environ.get("FM_MODEL_DIR", REPO / "model"))
MODEL_PY = Path(os.environ.get("FM_PYTHON", sys.executable))   # workers run in the same environment (needs xgboost, pandas, pyarrow)
LOG = Path(os.environ.get("FM_LOG_PATH", "/tmp/pilot_log.jsonl" if os.environ.get("VERCEL") else str(HERE / "data" / "pilot_log.jsonl")))
router = APIRouter(prefix="/api")


def _json(p: Path) -> Any:
    return json.loads(p.read_text())


def _txt(p: Path) -> str:
    return p.read_text() if p.exists() else ""


# ------------------------------------------------------------------ shared header / model facts
def _facts() -> Dict[str, Any]:
    summ = _json(MODEL / "results/summary.json")
    val = _json(SIM / "app_data/validation.json")
    frozen = _txt(SIM / "data/v2/FROZEN.md")
    down = re.search(r"Taps lost to downtime:\s*([0-9.]+)%", frozen)
    pf = summ["mondrian_calibration"]["per_furnace_test"]
    mean = lambda k: sum(x[k] for x in pf) / len(pf)
    return {
        "header": {"rows": summ["rows_raw"], "period": val["period"], "furnaces": val["furnaces"], "simulated": val["simulated"]},
        "summary": {"rows_clean": summ["rows_clean"], "split": summ["split"], "date_range": summ["date_range"], "mae": summ["test_mae_mwh_per_t"],
                    "coverage": {"mwh": mean("mwh_cover_80"), "si": mean("si_cover_80"), "mn": mean("mn_cover_80")}},
        "downtime_pct": float(down.group(1)) if down else None,
        "validation": val,
    }


def _recovery() -> Dict[str, Any]:
    md = _txt(SIM / "tests/RECOVERY.md")
    rows: Dict[str, Any] = {}
    for line in md.splitlines():
        c = [x.strip() for x in line.split("|")]
        if len(c) > 7 and c[1] in ("furnace_eff", "age_loss (days since relining)", "electrode_broken"):
            try:
                rows[c[1].split(" ")[0]] = float(c[5])
            except ValueError:
                rows[c[1].split(" ")[0]] = None
    worst = re.search(r"model's three worst furnaces are \[([^\]]*)\]; the true three worst by efficiency effect are \[([^\]]*)\]", md)
    sp = re.search(r"Spearman of the ranking vs true efficiency factor: ([+\-0-9.]+)", md)
    return {"ratio": rows, "model_worst3": worst.group(1) if worst else None, "true_worst3": worst.group(2) if worst else None,
            "spearman": float(sp.group(1)) if sp else None}


def _null() -> Dict[str, Any]:
    t = _txt(SIM / "tests/null_world/CHECKS.txt")
    sp = re.findall(r"spread ([0-9.]+)", t)
    return {"spread_v2": float(sp[0]) if len(sp) > 0 else None, "spread_null": float(sp[1]) if len(sp) > 1 else None}


# ------------------------------------------------------------------ Audit
@router.get("/audit")
def audit() -> Dict[str, Any]:
    a = _json(DATA / "audit.json")
    f = _facts()
    return {**a, **f, "recovery": _recovery()}


# ------------------------------------------------------------------ Advisor (live model through a worker process)
_W: subprocess.Popen | None = None
_WL = threading.Lock()
_CACHE: Dict[str, Any] = {}


def _worker(req: Dict[str, Any]) -> Dict[str, Any]:
    global _W
    with _WL:
        if _W is None or _W.poll() is not None:
            _W = subprocess.Popen([str(MODEL_PY), str(HERE / "scripts/advisor_worker.py")], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                  stderr=subprocess.DEVNULL, text=True, bufsize=1)
        assert _W.stdin and _W.stdout
        _W.stdin.write(json.dumps(req) + "\n")
        _W.stdin.flush()
        while True:
            line = _W.stdout.readline()
            if not line:
                raise HTTPException(status_code=503, detail="advisor worker stopped")
            if line.startswith("{"):
                break
    res = json.loads(line)
    if not res["ok"]:
        raise HTTPException(status_code=422, detail=res["error"])
    return res["result"]


def _defaults(fid: int) -> Dict[str, Any]:
    key = f"d{fid}"
    if key not in _CACHE:
        _CACHE[key] = _worker({"op": "defaults", "furnace_id": fid})
    return _CACHE[key]


def _verified(fid: int) -> Dict[str, Any] | None:
    v = _json(DATA / "audit.json")["twin_verified"].get(str(fid))
    return {**v, "taps": _json(DATA / "twin_race.json")["taps"]} if v else None


@router.get("/advisor/{fid}/defaults")
def advisor_defaults(fid: int) -> Dict[str, Any]:
    d = _defaults(fid)
    v = _verified(fid)
    pf = _json(MODEL / "results/summary.json")["mondrian_calibration"]["per_furnace_test"]
    mae = next((x["si_mae_corrected"] for x in pf if x["furnace_id"] == fid), None)
    return {**d, "twin_checked": v is not None, "twin": v, "si_mae": mae}


class AdvisorReq(BaseModel):
    furnace_id: int
    ore: Dict[str, float | str | None]
    kg_ore: float
    form: str
    electrode_mode: str
    days_since_relining: float


@router.post("/advisor/recommend")
def advisor_recommend(r: AdvisorReq) -> Dict[str, Any]:
    d = _defaults(r.furnace_id)
    labels = {"mno": "MnO", "sio2": "SiO₂", "feo": "FeO", "moist": "Moisture"}
    bad = []
    for k, name in labels.items():
        lo, hi = d["ranges"][k]
        try:
            v = float(r.ore.get(k))  # type: ignore[arg-type]
        except (TypeError, ValueError):
            bad.append({"field": name, "kind": "missing"}); continue
        if v < lo or v > hi:
            bad.append({"field": name, "kind": "range", "value": v, "lo": lo, "hi": hi})
    if bad:
        return {"status": "ore_outside", "items": bad}
    v = _verified(r.furnace_id)           # stored 500-tap result (furnaces 1, 3, 8 only): used as a fallback, never as a gate
    m = _worker({"op": "recommend", **r.model_dump()})
    if m["status"] != "ok":
        return {"status": "none", "reason": "uncertain", "detail": m.get("message")}
    stored_ok = bool(v and v["real"] and v["grade_safe"] and v["saving_mwh_per_t"] > 0 and v["in_spec_usual"] - v["in_spec_new"] <= 0.01)
    last = d["last40_si"]
    why = {"n": len(last), "mean": sum(last) / len(last), "above": sum(1 for x in last if x >= 16)}
    return {**m, "status": "ready", "twin": v, "stored_ok": stored_ok, "why": why,
            "pct": (100 * v["saving_mwh_per_t"] / v["usual_mwh_per_t"]) if v else None}


class Decision(BaseModel):
    furnace_id: int
    action: str
    reason: str | None = None
    si_from: float | None = None
    si_to: float | None = None
    predicted_si: float | None = None


@router.post("/advisor/decision")
def advisor_decision(x: Decision) -> Dict[str, Any]:
    LOG.parent.mkdir(exist_ok=True)
    with LOG.open("a") as fh:
        fh.write(json.dumps({"t": time.time(), **x.model_dump()}) + "\n")
    return advisor_log()


@router.delete("/advisor/decision/{fid}")
def advisor_undo(fid: int) -> Dict[str, Any]:
    if LOG.exists():
        rows = [json.loads(l) for l in LOG.read_text().splitlines() if l.strip()]
        for i in range(len(rows) - 1, -1, -1):
            if rows[i]["furnace_id"] == fid:
                rows.pop(i); break
        LOG.write_text("".join(json.dumps(r) + "\n" for r in rows))
    return advisor_log()


@router.get("/advisor/log")
def advisor_log() -> Dict[str, Any]:
    rows = [json.loads(l) for l in LOG.read_text().splitlines() if l.strip()] if LOG.exists() else []
    rej = [r["reason"] for r in rows if r["action"] == "rejected" and r.get("reason")]
    top = max(set(rej), key=rej.count) if rej else None
    return {"shown": len(rows), "accepted": sum(r["action"] == "accepted" for r in rows), "rejected": sum(r["action"] == "rejected" for r in rows),
            "top_reject_reason": top, "predicted_vs_lab_si": None}


@router.get("/advisor/meta")
def advisor_meta() -> Dict[str, Any]:
    a = _json(DATA / "audit.json")
    taps = _json(DATA / "twin_race.json")["taps"]
    return {"twin_verified": {k: {**v, "taps": taps} for k, v in a["twin_verified"].items()}, "log": advisor_log(), **{k: v for k, v in _facts().items() if k == "header"}}


# ------------------------------------------------------------------ live twin check (own worker, hard timeout)
TWIN_TIMEOUT_S = float(os.environ.get("FM_TWIN_TIMEOUT_S", "8"))
_TW: subprocess.Popen | None = None
_TWL = threading.Lock()


def _twin_start() -> subprocess.Popen:
    p = subprocess.Popen([str(MODEL_PY), str(HERE / "scripts/twin_worker.py")], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                         stderr=subprocess.DEVNULL, text=True, bufsize=1)
    assert p.stdout
    if not select.select([p.stdout], [], [], 20)[0] or '"ready"' not in p.stdout.readline():
        p.kill()
        raise RuntimeError("twin worker did not start")
    return p


def _twin_call(req: Dict[str, Any], timeout: float) -> Dict[str, Any]:
    """Run one live check. On timeout or any error the worker is killed (restarted next time) and a status is returned, never an exception."""
    global _TW
    with _TWL:
        t0 = time.time()
        try:
            if _TW is None or _TW.poll() is not None:
                _TW = _twin_start()
            assert _TW.stdin and _TW.stdout
            _TW.stdin.write(json.dumps(req) + "\n")
            _TW.stdin.flush()
            left = max(0.1, timeout - (time.time() - t0))
            if not select.select([_TW.stdout], [], [], left)[0]:
                _TW.kill(); _TW = None
                return {"status": "timeout"}
            res = json.loads(_TW.stdout.readline())
            return {**res["result"], "elapsed_s": round(time.time() - t0, 2)} if res["ok"] else {"status": "error", "detail": res["error"]}
        except Exception as e:  # noqa: BLE001
            try:
                if _TW is not None:
                    _TW.kill()
            finally:
                _TW = None
            return {"status": "error", "detail": f"{type(e).__name__}: {e}"}


@router.on_event("startup")
def _warm() -> None:
    threading.Thread(target=lambda: _twin_call({"op": "ping"}, 30), daemon=True).start()


class TwinLiveReq(AdvisorReq):
    si_from: float
    si_to: float
    prev_si: float


@router.post("/advisor/twin-live")
def advisor_twin_live(r: TwinLiveReq) -> Dict[str, Any]:
    return _twin_call(r.model_dump(), TWIN_TIMEOUT_S)


# ------------------------------------------------------------------ Twin check
@router.get("/twin")
def twin() -> Dict[str, Any]:
    cc = _json(SIM / "tests/cost_check.json")
    oc = _json(SIM / "tests/optimizer_check.json")
    ex = {e["furnace_id"]: e for e in _json(MODEL / "results/optimizer_examples.json")["examples"]}
    race = _json(DATA / "twin_race.json")
    price = _json(DATA / "audit.json")["price_default_gel_per_mwh"]
    f = _facts()
    claims = {int(k): ex[int(k)]["expected_savings"]["mwh_per_t"] for k in cc if int(k) in ex}
    ratios = [claims[int(k)] / cc[k]["b"]["save_mwh"]["cost"]["mean"] for k in cc if cc[k]["b"]["save_mwh"]["cost"]["mean"] > 0.01]
    recs = _json(SIM / "tests/cost_recs.json")
    coke = [abs(100 * (recs[k]["cost"]["recommended"]["recipe_kg"]["kg_coke"] / recs[k]["cost"]["usual"]["recipe_kg"]["kg_coke"] - 1)) for k in recs]
    q = [(oc[k]["a"]["recommended"]["si_lt_16"] - oc[k]["a"]["usual"]["si_lt_16"], k) for k in oc
         if ex[int(k)]["recommended"]["change_vs_usual_pct"]["kg_quartzite"] <= -7.9]
    qpick = None
    if q:
        _, k = max(q)
        qpick = {"furnace": int(k), "usual": oc[k]["a"]["usual"]["si_lt_16"], "new": oc[k]["a"]["recommended"]["si_lt_16"]}
    return {**f, "quartzite_cut": qpick, "price_default_gel_per_mwh": price, "race": race, "cost_check": cc, "optimizer_check": oc, "recovery": _recovery(), "null": _null(),
            "model_claims_mwh_per_t": claims, "overstate_factor": sum(ratios) / len(ratios) if ratios else None, "coke_cut_pct_range": [min(coke), max(coke)],
            "tested_furnaces": sorted(int(k) for k in cc)}
