export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  data_mode: string;
  model_loaded: boolean;
  ml_backend: string;
  dispatch_solver: string;
  furnace_count: number;
  active_furnace_count: number;
  gemini_enabled: boolean;
}

export interface FurnaceSummary {
  id: number;
  code: string;
  name: string;
  status: "OPTIMAL" | "WATCH" | "ALERT" | "STANDBY";
  is_active: boolean;
  nominal_mw: number;
  active_mw: number;
  transformer_tap: number;
  electrode_depth_m: number;
  cos_phi: number;
  resistance_mohm: number;
  phase_currents_ka: number[];
  phase_voltages_v: number[];
  phase_imbalance_pct: number;
  production_tph: number;
  predicted_sec_kwh_t: number;
  baseline_sec_kwh_t: number;
  predicted_mn_recovery_pct: number;
  efficiency_score: number;
  alert_badge: string | null;
  alert_lead_time_min: number | null;
  last_lab_delay_min: number;
  data_note: string;
}

export interface FurnaceListResponse {
  timestamp: string;
  installed_count: number;
  operating_count: number;
  fleet_active_mw: number;
  fleet_avg_sec_kwh_t: number;
  alert_count: number;
  data_disclaimer: string;
  furnaces: FurnaceSummary[];
}

export interface TelemetryPoint {
  timestamp: string;
  minute_offset: number;
  i_a_ka: number;
  i_b_ka: number;
  i_c_ka: number;
  v_a_v: number;
  v_b_v: number;
  v_c_v: number;
  active_mw: number;
  cos_phi: number;
  resistance_mohm: number;
  transformer_tap: number;
  electrode_depth_m: number;
  phase_imbalance_pct: number;
  predicted_sec_kwh_t: number;
  lab_sec_kwh_t: number | null;
  predicted_mn_recovery_pct: number;
}

export interface FurnaceSeriesResponse {
  furnace_id: number;
  code: string;
  minutes: number;
  lab_delay_note: string;
  points: TelemetryPoint[];
}

export interface BurdenRecipe {
  ore_kg: number;
  quartzite_kg: number;
  coke_kg: number;
  dolomite_kg: number;
  transformer_tap: number;
}

export interface BurdenDelta {
  ore_kg: number;
  quartzite_kg: number;
  coke_kg: number;
  dolomite_kg: number;
  transformer_tap_delta: number;
}

export interface FurnaceRecommendationResponse {
  furnace_id: number;
  code: string;
  timestamp: string;
  advisory_mode: string;
  current_recipe: BurdenRecipe;
  recommended_recipe: BurdenRecipe;
  deltas: BurdenDelta;
  predicted_sec_before_kwh_t: number;
  predicted_sec_after_kwh_t: number;
  expected_delta_kwh_t: number;
  expected_saving_usd_h: number;
  predicted_mn_recovery_before_pct: number;
  predicted_mn_recovery_after_pct: number;
  expected_mn_recovery_delta_pct: number;
  predicted_alloy_mn_pct: number;
  predicted_alloy_si_pct: number;
  predicted_slag_basicity: number;
  simn65_in_spec: boolean;
  optimizer_success: boolean;
  alert_badge: string | null;
  top_drivers: string[];
  top_drivers_ka: string[];
  recommended_actions_en: string[];
  recommended_actions_ka: string[];
  copilot_en: string;
  copilot_ka: string;
  copilot_source: "deterministic_offline" | "gemini_api";
  assumption_note: string;
}

export interface DispatchHourSlot {
  hour: number;
  label: string;
  period: "night" | "day" | "peak";
  tariff_usd_kwh: number;
  vartsikhe_hpp_mw: number;
  baseline_total_mw: number;
  optimized_total_mw: number;
  baseline_grid_import_mw: number;
  optimized_grid_import_mw: number;
  baseline_cost_usd: number;
  optimized_cost_usd: number;
  paused_furnaces: string[];
}

export interface DispatchResponse {
  solver: string;
  thermal_band_pct: number;
  horizon_hours: number;
  baseline_total_kwh: number;
  optimized_total_kwh: number;
  baseline_cost_usd: number;
  optimized_cost_usd: number;
  cost_saving_usd_day: number;
  cost_saving_pct: number;
  peak_import_reduction_mwh: number;
  annualized_dispatch_saving_usd: number;
  planned_pauses_shifted_to_peak: number;
  assumption_note: string;
  hours: DispatchHourSlot[];
}

export interface WhatIfRequest {
  ore_moisture_delta_pct: number;
  hydro_delta_mw: number;
  furnace_id: number;
  phase_imbalance_pct: number;
}

export interface WhatIfMetrics {
  kwh_day: number;
  usd_day: number;
  co2_kg_day: number;
  avg_sec_kwh_t: number;
  peak_grid_import_mwh_day: number;
}

export interface WhatIfResponse {
  scenario: WhatIfRequest;
  before: WhatIfMetrics;
  after: WhatIfMetrics;
  delta_kwh_day: number;
  delta_usd_day: number;
  delta_co2_kg_day: number;
  annualized_saving_usd: number;
  annualized_saving_kwh: number;
  annualized_co2_tons: number;
  co2_factor_kg_per_kwh: number;
  co2_factor_note: string;
  copilot_summary_en: string;
  copilot_summary_ka: string;
  assumption_note: string;
}

export interface RoiResponse {
  baseline_annual_kwh_range: string;
  baseline_annual_kwh_midpoint: number;
  target_energy_saving_pct_range: string;
  modeled_energy_saving_pct: number;
  annual_saved_kwh: number;
  annual_saved_kwh_range: string;
  weighted_tariff_usd_kwh_range: string;
  annual_energy_saving_usd: number;
  annual_energy_saving_usd_range: string;
  annual_mn_recovery_upside_usd_range: string;
  annual_co2_avoided_tons: number;
  co2_factor_kg_per_kwh: number;
  commercial_model_summary: string;
  estimated_payback_months: number;
  assumption_note: string;
}

export interface TargetMetric {
  target: string;
  unit: string;
  mae: number;
  rmse: number;
  r2: number;
  train_rows: number;
  test_rows: number;
}

export interface ModelMetricsResponse {
  trained_at: string;
  ml_backend: string;
  dataset_days: number;
  step_minutes: number;
  lab_delay_hours_range: string;
  leakage_prevention: string;
  sec_model: TargetMetric;
  mn_recovery_model: TargetMetric;
  top_sec_features: Record<string, number>;
  data_note: string;
}
