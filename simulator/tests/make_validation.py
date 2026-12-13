"""Build app_data/validation.json: frozen simulator (v2) vs the plant figures from the contact.

The simulator was calibrated to these figures, so agreement shows the calibration worked; it does not validate
the physics. The file says so, and the app should show that line next to the table.
"""
import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT.parent / "model" / "melts.csv"        # same file as data/v2/melts.csv (sha256 in data/v2/FROZEN.md)
OUT = ROOT / "app_data/validation.json"
TAP_TOLERANCE = 0.5                 # our tolerance around "about 8 taps per furnace per day"


def dist(s):
    return {"mean": round(float(s.mean()), 3), "p10": round(float(s.quantile(.1)), 3), "p90": round(float(s.quantile(.9)), 3)}


def status(value, lo, hi):
    return "within_plant_range" if lo <= value <= hi else "outside_plant_range"


def main():
    m = pd.read_csv(SRC, parse_dates=["timestamp"])
    sha = hashlib.sha256(SRC.read_bytes()).hexdigest()
    checks = []

    def add(key, label, unit, plant_lo, plant_hi, plant_text, series, note=""):
        d = dist(series)
        checks.append({"key": key, "label": label, "unit": unit, "plant_range": [plant_lo, plant_hi], "plant_text": plant_text,
                       "plant_source": "plant contact, 4-5 Dec 2026", "sim": d, "status": status(d["mean"], plant_lo, plant_hi),
                       "judged_on": "simulated mean", "note": note})

    add("metal_t_per_tap", "Metal per tap", "t", 8, 9, "8-9 t per tap", m.metal_t)
    add("slag_t_per_tap", "Slag per tap", "t", 6, 7, "6-7 t per tap", m.slag_t)
    per_f = m.groupby("furnace_id").mwh_per_t.mean()
    add("mwh_per_t", "Energy per ton of metal", "MWh/t", 4.5, 4.9, "4.5-4.9 MWh per ton, per furnace on average", m.mwh_per_t,
        note=f"Furnace averages run {per_f.min():.2f} to {per_f.max():.2f}; the worst furnace averages {per_f.max() - 4.9:+.2f} MWh/t "
             f"against the top of the plant's range, and single taps spread wider (p10 to p90 above).")

    # off-spec: the plant gave no number, only "rare, mostly Si"
    sp_si = ~m.metal_Si.between(16, 19)
    sp_mn = m.metal_Mn < 65
    sp_c = m.metal_C > 2
    off = ~m.in_spec
    checks.append({"key": "off_spec_share", "label": "Off-spec metal", "unit": "share of taps", "plant_range": None,
                   "plant_text": "rare, mostly silicon (no number given)", "plant_source": "plant contact, 4-5 Dec 2026",
                   "sim": {"share": round(float(off.mean()), 4), "of_which_si": round(float((off & sp_si).sum() / off.sum()), 3),
                           "of_which_mn": round(float((off & sp_mn).sum() / off.sum()), 3),
                           "of_which_c": round(float((off & sp_c).sum() / off.sum()), 3)},
                   "status": "no_plant_number", "judged_on": "qualitative: 'rare'",
                   "note": "Simulated share is about 3%. The plant gave no figure, so this is consistent with 'rare' but is not a measured match."})

    # taps per furnace per day
    day = m.timestamp.dt.floor("D")
    per_op_day = m.groupby(["furnace_id", day]).size()
    n_days = (m.timestamp.max().floor("D") - m.timestamp.min().floor("D")).days + 1
    per_cal_day = len(m) / (m.furnace_id.nunique() * n_days)
    op_mean = float(per_op_day.mean())
    checks.append({"key": "taps_per_furnace_per_day", "label": "Taps per furnace per day", "unit": "taps", "plant_range": [8 - TAP_TOLERANCE, 8 + TAP_TOLERANCE],
                   "plant_text": "about 8 (4 taps per 12 h)", "plant_source": "plant contact, 4-5 Dec 2026",
                   "sim": {"per_operating_day": round(op_mean, 2), "per_calendar_day_incl_downtime": round(per_cal_day, 2)},
                   "status": status(op_mean, 8 - TAP_TOLERANCE, 8 + TAP_TOLERANCE), "judged_on": "per operating day, tolerance +/-0.5 is ours",
                   "note": "The contact also said a tap every ~2.5 h, which would be 9.6 a day; 4 per 12 h (8 a day) was used. "
                           "Calendar-day figure includes relining outages and unplanned stops."})

    # derived cross-checks (our estimates, not plant data)
    last = m[m.timestamp > m.timestamp.max() - pd.Timedelta(days=365)]
    metal_per_furnace_day = m.groupby("furnace_id").metal_t.sum().mean() / n_days
    derived = [
        {"key": "metal_per_furnace_day", "label": "Metal per furnace per calendar day", "unit": "t", "sim": round(float(metal_per_furnace_day), 1),
         "reference": "about 68 t (8 taps x ~8.5 t); plant lists up to 75 t/day for furnace No. 28", "reference_kind": "estimate / verified (No. 28)"},
        {"key": "annual_metal", "label": "Metal, last 365 days", "unit": "kt", "sim": round(float(last.metal_t.sum() / 1000), 1),
         "reference": "250-270 kt a year at full load; 289.8 kt in 2017", "reference_kind": "estimate / verified (USGS)"},
        {"key": "annual_energy", "label": "Energy, last 365 days", "unit": "TWh", "sim": round(float(last.mwh.sum() / 1e6), 2),
         "reference": "about 1.2 TWh a year (estimate); 0.81 TWh in 11 months of 2023 (reported)", "reference_kind": "estimate / verified (bm.ge)"},
    ]

    n_ok = sum(c["status"] == "within_plant_range" for c in checks)
    n_num = sum(c["status"] != "no_plant_number" for c in checks)
    result = {
        "title": "Simulator vs plant figures",
        "simulated": True,
        "simulator_version": "v2 (frozen)",
        "data_file": "data/v2/melts.csv", "data_sha256": sha,
        "rows": int(len(m)), "furnaces": int(m.furnace_id.nunique()),
        "period": [str(m.timestamp.min()), str(m.timestamp.max())],
        "summary": f"{n_ok} of {n_num} figures with a plant number are matched by the simulator mean; "
                   "off-spec share is consistent with 'rare' but the plant gave no number",
        "agreement_is_by_construction": True,
        "honesty_line": "Simulated furnace, calibrated to real Zestafoni figures; next step is validation on their real melt data.",
        "caveat": "The simulator's constants were tuned until these figures matched, so agreement shows the calibration worked, "
                  "not that the physics is right. The plant figures come from one smelter (not the plant's records) and are approximate.",
        "checks": checks,
        "furnace_mwh_per_t": {str(k): round(float(v), 3) for k, v in per_f.items()},
        "derived_cross_checks": derived,
    }
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
