"""Typed Pydantic schemas for all FurnaceMind API endpoints."""

from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str
    version: str
    data_mode: str = "synthetic_calibrated_assumption"
    model_loaded: bool
    ml_backend: str
    dispatch_solver: str
    furnace_count: int
    active_furnace_count: int
    gemini_enabled: bool


class FurnaceSummary(BaseModel):
    id: int = Field(..., ge=1, le=12)
    code: str
    name: str
    status: Literal["OPTIMAL", "WATCH", "ALERT", "STANDBY"]
    is_active: bool
    nominal_mw: float
    active_mw: float
    transformer_tap: int
    electrode_depth_m: float
    cos_phi: float
    resistance_mohm: float
    phase_currents_ka: List[float]
    phase_voltages_v: List[float]
    phase_imbalance_pct: float
    production_tph: float
    predicted_sec_kwh_t: float
    baseline_sec_kwh_t: float
    predicted_mn_recovery_pct: float
    efficiency_score: int = Field(..., ge=0, le=100)
    alert_badge: Optional[str] = None
    alert_lead_time_min: Optional[int] = None
    last_lab_delay_min: int
    data_note: str = "Synthetic/calibrated [Assumption] based on Zestafoni [Contact] & [Verified] figures"


class FurnaceListResponse(BaseModel):
    timestamp: str
    installed_count: int = 12
    operating_count: int
    fleet_active_mw: float
    fleet_avg_sec_kwh_t: float
    alert_count: int
    data_disclaimer: str
    furnaces: List[FurnaceSummary]


class TelemetryPoint(BaseModel):
    timestamp: str
    minute_offset: int
    i_a_ka: float
    i_b_ka: float
    i_c_ka: float
    v_a_v: float
    v_b_v: float
    v_c_v: float
    active_mw: float
    cos_phi: float
    resistance_mohm: float
    transformer_tap: int
    electrode_depth_m: float
    phase_imbalance_pct: float
    predicted_sec_kwh_t: float
    lab_sec_kwh_t: Optional[float] = None
    predicted_mn_recovery_pct: float


class FurnaceSeriesResponse(BaseModel):
    furnace_id: int
    code: str
    minutes: int
    lab_delay_note: str
    points: List[TelemetryPoint]


class BurdenRecipe(BaseModel):
    ore_kg: float
    quartzite_kg: float
    coke_kg: float
    dolomite_kg: float
    transformer_tap: int


class BurdenDelta(BaseModel):
    ore_kg: float
    quartzite_kg: float
    coke_kg: float
    dolomite_kg: float
    transformer_tap_delta: int


class FurnaceRecommendationResponse(BaseModel):
    furnace_id: int
    code: str
    timestamp: str
    advisory_mode: Literal["human_in_the_loop_read_only"] = "human_in_the_loop_read_only"
    current_recipe: BurdenRecipe
    recommended_recipe: BurdenRecipe
    deltas: BurdenDelta
    predicted_sec_before_kwh_t: float
    predicted_sec_after_kwh_t: float
    expected_delta_kwh_t: float
    expected_saving_usd_h: float
    predicted_mn_recovery_before_pct: float
    predicted_mn_recovery_after_pct: float
    expected_mn_recovery_delta_pct: float
    predicted_alloy_mn_pct: float
    predicted_alloy_si_pct: float
    predicted_slag_basicity: float
    simn65_in_spec: bool
    optimizer_success: bool
    alert_badge: Optional[str] = None
    top_drivers: List[str]
    top_drivers_ka: List[str]
    recommended_actions_en: List[str]
    recommended_actions_ka: List[str]
    copilot_en: str
    copilot_ka: str
    copilot_source: Literal["deterministic_offline", "gemini_api"]
    assumption_note: str


class DispatchHourSlot(BaseModel):
    hour: int = Field(..., ge=0, le=23)
    label: str
    period: Literal["night", "day", "peak"]
    tariff_usd_kwh: float
    vartsikhe_hpp_mw: float
    baseline_total_mw: float
    optimized_total_mw: float
    baseline_grid_import_mw: float
    optimized_grid_import_mw: float
    baseline_cost_usd: float
    optimized_cost_usd: float
    paused_furnaces: List[str]


class DispatchResponse(BaseModel):
    solver: str
    thermal_band_pct: float
    horizon_hours: int = 24
    baseline_total_kwh: float
    optimized_total_kwh: float
    baseline_cost_usd: float
    optimized_cost_usd: float
    cost_saving_usd_day: float
    cost_saving_pct: float
    peak_import_reduction_mwh: float
    annualized_dispatch_saving_usd: float
    planned_pauses_shifted_to_peak: int
    assumption_note: str
    hours: List[DispatchHourSlot]


class WhatIfRequest(BaseModel):
    ore_moisture_delta_pct: float = Field(0.0, ge=-5.0, le=10.0)
    hydro_delta_mw: float = Field(0.0, ge=-80.0, le=50.0)
    furnace_id: int = Field(4, ge=1, le=12)
    phase_imbalance_pct: float = Field(10.0, ge=0.0, le=25.0)


class WhatIfMetrics(BaseModel):
    kwh_day: float
    usd_day: float
    co2_kg_day: float
    avg_sec_kwh_t: float
    peak_grid_import_mwh_day: float


class WhatIfResponse(BaseModel):
    scenario: WhatIfRequest
    before: WhatIfMetrics
    after: WhatIfMetrics
    delta_kwh_day: float
    delta_usd_day: float
    delta_co2_kg_day: float
    annualized_saving_usd: float
    annualized_saving_kwh: float
    annualized_co2_tons: float
    co2_factor_kg_per_kwh: float = 0.18
    co2_factor_note: str = "0.18 kg CO2/kWh Georgia grid approximation [Assumption]"
    copilot_summary_en: str
    copilot_summary_ka: str
    assumption_note: str


class RoiResponse(BaseModel):
    baseline_annual_kwh_range: str
    baseline_annual_kwh_midpoint: float
    target_energy_saving_pct_range: str
    modeled_energy_saving_pct: float
    annual_saved_kwh: float
    annual_saved_kwh_range: str
    weighted_tariff_usd_kwh_range: str
    annual_energy_saving_usd: float
    annual_energy_saving_usd_range: str
    annual_mn_recovery_upside_usd_range: str
    annual_co2_avoided_tons: float
    co2_factor_kg_per_kwh: float = 0.18
    commercial_model_summary: str
    estimated_payback_months: float
    assumption_note: str


class TargetMetric(BaseModel):
    target: str
    unit: str
    mae: float
    rmse: float
    r2: float
    train_rows: int
    test_rows: int


class ModelMetricsResponse(BaseModel):
    trained_at: str
    ml_backend: str
    dataset_days: int
    step_minutes: int
    lab_delay_hours_range: str
    leakage_prevention: str
    sec_model: TargetMetric
    mn_recovery_model: TargetMetric
    top_sec_features: Dict[str, float]
    data_note: str
