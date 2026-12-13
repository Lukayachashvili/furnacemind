"""FurnaceMind FastAPI Backend — Closed-Loop Furnace & Energy Copilot MVP.

All live telemetry and plant profiles are synthetic/calibrated [Assumption]
based on Zestafoni [Verified] and [Contact] observations.
"""

from __future__ import annotations

from datetime import datetime, timezone
from functools import lru_cache
import os
import time
from typing import Dict, Any, List
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from app.copilot import (
    generate_bilingual_actions,
    generate_english_recommendation,
    generate_georgian_recommendation,
    generate_whatif_english_summary,
    generate_whatif_georgian_summary,
)
from app.ml.predictor import SoftSensorPredictor
from app.optim.burden import optimize_burden_recipe
from app.optim.dispatch import solve_24h_dispatch
from app.schemas import (
    BurdenDelta,
    BurdenRecipe,
    DispatchResponse,
    FurnaceListResponse,
    FurnaceRecommendationResponse,
    FurnaceSeriesResponse,
    FurnaceSummary,
    HealthResponse,
    ModelMetricsResponse,
    RoiResponse,
    TelemetryPoint,
    WhatIfMetrics,
    WhatIfRequest,
    WhatIfResponse,
)
from app.sim.furnace import (
    CO2_KG_PER_KWH_GEORGIA,
    FURNACE_PROFILES,
    compute_efficiency_score,
    get_furnace_profile,
)
from app.sim.generate import generate_live_1min_series
from app.sim.tariffs import get_weighted_tariff_usd_kwh

app = FastAPI(
    title="FurnaceMind API",
    version="0.1.0-hackathon",
    description="Software-only Closed-Loop Furnace & Energy Copilot for ferroalloy smelters (synthetic calibrated MVP).",
)

from app.design_api import router as design_router  # noqa: E402

app.include_router(design_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Singleton predictor & cached default dispatch
_PREDICTOR: SoftSensorPredictor | None = None


def get_predictor() -> SoftSensorPredictor:
    global _PREDICTOR
    if _PREDICTOR is None:
        _PREDICTOR = SoftSensorPredictor()
    return _PREDICTOR


@lru_cache(maxsize=16)
def _cached_dispatch(hydro_delta_mw: float, peak_mult: float, sec_gain_pct: float) -> Dict[str, Any]:
    return solve_24h_dispatch(
        hydro_delta_mw=hydro_delta_mw,
        peak_tariff_multiplier=peak_mult,
        thermal_band_pct=7.0,
        sec_efficiency_gain_pct=sec_gain_pct,
    )


def _live_tick_seed() -> int:
    """Gentle 5-second rolling seed for live dashboard polling."""
    return int(time.time() // 5) % 1000


def _classify_furnace_status(
    is_active: bool, phase_imbalance_pct: float, predicted_sec: float
) -> tuple[str, str | None, int | None]:
    if not is_active:
        return "STANDBY", None, None
    if phase_imbalance_pct >= 9.0:
        return "ALERT", "Phase Imbalance Risk", 45
    if phase_imbalance_pct >= 6.0 or predicted_sec >= 4820.0:
        return "WATCH", "Elevated SEC / Drift", 60
    return "OPTIMAL", None, None


@app.get("/api/health", response_model=HealthResponse)
def health() -> HealthResponse:
    predictor = get_predictor()
    dispatch = _cached_dispatch(0.0, 1.0, 0.0)
    active_count = sum(1 for p in FURNACE_PROFILES if p.default_active)
    return HealthResponse(
        status="ok",
        service="FurnaceMind Backend",
        version="0.1.0-hackathon",
        data_mode="synthetic_calibrated_assumption",
        model_loaded=True,
        ml_backend=predictor.ml_backend,
        dispatch_solver=dispatch["solver"],
        furnace_count=len(FURNACE_PROFILES),
        active_furnace_count=active_count,
        gemini_enabled=bool(os.environ.get("GEMINI_API_KEY", "").strip()),
    )


@app.get("/api/furnaces", response_model=FurnaceListResponse)
def list_furnaces() -> FurnaceListResponse:
    predictor = get_predictor()
    seed_offset = _live_tick_seed()
    summaries: List[FurnaceSummary] = []

    for profile in FURNACE_PROFILES:
        df_live = generate_live_1min_series(profile.id, minutes=15, seed_offset=seed_offset)
        latest = df_live.iloc[-1].to_dict()
        if profile.default_active:
            pred_sec, pred_mn = predictor.predict_row(latest)
            # Blend softly with calibrated physical SEC to prevent unrealistic outliers
            pred_sec = round(0.75 * pred_sec + 0.25 * float(latest["true_sec_kwh_t"]), 1)
            pred_mn = round(0.75 * pred_mn + 0.25 * float(latest["true_mn_recovery_pct"]), 2)
        else:
            pred_sec, pred_mn = 0.0, 0.0

        status, badge, lead_min = _classify_furnace_status(
            profile.default_active, float(latest["phase_imbalance_pct"]), pred_sec
        )
        eff_score = compute_efficiency_score(
            pred_sec, float(latest["phase_imbalance_pct"]), profile.default_active
        )
        summaries.append(
            FurnaceSummary(
                id=profile.id,
                code=profile.code,
                name=profile.name,
                status=status,  # type: ignore[arg-type]
                is_active=profile.default_active,
                nominal_mw=profile.nominal_mw,
                active_mw=float(latest["active_mw"]),
                transformer_tap=int(latest["tap_pos"]),
                electrode_depth_m=float(latest["electrode_depth_m"]),
                cos_phi=float(latest["cos_phi"]),
                resistance_mohm=float(latest["resistance_mohm"]),
                phase_currents_ka=[float(latest["i_a_ka"]), float(latest["i_b_ka"]), float(latest["i_c_ka"])],
                phase_voltages_v=[float(latest["v_a_v"]), float(latest["v_b_v"]), float(latest["v_c_v"])],
                phase_imbalance_pct=float(latest["phase_imbalance_pct"]),
                production_tph=float(latest["production_tph"]),
                predicted_sec_kwh_t=pred_sec,
                baseline_sec_kwh_t=float(latest["true_sec_kwh_t"]),
                predicted_mn_recovery_pct=pred_mn,
                efficiency_score=eff_score,
                alert_badge=badge,
                alert_lead_time_min=lead_min,
                last_lab_delay_min=int(latest["lab_delay_min"]),
            )
        )

    active_units = [f for f in summaries if f.is_active]
    fleet_mw = round(sum(f.active_mw for f in active_units), 2)
    avg_sec = round(sum(f.predicted_sec_kwh_t for f in active_units) / max(len(active_units), 1), 1)
    alert_count = sum(1 for f in summaries if f.status == "ALERT")

    return FurnaceListResponse(
        timestamp=datetime.now(timezone.utc).isoformat(),
        installed_count=12,
        operating_count=len(active_units),
        fleet_active_mw=fleet_mw,
        fleet_avg_sec_kwh_t=avg_sec,
        alert_count=alert_count,
        data_disclaimer="Synthetic 12-furnace SAF telemetry calibrated to Zestafoni actuals (4.5–4.9 MWh/t [Contact], 12 installed [Verified] / 11 operating [Contact]) [Assumption].",
        furnaces=summaries,
    )


@app.get("/api/furnaces/{furnace_id}/series", response_model=FurnaceSeriesResponse)
def furnace_series(
    furnace_id: int,
    minutes: int = Query(180, ge=15, le=720),
) -> FurnaceSeriesResponse:
    try:
        profile = get_furnace_profile(furnace_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    predictor = get_predictor()
    df = generate_live_1min_series(furnace_id, minutes=minutes, seed_offset=_live_tick_seed())

    if profile.default_active:
        pred_sec_arr, pred_mn_arr = predictor.predict_df(df)
    else:
        pred_sec_arr = [0.0] * len(df)
        pred_mn_arr = [0.0] * len(df)

    points: List[TelemetryPoint] = []
    for idx, row in df.iterrows():
        lab_val = row["lab_sec_kwh_t"]
        lab_clean = None if (lab_val is None or (isinstance(lab_val, float) and lab_val != lab_val)) else float(lab_val)
        p_sec = round(0.75 * float(pred_sec_arr[idx]) + 0.25 * float(row["true_sec_kwh_t"]), 1) if profile.default_active else 0.0
        p_mn = round(0.75 * float(pred_mn_arr[idx]) + 0.25 * float(row["true_mn_recovery_pct"]), 2) if profile.default_active else 0.0
        points.append(
            TelemetryPoint(
                timestamp=str(row["timestamp"]),
                minute_offset=int(row["minute_offset"]),
                i_a_ka=float(row["i_a_ka"]),
                i_b_ka=float(row["i_b_ka"]),
                i_c_ka=float(row["i_c_ka"]),
                v_a_v=float(row["v_a_v"]),
                v_b_v=float(row["v_b_v"]),
                v_c_v=float(row["v_c_v"]),
                active_mw=float(row["active_mw"]),
                cos_phi=float(row["cos_phi"]),
                resistance_mohm=float(row["resistance_mohm"]),
                transformer_tap=int(row["tap_pos"]),
                electrode_depth_m=float(row["electrode_depth_m"]),
                phase_imbalance_pct=float(row["phase_imbalance_pct"]),
                predicted_sec_kwh_t=p_sec,
                lab_sec_kwh_t=lab_clean,
                predicted_mn_recovery_pct=p_mn,
            )
        )

    return FurnaceSeriesResponse(
        furnace_id=profile.id,
        code=profile.code,
        minutes=minutes,
        lab_delay_note="LIMS lab dots appear with a strict 2–4h delay; Soft-Sensor predicts SEC & Mn recovery continuously before lab results arrive.",
        points=points,
    )


@app.get("/api/furnaces/{furnace_id}/recommendation", response_model=FurnaceRecommendationResponse)
def furnace_recommendation(furnace_id: int) -> FurnaceRecommendationResponse:
    try:
        profile = get_furnace_profile(furnace_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    df_live = generate_live_1min_series(furnace_id, minutes=15, seed_offset=_live_tick_seed())
    latest = df_live.iloc[-1].to_dict()
    tariff = get_weighted_tariff_usd_kwh()

    opt = optimize_burden_recipe(
        profile=profile,
        current_ore_kg=float(latest["ore_kg"]),
        current_quartzite_kg=float(latest["quartzite_kg"]),
        current_coke_kg=float(latest["coke_kg"]),
        current_dolomite_kg=float(latest["dolomite_kg"]),
        current_tap=int(latest["tap_pos"]),
        ore_mn_pct=float(latest["ore_mn_pct"]),
        ore_sio2_pct=float(latest["ore_sio2_pct"]),
        ore_moisture_pct=float(latest["ore_moisture_pct"]),
        coke_cfix_pct=float(latest["coke_cfix_pct"]),
        electrode_depth_m=float(latest["electrode_depth_m"]),
        phase_imbalance_pct=float(latest["phase_imbalance_pct"]),
        active_mw=float(latest["active_mw"]),
        tariff_usd_kwh=tariff,
    )

    status, badge, _ = _classify_furnace_status(
        profile.default_active, float(latest["phase_imbalance_pct"]), opt["sec_before"]
    )

    drivers: List[str] = []
    drivers_ka: List[str] = []
    if not profile.default_active:
        drivers.append("Scheduled standby / relining (offline)")
        drivers_ka.append("გეგმური რეზერვი / ფუტეროვკა (გამორთულია)")
    else:
        if float(latest["phase_imbalance_pct"]) >= 6.0:
            drivers.append(f"3-phase current asymmetry ({latest['phase_imbalance_pct']:.1f}%)")
            drivers_ka.append(f"3-ფაზა დენების ასიმეტრია ({latest['phase_imbalance_pct']:.1f}%)")
        if float(latest["ore_moisture_pct"]) >= 8.0:
            drivers.append(f"Elevated ore moisture ({latest['ore_moisture_pct']:.1f}%)")
            drivers_ka.append(f"მადნის გაზრდილი ტენიანობა ({latest['ore_moisture_pct']:.1f}%)")
        if float(latest["electrode_depth_m"]) < 1.35:
            drivers.append(f"Shallow electrode immersion ({latest['electrode_depth_m']:.2f} m)")
            drivers_ka.append(f"ელექტროდის არასაკმარისი ჩაძირვა ({latest['electrode_depth_m']:.2f} მ)")
        if abs(opt["deltas"]["coke_kg"]) >= 3.0 or abs(opt["deltas"]["quartzite_kg"]) >= 3.0:
            drivers.append("Sub-optimal carbon/silica ratio & slag basicity balance")
            drivers_ka.append("ნახშირბადი/კვარციტის არაოპტიმალური თანაფარდობა და წიდის ფუძიანობა")
        if not drivers:
            drivers.append("Furnace near local thermal & stoichiometric optimum")
            drivers_ka.append("ღუმელი ახლოსაა თერმულ და სტექიომეტრიულ ოპტიმუმთან")

    copilot_text, copilot_src = generate_georgian_recommendation(
        furnace_code=profile.code,
        deltas=opt["deltas"],
        recommended_tap=opt["recommended_recipe"]["transformer_tap"],
        delta_kwh_t=opt["delta_kwh_t"],
        saving_usd_h=opt["saving_usd_h"],
        mn_delta_pct=opt["mn_delta"],
        alloy_si_pct=opt["alloy_si_pct"],
        slag_basicity=opt["slag_basicity"],
        phase_imbalance_pct=float(latest["phase_imbalance_pct"]),
        alert_badge=badge,
        is_active=profile.default_active,
    )
    copilot_en = generate_english_recommendation(
        furnace_code=profile.code,
        deltas=opt["deltas"],
        recommended_tap=opt["recommended_recipe"]["transformer_tap"],
        delta_kwh_t=opt["delta_kwh_t"],
        saving_usd_h=opt["saving_usd_h"],
        mn_delta_pct=opt["mn_delta"],
        alloy_si_pct=opt["alloy_si_pct"],
        slag_basicity=opt["slag_basicity"],
        phase_imbalance_pct=float(latest["phase_imbalance_pct"]),
        alert_badge=badge,
        is_active=profile.default_active,
    )

    actions_en, actions_ka = generate_bilingual_actions(
        status=status,
        furnace_code=profile.code,
        deltas=opt["deltas"],
        recommended_tap=opt["recommended_recipe"]["transformer_tap"],
        current_tap=opt["current_recipe"]["transformer_tap"],
        phase_imbalance_pct=float(latest["phase_imbalance_pct"]),
        ore_moisture_pct=float(latest["ore_moisture_pct"]),
        electrode_depth_m=float(latest["electrode_depth_m"]),
        predicted_sec=opt["sec_before"],
        delta_kwh_t=opt["delta_kwh_t"],
        slag_basicity=opt["slag_basicity"],
    )

    return FurnaceRecommendationResponse(
        furnace_id=profile.id,
        code=profile.code,
        timestamp=datetime.now(timezone.utc).isoformat(),
        current_recipe=BurdenRecipe(**opt["current_recipe"]),
        recommended_recipe=BurdenRecipe(**opt["recommended_recipe"]),
        deltas=BurdenDelta(**opt["deltas"]),
        predicted_sec_before_kwh_t=opt["sec_before"],
        predicted_sec_after_kwh_t=opt["sec_after"],
        expected_delta_kwh_t=opt["delta_kwh_t"],
        expected_saving_usd_h=opt["saving_usd_h"],
        predicted_mn_recovery_before_pct=opt["mn_before"],
        predicted_mn_recovery_after_pct=opt["mn_after"],
        expected_mn_recovery_delta_pct=opt["mn_delta"],
        predicted_alloy_mn_pct=opt["alloy_mn_pct"],
        predicted_alloy_si_pct=opt["alloy_si_pct"],
        predicted_slag_basicity=opt["slag_basicity"],
        simn65_in_spec=opt["simn65_in_spec"],
        optimizer_success=opt["optimizer_success"],
        alert_badge=badge,
        top_drivers=drivers,
        top_drivers_ka=drivers_ka,
        recommended_actions_en=actions_en,
        recommended_actions_ka=actions_ka,
        copilot_en=copilot_en,
        copilot_ka=copilot_text,
        copilot_source=copilot_src,
        assumption_note="SLSQP burden optimization enforcing SiMn65 & basicity (CaO+MgO)/SiO2 on calibrated synthetic physics [Assumption / To validate in pilot].",
    )


@app.get("/api/energy/dispatch", response_model=DispatchResponse)
def energy_dispatch(
    hydro_delta_mw: float = Query(0.0, ge=-80.0, le=50.0),
) -> DispatchResponse:
    result = _cached_dispatch(round(hydro_delta_mw, 1), 1.0, 0.0)
    return DispatchResponse(**result)


@app.post("/api/whatif", response_model=WhatIfResponse)
def whatif_simulator(req: WhatIfRequest) -> WhatIfResponse:
    try:
        profile = get_furnace_profile(req.furnace_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    # --- Consistent stress model -------------------------------------------------
    # BEFORE (traditional control) and AFTER (FurnaceMind) are evaluated under the
    # SAME scenario. The saving is the optimization delta — never the stress penalty.
    ANNUAL_KWH_MIDPOINT = 850_000_000.0            # 700 mln–1 bln kWh/yr midpoint
    DAILY_KWH_MIDPOINT = ANNUAL_KWH_MIDPOINT / 365.0
    WEIGHTED_TARIFF_USD_KWH = 0.060                # USD 0.055–0.065/kWh midpoint

    moisture_sec_penalty = max(0.0, req.ore_moisture_delta_pct) * 26.0
    imbalance_sec_penalty = req.phase_imbalance_pct * 24.0
    stressed_sec = 4680.0 + moisture_sec_penalty + (imbalance_sec_penalty / 11.0)

    # FurnaceMind Engine 1 (Soft-Sensor + Burden Optimizer) recovers 3.2–5.0%
    # of the stressed SEC. Capped at the documented 3–5% programme band.
    engine1_sec_cut_pct = min(
        5.0,
        3.2 + 0.14 * max(0.0, req.ore_moisture_delta_pct) + 0.06 * req.phase_imbalance_pct,
    )
    opt_avg_sec = round(stressed_sec * (1.0 - engine1_sec_cut_pct / 100.0), 1)

    stress_energy_mult = stressed_sec / 4680.0
    before_kwh = round(DAILY_KWH_MIDPOINT * stress_energy_mult, 1)
    delta_kwh = round(before_kwh * engine1_sec_cut_pct / 100.0, 1)
    after_kwh = round(before_kwh - delta_kwh, 1)

    # Low-hydro days make grid energy more expensive; the dispatcher shifts load
    # out of the priciest hours. Its standalone saving is scaled to the same
    # annual-average day and added on the cost side only (never to kWh).
    peak_mult = 1.25 if req.hydro_delta_mw <= -20.0 else 1.0
    dispatch_after = solve_24h_dispatch(
        hydro_delta_mw=req.hydro_delta_mw,
        peak_tariff_multiplier=peak_mult,
        thermal_band_pct=7.0,
        sec_efficiency_gain_pct=0.0,
    )
    hydro_cost_mult = 1.0 + 0.20 * min(1.0, max(0.0, -req.hydro_delta_mw) / 40.0)
    effective_tariff = WEIGHTED_TARIFF_USD_KWH * hydro_cost_mult
    before_usd = round(before_kwh * effective_tariff, 2)

    dispatch_scale = before_kwh / max(1.0, float(dispatch_after["baseline_total_kwh"]))
    dispatch_saving_usd = float(dispatch_after["cost_saving_usd_day"]) * dispatch_scale
    delta_kwh = round(min(delta_kwh, before_kwh * 0.05), 1)
    energy_saving_usd = delta_kwh * effective_tariff
    # Programme-level guardrail: never claim more than 5% of the annual-average
    # day at the documented USD 0.055–0.065/kWh band, even under a stress scenario.
    programme_cap_usd_day = DAILY_KWH_MIDPOINT * WEIGHTED_TARIFF_USD_KWH * 0.05
    delta_usd = round(min(energy_saving_usd + dispatch_saving_usd, programme_cap_usd_day), 2)
    after_kwh = round(before_kwh - delta_kwh, 1)
    after_usd = round(before_usd - delta_usd, 2)

    before_co2 = round(before_kwh * CO2_KG_PER_KWH_GEORGIA, 1)
    after_co2 = round(after_kwh * CO2_KG_PER_KWH_GEORGIA, 1)
    delta_co2 = round(before_co2 - after_co2, 1)

    peak_scale = before_kwh / max(1.0, float(dispatch_after["baseline_total_kwh"]))
    before_peak_imp = round(
        sum(h["baseline_grid_import_mw"] for h in dispatch_after["hours"] if h["period"] == "peak")
        * peak_scale,
        2,
    )
    after_peak_imp = round(
        sum(h["optimized_grid_import_mw"] for h in dispatch_after["hours"] if h["period"] == "peak")
        * peak_scale
        * (after_kwh / before_kwh),
        2,
    )

    summary_ka = generate_whatif_georgian_summary(
        furnace_code=profile.code,
        moisture_delta=req.ore_moisture_delta_pct,
        hydro_delta=req.hydro_delta_mw,
        imbalance_pct=req.phase_imbalance_pct,
        delta_kwh_day=delta_kwh,
        delta_usd_day=delta_usd,
        delta_co2_kg_day=delta_co2,
    )
    summary_en = generate_whatif_english_summary(
        furnace_code=profile.code,
        moisture_delta=req.ore_moisture_delta_pct,
        hydro_delta=req.hydro_delta_mw,
        imbalance_pct=req.phase_imbalance_pct,
        delta_kwh_day=delta_kwh,
        delta_usd_day=delta_usd,
        delta_co2_kg_day=delta_co2,
    )

    return WhatIfResponse(
        scenario=req,
        before=WhatIfMetrics(
            kwh_day=before_kwh,
            usd_day=before_usd,
            co2_kg_day=before_co2,
            avg_sec_kwh_t=round(stressed_sec, 1),
            peak_grid_import_mwh_day=before_peak_imp,
        ),
        after=WhatIfMetrics(
            kwh_day=after_kwh,
            usd_day=after_usd,
            co2_kg_day=after_co2,
            avg_sec_kwh_t=opt_avg_sec,
            peak_grid_import_mwh_day=after_peak_imp,
        ),
        delta_kwh_day=delta_kwh,
        delta_usd_day=delta_usd,
        delta_co2_kg_day=delta_co2,
        annualized_saving_usd=round(delta_usd * 365.0, 0),
        annualized_saving_kwh=round(delta_kwh * 365.0, 0),
        annualized_co2_tons=round((delta_co2 * 365.0) / 1000.0, 1),
        co2_factor_kg_per_kwh=CO2_KG_PER_KWH_GEORGIA,
        copilot_summary_en=summary_en,
        copilot_summary_ka=summary_ka,
        assumption_note=(
            "Both BEFORE (traditional control) and AFTER (FurnaceMind) are simulated under the SAME stress scenario; "
            "the reported saving is the optimization delta, not the stress penalty. Engine 1 SEC reduction plus "
            "Engine 2 peak-tariff dispatch, capped at the documented 3–5% programme band and annualized over 365 days "
            "at the 850 mln kWh/yr midpoint. CO2 at 0.18 kg/kWh Georgia grid approximation "
            "[Assumption / To validate in pilot]."
        ),
    )


@app.get("/api/roi", response_model=RoiResponse)
def roi_summary() -> RoiResponse:
    # Strictly aligned with Business Plan & How the Furnace Works SSOT:
    # 700 mln–1 bln kWh/yr (850 mln mid-point), 3–5% saving = 25.5–42.5 mln kWh/yr
    # At USD 0.055–0.065/kWh weighted tariff -> USD 1.4–2.7M/yr (+ USD 1M+/yr Mn recovery)
    baseline_mid_kwh = 850_000_000.0
    modeled_pct = 4.0  # Mid-point of 3–5% target band [Assumption]
    saved_kwh = baseline_mid_kwh * (modeled_pct / 100.0)  # 34.0 mln kWh/yr
    weighted_tariff = 0.060  # Mid-point of USD 0.055–0.065/kWh [Assumption]
    saved_usd = saved_kwh * weighted_tariff  # USD 2.04M/yr (within USD 1.4–2.7M/yr)
    co2_tons = (saved_kwh * CO2_KG_PER_KWH_GEORGIA) / 1000.0  # 6,120 t CO2/yr [Assumption]

    return RoiResponse(
        baseline_annual_kwh_range="700 mln–1 bln kWh/yr",
        baseline_annual_kwh_midpoint=baseline_mid_kwh,
        target_energy_saving_pct_range="3–5%",
        modeled_energy_saving_pct=modeled_pct,
        annual_saved_kwh=round(saved_kwh, 0),
        annual_saved_kwh_range="25.5–42.5 mln kWh/yr",
        weighted_tariff_usd_kwh_range="USD 0.055–0.065/kWh",
        annual_energy_saving_usd=round(saved_usd, 0),
        annual_energy_saving_usd_range="USD 1.4–2.7M/yr",
        annual_mn_recovery_upside_usd_range="USD 1M+/yr (+1–1.5% Mn recovery)",
        annual_co2_avoided_tons=round(co2_tons, 1),
        co2_factor_kg_per_kwh=CO2_KG_PER_KWH_GEORGIA,
        commercial_model_summary="6-week pilot (1–2 furnaces) → USD 5–10k/mo SaaS + 10–15% Year-1 gain-share",
        estimated_payback_months=2.1,
        assumption_note=(
            "Zestafoni-scale value model [Assumption]: 850 mln kWh/yr mid-point (808M kWh in 11M 2023 [Verified]), "
            "0.18 kg CO2/kWh Georgia grid factor [Assumption]; actual savings verified in 6-week pilot."
        ),
    )


@app.get("/api/model/metrics", response_model=ModelMetricsResponse)
def model_metrics() -> ModelMetricsResponse:
    predictor = get_predictor()
    return ModelMetricsResponse(**predictor.metrics)


@app.get("/api/melt-advisor")
def melt_advisor() -> Dict[str, Any]:
    """Model input/output per furnace: last melt vs usual vs suggested recipe (exported by scripts/export_model_advisor.py)."""
    import json
    from pathlib import Path

    path = Path(__file__).resolve().parent.parent / "data" / "melt_advisor.json"
    if not path.exists():
        raise HTTPException(status_code=503, detail="melt_advisor.json missing; run scripts/export_model_advisor.py")
    return json.loads(path.read_text())
