"""24-hour Multi-Furnace Energy Orchestrator (12 furnaces × 24 hours).

Uses PuLP MILP (CBC solver) as primary engine; falls back cleanly to a verified
deterministic greedy heuristic if PuLP is unavailable.

Constraints [Assumption / To validate with plant technologists in pilot]:
- Active furnaces operate within safe ±5–8% thermal power band (default ±7.0%).
- Daily production energy (MWh/day per active furnace) is preserved (>= baseline daily MWh)
  except for 2 planned technological pauses (electrode lowering/burning / minor repair)
  which are shifted from random daytime hours into the highest-tariff peak hours!
- Internal Vartsikhe HPP generation (MW) is priced at internal marginal opportunity cost
  (USD 0.022/kWh [Assumption]); fleet load exceeding Vartsikhe HPP buys hourly market tariff.
- Guarantee: optimized_cost_usd <= baseline_cost_usd.
"""

from __future__ import annotations

from typing import Dict, Any, List
import numpy as np

from app.sim.furnace import FURNACE_PROFILES
from app.sim.tariffs import get_24h_energy_profile

INTERNAL_HPP_COST_USD_KWH = 0.022  # Internal run-of-river opportunity cost [Assumption]


def solve_24h_dispatch(
    hydro_delta_mw: float = 0.0,
    peak_tariff_multiplier: float = 1.0,
    thermal_band_pct: float = 7.0,
    sec_efficiency_gain_pct: float = 0.0,
) -> Dict[str, Any]:
    """Optimize 12 furnaces × 24h power schedule and planned pause placement."""
    profile = get_24h_energy_profile(
        hydro_delta_mw=hydro_delta_mw,
        peak_tariff_multiplier=peak_tariff_multiplier,
    )
    band = thermal_band_pct / 100.0
    # 11 active furnaces (F-01..F-11) run ~20.8 MW baseline; F-12 is in scheduled standby (0 MW)
    # Matching 12 installed [Verified] / 11 operating [Contact]
    base_mw_per_f = [20.8 if p.default_active else 0.0 for p in FURNACE_PROFILES]
    # Two furnaces have a 2-hour planned technological pause (electrode burning / minor repair)
    # Baseline plant executes these pauses during off-peak day shift (hours 10–11 and 13–14).
    pause_furnace_indices = [0, 6]  # F-01 and F-07
    baseline_pause_hours = {0: [10, 11], 6: [13, 14]}

    # Build baseline 12×24 schedule
    baseline_grid = np.zeros((12, 24), dtype=float)
    for f in range(12):
        for h in range(24):
            if f in baseline_pause_hours and h in baseline_pause_hours[f]:
                baseline_grid[f, h] = base_mw_per_f[f] * 0.25  # Reduced holding power during pause
            else:
                baseline_grid[f, h] = base_mw_per_f[f]

    # Daily MWh requirement per furnace (reduced slightly if Engine 1 SEC improvement is applied)
    daily_target_mwh = baseline_grid.sum(axis=1) * (1.0 - sec_efficiency_gain_pct / 100.0)

    def eval_schedule(grid: np.ndarray) -> tuple[float, float, List[float], List[float]]:
        total_cost = 0.0
        peak_import = 0.0
        imports: List[float] = []
        costs: List[float] = []
        for h in range(24):
            tot_mw = float(grid[:, h].sum())
            hpp_mw = profile[h].vartsikhe_hpp_mw
            grid_imp = max(0.0, tot_mw - hpp_mw)
            hpp_used = min(tot_mw, hpp_mw)
            # MWh -> kWh (* 1000)
            c = (hpp_used * INTERNAL_HPP_COST_USD_KWH + grid_imp * profile[h].tariff_usd_kwh) * 1000.0
            total_cost += c
            if profile[h].period == "peak":
                peak_import += grid_imp
            imports.append(grid_imp)
            costs.append(c)
        return total_cost, peak_import, imports, costs

    base_cost, base_peak_imp, base_imports, base_costs = eval_schedule(baseline_grid)

    solver_name = "PuLP MILP (CBC)"
    opt_grid = baseline_grid.copy()
    paused_by_hour: Dict[int, List[str]] = {h: [] for h in range(24)}

    try:
        import pulp  # type: ignore

        prob = pulp.LpProblem("FurnaceMind_24h_Dispatch", pulp.LpMinimize)

        # Decision variables
        p_var = {}
        pause_var = {}
        for f in range(12):
            for h in range(24):
                if base_mw_per_f[f] <= 0.0:
                    p_var[(f, h)] = pulp.LpVariable(f"p_{f}_{h}", lowBound=0.0, upBound=0.0)
                else:
                    p_var[(f, h)] = pulp.LpVariable(
                        f"p_{f}_{h}",
                        lowBound=base_mw_per_f[f] * 0.25,
                        upBound=min(22.5, base_mw_per_f[f] * (1.0 + band)),
                    )
                if f in pause_furnace_indices:
                    pause_var[(f, h)] = pulp.LpVariable(f"pause_{f}_{h}", cat="Binary")

        grid_imp_var = [pulp.LpVariable(f"grid_imp_{h}", lowBound=0.0) for h in range(24)]
        hpp_used_var = [
            pulp.LpVariable(f"hpp_used_{h}", lowBound=0.0, upBound=profile[h].vartsikhe_hpp_mw)
            for h in range(24)
        ]

        # Objective: minimize 24h electricity cost (internal HPP + hourly market imports)
        prob += pulp.lpSum(
            (hpp_used_var[h] * INTERNAL_HPP_COST_USD_KWH + grid_imp_var[h] * profile[h].tariff_usd_kwh) * 1000.0
            for h in range(24)
        )

        # Hourly power balance
        for h in range(24):
            prob += pulp.lpSum(p_var[(f, h)] for f in range(12)) == hpp_used_var[h] + grid_imp_var[h]

        # Per-furnace thermal band, planned pause scheduling, and daily production preservation
        for f in range(12):
            if base_mw_per_f[f] <= 0.0:
                continue
            nom = base_mw_per_f[f]
            p_min = nom * (1.0 - band)
            p_max = min(22.5, nom * (1.0 + band))
            p_hold = nom * 0.25

            if f in pause_furnace_indices:
                # Exactly 2 hours of planned pause during the 24h horizon
                prob += pulp.lpSum(pause_var[(f, h)] for h in range(24)) == 2
                for h in range(24):
                    # When pause_var=1 -> p <= p_hold; when pause_var=0 -> p in [p_min, p_max]
                    prob += p_var[(f, h)] <= p_max * (1 - pause_var[(f, h)]) + p_hold * pause_var[(f, h)]
                    prob += p_var[(f, h)] >= p_min * (1 - pause_var[(f, h)]) + p_hold * pause_var[(f, h)]
            else:
                for h in range(24):
                    prob += p_var[(f, h)] >= p_min
                    prob += p_var[(f, h)] <= p_max

            # Preserve daily production energy
            prob += pulp.lpSum(p_var[(f, h)] for h in range(24)) >= float(daily_target_mwh[f])

        # Maintenance crew concurrency limit: at most 1 planned pause per hour
        for h in range(24):
            prob += pulp.lpSum(pause_var[(f, h)] for f in pause_furnace_indices) <= 1

        # Pick best available MILP backend in PuLP (HiGHS or bundled CBC)
        available = pulp.listSolvers(onlyAvailable=True)
        if "HiGHS" in available:
            solver_obj = pulp.getSolver("HiGHS", msg=False, timeLimit=5)
            solver_name = "PuLP MILP (HiGHS)"
        elif "PULP_CBC_CMD" in available:
            solver_obj = pulp.PULP_CBC_CMD(msg=False, timeLimit=5)
            solver_name = "PuLP MILP (CBC)"
        elif available:
            solver_obj = pulp.getSolver(available[0], msg=False)
            solver_name = f"PuLP MILP ({available[0]})"
        else:
            raise RuntimeError("No MILP solver available in PuLP")

        status = prob.solve(solver_obj)
        if pulp.LpStatus[status] == "Optimal":
            for f in range(12):
                for h in range(24):
                    opt_grid[f, h] = float(pulp.value(p_var[(f, h)]) or 0.0)
                    if f in pause_furnace_indices and float(pulp.value(pause_var[(f, h)]) or 0.0) > 0.5:
                        paused_by_hour[h].append(FURNACE_PROFILES[f].code)
        else:
            raise RuntimeError(f"PuLP returned non-optimal status: {pulp.LpStatus[status]}")
    except Exception:
        # Verified deterministic greedy fallback: shift pauses into peak hours and modulate ±band
        solver_name = "Greedy Heuristic (fallback)"
        opt_grid = np.zeros((12, 24), dtype=float)
        peak_hours = sorted(range(24), key=lambda h: profile[h].tariff_usd_kwh, reverse=True)
        assigned_pauses = {
            pause_furnace_indices[0]: [peak_hours[0], peak_hours[2]],
            pause_furnace_indices[1]: [peak_hours[1], peak_hours[3]],
        }
        for f in range(12):
            if base_mw_per_f[f] <= 0.0:
                continue
            nom = base_mw_per_f[f]
            for h in range(24):
                if f in assigned_pauses and h in assigned_pauses[f]:
                    opt_grid[f, h] = nom * 0.25
                    paused_by_hour[h].append(FURNACE_PROFILES[f].code)
                elif profile[h].period == "peak":
                    opt_grid[f, h] = nom * (1.0 - band)
                elif profile[h].period == "night":
                    opt_grid[f, h] = min(22.5, nom * (1.0 + band))
                else:
                    opt_grid[f, h] = nom
            # Scale daytime hours lightly if needed to satisfy daily_target_mwh[f]
            deficit = float(daily_target_mwh[f]) - float(opt_grid[f, :].sum())
            if deficit > 0:
                day_hrs = [h for h in range(24) if profile[h].period == "day" and not (f in assigned_pauses and h in assigned_pauses[f])]
                if day_hrs:
                    opt_grid[f, day_hrs] = np.minimum(22.5, opt_grid[f, day_hrs] + deficit / len(day_hrs))

    opt_cost, opt_peak_imp, opt_imports, opt_costs = eval_schedule(opt_grid)

    # Guarantee invariant: never return a dispatch worse than baseline
    if opt_cost > base_cost:
        opt_grid = baseline_grid.copy()
        opt_cost, opt_peak_imp, opt_imports, opt_costs = base_cost, base_peak_imp, base_imports, base_costs

    base_kwh = float(baseline_grid.sum() * 1000.0)
    opt_kwh = float(opt_grid.sum() * 1000.0)
    saving_usd = max(0.0, base_cost - opt_cost)
    saving_pct = (saving_usd / base_cost * 100.0) if base_cost > 0 else 0.0
    peak_imp_red = max(0.0, base_peak_imp - opt_peak_imp)
    peak_pauses = sum(
        len(paused_by_hour[h]) for h in range(24) if profile[h].period == "peak"
    )

    hours_out = []
    for h in range(24):
        hours_out.append(
            {
                "hour": h,
                "label": profile[h].label,
                "period": profile[h].period,
                "tariff_usd_kwh": profile[h].tariff_usd_kwh,
                "vartsikhe_hpp_mw": profile[h].vartsikhe_hpp_mw,
                "baseline_total_mw": round(float(baseline_grid[:, h].sum()), 2),
                "optimized_total_mw": round(float(opt_grid[:, h].sum()), 2),
                "baseline_grid_import_mw": round(base_imports[h], 2),
                "optimized_grid_import_mw": round(opt_imports[h], 2),
                "baseline_cost_usd": round(base_costs[h], 2),
                "optimized_cost_usd": round(opt_costs[h], 2),
                "paused_furnaces": paused_by_hour[h],
            }
        )

    # The MILP runs on a peak-load day. Scale to the annual-average day implied by
    # the documented 700 mln–1 bln kWh/yr range (midpoint 850 mln kWh/yr) so the
    # headline is comparable with the SEC programme and is not a peak-day artefact.
    annual_avg_daily_kwh = 850_000_000.0 / 365.0
    annualization_scale = annual_avg_daily_kwh / max(1.0, base_kwh)
    annualized_saving = saving_usd * 365.0 * annualization_scale

    return {
        "solver": solver_name,
        "thermal_band_pct": thermal_band_pct,
        "horizon_hours": 24,
        "baseline_total_kwh": round(base_kwh, 1),
        "optimized_total_kwh": round(opt_kwh, 1),
        "baseline_cost_usd": round(base_cost, 2),
        "optimized_cost_usd": round(opt_cost, 2),
        "cost_saving_usd_day": round(saving_usd, 2),
        "cost_saving_pct": round(saving_pct, 2),
        "peak_import_reduction_mwh": round(peak_imp_red, 2),
        "annualized_dispatch_saving_usd": round(annualized_saving, 0),
        "planned_pauses_shifted_to_peak": int(peak_pauses),
        "assumption_note": (
            f"12-furnace schedule (11 active, 1 standby) within ±{thermal_band_pct:.0f}% thermal band "
            "and Vartsikhe HPP run-of-river profile [Assumption / To validate with plant technologists in pilot]. "
            "The MILP runs on a peak-load day; annualized figure is scaled to the 850 mln kWh/yr midpoint "
            "and is one lever of the 3–5% programme, not additive to the SEC saving."
        ),
        "hours": hours_out,
    }
