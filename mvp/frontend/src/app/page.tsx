"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import type {
  DispatchResponse,
  FurnaceListResponse,
  FurnaceRecommendationResponse,
  FurnaceSeriesResponse,
  HealthResponse,
  ModelMetricsResponse,
  RoiResponse,
  WhatIfRequest,
  WhatIfResponse,
} from "@/lib/types";

function fmtDelta(v: number, unit: string): string {
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  return `${sign}${Math.abs(v).toFixed(1)} ${unit}`;
}

export default function DashboardPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [fleet, setFleet] = useState<FurnaceListResponse | null>(null);
  const [selectedId, setSelectedId] = useState<number>(4);
  const [series, setSeries] = useState<FurnaceSeriesResponse | null>(null);
  const [rec, setRec] = useState<FurnaceRecommendationResponse | null>(null);
  const [dispatch, setDispatch] = useState<DispatchResponse | null>(null);
  const [roi, setRoi] = useState<RoiResponse | null>(null);
  const [metrics, setMetrics] = useState<ModelMetricsResponse | null>(null);

  const [whatIfReq, setWhatIfReq] = useState<WhatIfRequest>({
    ore_moisture_delta_pct: 3.0,
    hydro_delta_mw: -30.0,
    furnace_id: 4,
    phase_imbalance_pct: 12.0,
  });
  const [whatIfRes, setWhatIfRes] = useState<WhatIfResponse | null>(null);
  const [whatIfLoading, setWhatIfLoading] = useState<boolean>(false);

  const [decisionLog, setDecisionLog] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  const loadStatic = useCallback(async () => {
    try {
      const [h, d, r, m] = await Promise.all([
        api.health(),
        api.dispatch(0),
        api.roi(),
        api.modelMetrics(),
      ]);
      setHealth(h);
      setDispatch(d);
      setRoi(r);
      setMetrics(m);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect to backend API");
    }
  }, []);

  const loadLive = useCallback(async (furnaceId: number) => {
    try {
      const [f, s, recRes] = await Promise.all([
        api.furnaces(),
        api.series(furnaceId, 180),
        api.recommendation(furnaceId),
      ]);
      setFleet(f);
      setSeries(s);
      setRec(recRes);
      setError(null);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backend polling error");
    } finally {
      setLoading(false);
    }
  }, []);

  const runWhatIf = useCallback(async (req: WhatIfRequest) => {
    setWhatIfLoading(true);
    try {
      const res = await api.whatIf(req);
      setWhatIfRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "What-If request failed");
    } finally {
      setWhatIfLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatic();
    runWhatIf({
      ore_moisture_delta_pct: 3.0,
      hydro_delta_mw: -30.0,
      furnace_id: 4,
      phase_imbalance_pct: 12.0,
    });
  }, [loadStatic, runWhatIf]);

  useEffect(() => {
    loadLive(selectedId);
    const timer = setInterval(() => {
      loadLive(selectedId);
    }, 5000);
    return () => clearInterval(timer);
  }, [selectedId, loadLive]);

  const selectedFurnace = useMemo(
    () => fleet?.furnaces.find((f) => f.id === selectedId) ?? null,
    [fleet, selectedId]
  );

  // Downsample 180 points slightly for crisp chart rendering while preserving lab dots
  const chartSeries = useMemo(() => {
    if (!series) return [];
    return series.points
      .filter((p, idx) => idx % 3 === 0 || p.lab_sec_kwh_t !== null || idx === series.points.length - 1)
      .map((p) => ({
        ...p,
        timeLabel: p.minute_offset === 0 ? "Now" : `${p.minute_offset}m`,
      }));
  }, [series]);

  const whatIfBars = useMemo(() => {
    if (!whatIfRes) return [];
    return [
      {
        metric: "Daily Cost ($)",
        Baseline: Math.round(whatIfRes.before.usd_day),
        FurnaceMind: Math.round(whatIfRes.after.usd_day),
      },
      {
        metric: "Daily MWh",
        Baseline: Math.round(whatIfRes.before.kwh_day / 1000),
        FurnaceMind: Math.round(whatIfRes.after.kwh_day / 1000),
      },
      {
        metric: "Daily CO₂ (t)",
        Baseline: Number((whatIfRes.before.co2_kg_day / 1000).toFixed(1)),
        FurnaceMind: Number((whatIfRes.after.co2_kg_day / 1000).toFixed(1)),
      },
    ];
  }, [whatIfRes]);

  const applyPreset = (name: "hydro" | "moisture" | "imbalance") => {
    const next: WhatIfRequest =
      name === "hydro"
        ? { ore_moisture_delta_pct: 1.5, hydro_delta_mw: -35, furnace_id: 4, phase_imbalance_pct: 11 }
        : name === "moisture"
        ? { ore_moisture_delta_pct: 4.5, hydro_delta_mw: -10, furnace_id: 7, phase_imbalance_pct: 8 }
        : { ore_moisture_delta_pct: 2.0, hydro_delta_mw: -20, furnace_id: 4, phase_imbalance_pct: 16 };
    setWhatIfReq(next);
    runWhatIf(next);
  };

  return (
    <main className="shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">FM</div>
          <div>
            <h1>FurnaceMind — Closed-Loop Furnace &amp; Energy Copilot</h1>
            <p>
              Software-only · Read-Only OT Boundary (Zero PLC Write-Back) · Advisory Human-in-the-Loop
            </p>
          </div>
        </div>
        <div className="badges">
          <span className="pill pill-green">
            <span className="dot-live" />
            Live 5s Poll {lastUpdated ? `· ${lastUpdated}` : ""}
          </span>
          <span className="pill pill-cyan">
            {fleet ? `${fleet.installed_count} Installed / ${fleet.operating_count} Active` : "12 Furnaces"}
          </span>
          {metrics && (
            <span className="pill">
              ML: {metrics.ml_backend} · SEC MAE {metrics.sec_model.mae} kWh/t (R² {metrics.sec_model.r2})
            </span>
          )}
          {health && <span className="pill pill-amber">Dispatch: {health.dispatch_solver}</span>}
        </div>
      </header>

      {/* Disclosure / Error Banner */}
      {error ? (
        <div className="banner banner-error">
          <span>Backend connection issue: {error}. Ensure uvicorn is running on port 8000.</span>
          <button className="btn" onClick={() => loadLive(selectedId)}>
            Retry Now
          </button>
        </div>
      ) : (
        <div className="banner">
          <span>
            <strong>Synthetic Calibrated Demo [Assumption]:</strong> 12-furnace physics simulator calibrated to Zestafoni actuals (4.5–4.9 MWh/t [Contact], 12 installed [Verified] / 11 operating [Contact], 2–4h LIMS delay). Real plant accuracy is validated in the 6-week read-only pilot.
          </span>
          <span className="mono">CO₂ factor: 0.18 kg/kWh [Assumption]</span>
        </div>
      )}

      {/* ROI Strip */}
      <section className="roi-strip" aria-label="Annual ROI Summary">
        <div className="kpi-card">
          <div className="kpi-label">Annual Energy Saved [Assumption]</div>
          <div className="kpi-value accent-cyan mono">
            {roi ? `${(roi.annual_saved_kwh / 1_000_000).toFixed(1)} mln kWh` : "—"}
          </div>
          <div className="kpi-sub">
            {roi ? `${roi.target_energy_saving_pct_range} target (${roi.annual_saved_kwh_range})` : "Loading..."}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Annual Energy Value [Assumption]</div>
          <div className="kpi-value accent-green mono">
            {roi ? roi.annual_energy_saving_usd_range : "—"}
          </div>
          <div className="kpi-sub">
            {roi ? `At ${roi.weighted_tariff_usd_kwh_range} · Payback ~${roi.estimated_payback_months} mo` : "Loading..."}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Mn Recovery Upside [To Validate]</div>
          <div className="kpi-value accent-amber mono">USD 1M+/yr</div>
          <div className="kpi-sub">+1.0–1.5% Mn recovery (less MnO trapped in slag)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Annual CO₂ Avoided [Assumption]</div>
          <div className="kpi-value mono">
            {roi ? `${roi.annual_co2_avoided_tons.toLocaleString()} t CO₂` : "—"}
          </div>
          <div className="kpi-sub">
            {roi ? roi.commercial_model_summary : "Loading..."}
          </div>
        </div>
      </section>

      {/* 12-Furnace Control Tower */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">12-Furnace Control Tower</h2>
            <p className="panel-subtitle">
              Click any furnace card to inspect 3-phase telemetry, pre-lab Soft-Sensor SEC, and Georgian operator copilot.
            </p>
          </div>
          {fleet && (
            <div className="badges">
              <span className="pill mono">Fleet Load: {fleet.fleet_active_mw.toFixed(1)} MW</span>
              <span className="pill mono">Fleet Avg SEC: {fleet.fleet_avg_sec_kwh_t.toFixed(0)} kWh/t</span>
              <span className={`pill ${fleet.alert_count > 0 ? "pill-red" : "pill-green"}`}>
                Active Alerts: {fleet.alert_count}
              </span>
            </div>
          )}
        </div>

        {loading && !fleet ? (
          <div className="subcard">Loading 12-furnace live telemetry...</div>
        ) : (
          <div className="fleet-grid">
            {fleet?.furnaces.map((f) => {
              const scoreColor =
                f.status === "STANDBY"
                  ? "#64748b"
                  : f.efficiency_score >= 82
                  ? "#10b981"
                  : f.efficiency_score >= 70
                  ? "#f59e0b"
                  : "#ef4444";
              const statusPill =
                f.status === "ALERT"
                  ? "pill-red"
                  : f.status === "WATCH"
                  ? "pill-amber"
                  : f.status === "OPTIMAL"
                  ? "pill-green"
                  : "";
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedId(f.id)}
                  className={`furnace-card status-${f.status} ${selectedId === f.id ? "selected" : ""}`}
                >
                  <div className="fc-top">
                    <div>
                      <div className="fc-code mono">{f.code}</div>
                      <div className="fc-name">{f.name}</div>
                    </div>
                    <span className={`pill ${statusPill}`}>{f.status}</span>
                  </div>

                  <div className="fc-metrics">
                    <div>
                      <div className="fc-metric-label">Power</div>
                      <div className="fc-metric-val mono">
                        {f.is_active ? `${f.active_mw.toFixed(1)} MW` : "0.0 MW"}
                      </div>
                    </div>
                    <div>
                      <div className="fc-metric-label">Pred SEC</div>
                      <div className="fc-metric-val mono">
                        {f.is_active ? `${f.predicted_sec_kwh_t.toFixed(0)}` : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="fc-metric-label">Imbalance</div>
                      <div className="fc-metric-val mono">
                        {f.is_active ? `${f.phase_imbalance_pct.toFixed(1)}%` : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="fc-metric-label">Score</div>
                      <div className="fc-metric-val mono" style={{ color: scoreColor }}>
                        {f.is_active ? `${f.efficiency_score}/100` : "OFF"}
                      </div>
                    </div>
                  </div>

                  <div className="score-bar-track">
                    <div
                      className="score-bar-fill"
                      style={{ width: `${f.efficiency_score}%`, background: scoreColor }}
                    />
                  </div>

                  {f.alert_badge && (
                    <div className="fc-alert">
                      ⚠ {f.alert_badge} {f.alert_lead_time_min ? `(${f.alert_lead_time_min}m lead)` : ""}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Selected Furnace Deep-Dive */}
      <section className="two-col">
        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Furnace Deep-Dive — {selectedFurnace ? `${selectedFurnace.code} · ${selectedFurnace.name}` : `F-${selectedId}`}
              </h2>
              <p className="panel-subtitle">
                180-minute 3-phase currents (kA) and Pre-Lab Soft-Sensor SEC vs delayed LIMS lab points (2–4h lag).
              </p>
            </div>
            {selectedFurnace && selectedFurnace.is_active && (
              <div className="badges">
                <span className="pill mono">Tap {selectedFurnace.transformer_tap}</span>
                <span className="pill mono">R = {selectedFurnace.resistance_mohm.toFixed(2)} mΩ</span>
                <span className="pill mono">cosφ {selectedFurnace.cos_phi.toFixed(2)}</span>
                <span className="pill mono">{selectedFurnace.production_tph.toFixed(2)} t/h</span>
              </div>
            )}
          </div>

          <div className="subcard">
            <div className="kpi-label" style={{ marginBottom: 8 }}>
              3-Phase Electrode Currents (I_A, I_B, I_C in kA)
            </div>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartSeries} margin={{ top: 6, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={["auto", "auto"]} />
                  <Tooltip
                    contentStyle={{
                      background: "#0b1220",
                      border: "1px solid #334563",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="i_a_ka" name="Phase A (kA)" stroke="#38bdf8" dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="i_b_ka" name="Phase B (kA)" stroke="#f59e0b" dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="i_c_ka" name="Phase C (kA)" stroke="#a78bfa" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="subcard">
            <div className="kpi-label" style={{ marginBottom: 8 }}>
              Pre-Lab Soft-Sensor Predicted SEC (kWh/t) vs Delayed LIMS Lab Assays (2–4h lag)
            </div>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartSeries} margin={{ top: 6, right: 16, left: -6, bottom: 0 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={["dataMin - 80", "dataMax + 80"]} />
                  <Tooltip
                    contentStyle={{
                      background: "#0b1220",
                      border: "1px solid #334563",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <ReferenceLine y={4500} stroke="#10b981" strokeDasharray="4 4" label={{ value: "4,500 Target", fill: "#34d399", fontSize: 10 }} />
                  <Line
                    type="monotone"
                    dataKey="predicted_sec_kwh_t"
                    name="Soft-Sensor SEC (kWh/t)"
                    stroke="#f59e0b"
                    dot={false}
                    strokeWidth={2.3}
                  />
                  <Scatter
                    dataKey="lab_sec_kwh_t"
                    name="LIMS Lab Assay (Delayed)"
                    fill="#38bdf8"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Engine 1 Recommendation & Georgian Copilot */}
        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Engine 1 — Burden Optimizer &amp; Georgian Copilot</h2>
              <p className="panel-subtitle">
                SciPy SLSQP constrained to SiMn65 spec &amp; slag basicity (CaO+MgO)/SiO₂.
              </p>
            </div>
            {rec && (
              <span className={`pill ${rec.simn65_in_spec ? "pill-green" : "pill-red"}`}>
                {rec.simn65_in_spec ? "SiMn65 In Spec" : "Check Spec"}
              </span>
            )}
          </div>

          {rec ? (
            <>
              <div className="delta-grid">
                <div className="delta-tile">
                  <div className="delta-tile-label">Coke Adjustment</div>
                  <div className="delta-tile-val mono" style={{ color: "#fbbf24" }}>
                    {fmtDelta(rec.deltas.coke_kg, "kg")}
                  </div>
                  <div className="kpi-sub mono">
                    {rec.current_recipe.coke_kg} → {rec.recommended_recipe.coke_kg} kg
                  </div>
                </div>
                <div className="delta-tile">
                  <div className="delta-tile-label">Quartzite Adjustment</div>
                  <div className="delta-tile-val mono" style={{ color: "#38bdf8" }}>
                    {fmtDelta(rec.deltas.quartzite_kg, "kg")}
                  </div>
                  <div className="kpi-sub mono">
                    {rec.current_recipe.quartzite_kg} → {rec.recommended_recipe.quartzite_kg} kg
                  </div>
                </div>
                <div className="delta-tile">
                  <div className="delta-tile-label">Dolomite / Ore</div>
                  <div className="delta-tile-val mono">
                    {fmtDelta(rec.deltas.dolomite_kg, "kg")} · {fmtDelta(rec.deltas.ore_kg, "kg")}
                  </div>
                  <div className="kpi-sub mono">
                    Basicity B = {rec.predicted_slag_basicity.toFixed(2)}
                  </div>
                </div>
                <div className="delta-tile">
                  <div className="delta-tile-label">Transformer Tap</div>
                  <div className="delta-tile-val mono" style={{ color: "#a78bfa" }}>
                    Tap {rec.recommended_recipe.transformer_tap}
                  </div>
                  <div className="kpi-sub mono">
                    Current: Tap {rec.current_recipe.transformer_tap}
                  </div>
                </div>
              </div>

              <div className="compare-grid">
                <div className="compare-tile">
                  <div className="fc-metric-label">Expected SEC Cut</div>
                  <div className="fc-metric-val mono" style={{ color: "#34d399" }}>
                    −{rec.expected_delta_kwh_t.toFixed(0)} kWh/t
                  </div>
                </div>
                <div className="compare-tile">
                  <div className="fc-metric-label">Expected Saving</div>
                  <div className="fc-metric-val mono" style={{ color: "#34d399" }}>
                    ${rec.expected_saving_usd_h.toFixed(1)}/h
                  </div>
                </div>
                <div className="compare-tile">
                  <div className="fc-metric-label">Predicted Grade</div>
                  <div className="fc-metric-val mono">
                    Mn {rec.predicted_alloy_mn_pct.toFixed(1)}% · Si {rec.predicted_alloy_si_pct.toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Georgian Copilot */}
              <div className="copilot-box">
                <div className="copilot-title">
                  <span>ოპერატორის კოპილოტი (ქართული · Advisory)</span>
                  <span className="mono" style={{ fontSize: 10.5 }}>
                    {rec.copilot_source === "gemini_api" ? "Gemini API" : "Offline Deterministic"}
                  </span>
                </div>
                <p className="copilot-text">{rec.copilot_ka}</p>
              </div>

              <div className="subcard">
                <div className="kpi-label" style={{ marginBottom: 6 }}>
                  Top Detected Drivers
                </div>
                <ul style={{ paddingLeft: 18, fontSize: 12.5, color: "#cbd5e1" }}>
                  {rec.top_drivers.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                      setDecisionLog((prev) => ({
                        ...prev,
                        [rec.furnace_id]: `ACCEPTED at ${new Date().toLocaleTimeString()} (logged for retraining; zero PLC write)`,
                      }))
                    }
                  >
                    Accept Recommendation
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() =>
                      setDecisionLog((prev) => ({
                        ...prev,
                        [rec.furnace_id]: `REJECTED by shift operator at ${new Date().toLocaleTimeString()}`,
                      }))
                    }
                  >
                    Reject / Keep Current
                  </button>
                </div>
                {decisionLog[rec.furnace_id] && (
                  <p className="kpi-sub mono" style={{ marginTop: 8, color: "#7dd3fc" }}>
                    {decisionLog[rec.furnace_id]}
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="subcard">Loading SLSQP optimization...</div>
          )}
        </div>
      </section>

      {/* Engine 2: 24h Multi-Furnace Energy Dispatch & What-If Crisis Simulator */}
      <section className="two-col-even">
        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Engine 2 — 24h Multi-Furnace Energy Dispatch</h2>
              <p className="panel-subtitle">
                Baseline vs PuLP MILP schedule within ±{dispatch?.thermal_band_pct ?? 7}% thermal band + Vartsikhe HPP &amp; tariffs.
              </p>
            </div>
            {dispatch && (
              <div className="badges">
                <span className="pill pill-green mono">−${dispatch.cost_saving_usd_day.toFixed(0)}/day</span>
                <span className="pill pill-amber mono">
                  Peak Import −{dispatch.peak_import_reduction_mwh.toFixed(1)} MWh
                </span>
                <span className="pill pill-cyan mono">
                  {dispatch.planned_pauses_shifted_to_peak} Peak Pause Hrs
                </span>
              </div>
            )}
          </div>

          <div className="chart-box-tall">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dispatch?.hours || []} margin={{ top: 8, right: 14, left: -8, bottom: 0 }}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                <YAxis yAxisId="mw" stroke="#94a3b8" fontSize={11} domain={[0, 270]} />
                <YAxis
                  yAxisId="tariff"
                  orientation="right"
                  stroke="#fbbf24"
                  fontSize={11}
                  domain={[0.03, 0.11]}
                  tickFormatter={(v) => `$${Number(v).toFixed(2)}`}
                />
                <Tooltip
                  contentStyle={{
                    background: "#0b1220",
                    border: "1px solid #334563",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  yAxisId="mw"
                  type="monotone"
                  dataKey="vartsikhe_hpp_mw"
                  name="Vartsikhe HPP (MW)"
                  fill="rgba(56, 189, 248, 0.18)"
                  stroke="#38bdf8"
                  strokeWidth={1.5}
                />
                <Line
                  yAxisId="mw"
                  type="stepAfter"
                  dataKey="baseline_total_mw"
                  name="Baseline Fleet (MW)"
                  stroke="#94a3b8"
                  strokeDasharray="5 5"
                  dot={false}
                  strokeWidth={2}
                />
                <Line
                  yAxisId="mw"
                  type="stepAfter"
                  dataKey="optimized_total_mw"
                  name="FurnaceMind Dispatch (MW)"
                  stroke="#10b981"
                  dot={false}
                  strokeWidth={2.5}
                />
                <Bar
                  yAxisId="tariff"
                  dataKey="tariff_usd_kwh"
                  name="Tariff ($/kWh)"
                  fill="rgba(245, 158, 11, 0.24)"
                  barSize={10}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          {dispatch && (
            <p className="kpi-sub" style={{ marginTop: 10 }}>
              {dispatch.assumption_note} Daily cost: <span className="mono">${dispatch.baseline_cost_usd.toLocaleString()}</span> →{" "}
              <span className="mono" style={{ color: "#34d399" }}>${dispatch.optimized_cost_usd.toLocaleString()}</span>{" "}
              (−{dispatch.cost_saving_pct}%).
            </p>
          )}
        </div>

        {/* Interactive What-If Crisis Simulator */}
        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Interactive What-If Crisis Simulator</h2>
              <p className="panel-subtitle">
                Stress-test hydro drought, wet ore, or phase imbalance — live before/after kWh, USD &amp; CO₂.
              </p>
            </div>
            <div className="btn-row" style={{ marginTop: 0 }}>
              <button type="button" className="btn btn-amber" onClick={() => applyPreset("hydro")}>
                Winter Hydro −35 MW
              </button>
              <button type="button" className="btn" onClick={() => applyPreset("moisture")}>
                Wet Ore +4.5%
              </button>
              <button type="button" className="btn" onClick={() => applyPreset("imbalance")}>
                F-04 Imbalance 16%
              </button>
            </div>
          </div>

          <div className="subcard">
            <div className="control-group">
              <div className="control-label">
                <span>Ore Moisture Shock</span>
                <span className="mono">{whatIfReq.ore_moisture_delta_pct >= 0 ? "+" : ""}{whatIfReq.ore_moisture_delta_pct.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={-2}
                max={8}
                step={0.5}
                value={whatIfReq.ore_moisture_delta_pct}
                onChange={(e) => setWhatIfReq((r) => ({ ...r, ore_moisture_delta_pct: Number(e.target.value) }))}
              />
            </div>

            <div className="control-group">
              <div className="control-label">
                <span>Vartsikhe HPP Generation Delta</span>
                <span className="mono">{whatIfReq.hydro_delta_mw >= 0 ? "+" : ""}{whatIfReq.hydro_delta_mw} MW</span>
              </div>
              <input
                type="range"
                min={-60}
                max={30}
                step={5}
                value={whatIfReq.hydro_delta_mw}
                onChange={(e) => setWhatIfReq((r) => ({ ...r, hydro_delta_mw: Number(e.target.value) }))}
              />
            </div>

            <div className="control-group" style={{ marginBottom: 8 }}>
              <div className="control-label">
                <span>Target Furnace Phase Imbalance</span>
                <span className="mono">
                  F-{String(whatIfReq.furnace_id).padStart(2, "0")} · {whatIfReq.phase_imbalance_pct.toFixed(0)}%
                </span>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <select
                  value={whatIfReq.furnace_id}
                  onChange={(e) => setWhatIfReq((r) => ({ ...r, furnace_id: Number(e.target.value) }))}
                >
                  {Array.from({ length: 11 }, (_, i) => i + 1).map((id) => (
                    <option key={id} value={id}>
                      F-{String(id).padStart(2, "0")}
                    </option>
                  ))}
                </select>
                <input
                  type="range"
                  min={0}
                  max={22}
                  step={1}
                  value={whatIfReq.phase_imbalance_pct}
                  onChange={(e) => setWhatIfReq((r) => ({ ...r, phase_imbalance_pct: Number(e.target.value) }))}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={whatIfLoading}
                  onClick={() => runWhatIf(whatIfReq)}
                >
                  {whatIfLoading ? "Running..." : "Run"}
                </button>
              </div>
            </div>
          </div>

          {whatIfRes && (
            <>
              <div className="compare-grid">
                <div className="compare-tile">
                  <div className="fc-metric-label">Daily Energy Saved</div>
                  <div className="fc-metric-val mono" style={{ color: "#38bdf8" }}>
                    −{(whatIfRes.delta_kwh_day / 1000).toFixed(1)} MWh/d
                  </div>
                  <div className="kpi-sub mono">
                    {(whatIfRes.before.kwh_day / 1000).toFixed(0)} → {(whatIfRes.after.kwh_day / 1000).toFixed(0)} MWh
                  </div>
                </div>
                <div className="compare-tile">
                  <div className="fc-metric-label">Daily Cost Saved</div>
                  <div className="fc-metric-val mono" style={{ color: "#34d399" }}>
                    −${whatIfRes.delta_usd_day.toLocaleString()}/d
                  </div>
                  <div className="kpi-sub mono">
                    ~${(whatIfRes.annualized_saving_usd / 1_000_000).toFixed(2)}M/yr
                  </div>
                </div>
                <div className="compare-tile">
                  <div className="fc-metric-label">CO₂ Avoided (0.18 kg/kWh)</div>
                  <div className="fc-metric-val mono" style={{ color: "#fbbf24" }}>
                    −{(whatIfRes.delta_co2_kg_day / 1000).toFixed(1)} t/d
                  </div>
                  <div className="kpi-sub mono">
                    ~{whatIfRes.annualized_co2_tons.toLocaleString()} t CO₂/yr
                  </div>
                </div>
              </div>

              <div style={{ width: "100%", height: 145, marginTop: 10 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={whatIfBars} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                    <XAxis dataKey="metric" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        background: "#0b1220",
                        border: "1px solid #334563",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Baseline" fill="#64748b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="FurnaceMind" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <p className="kpi-sub" style={{ marginTop: 8, color: "#e2e8f0" }}>
                {whatIfRes.copilot_summary_ka}
              </p>
            </>
          )}
        </div>
      </section>

      <footer className="footer-note">
        FurnaceMind Hackathon MVP · Advisory / Read-Only Architecture · Synthetic data calibrated to Zestafoni [Contact] &amp; [Verified] figures; commercial &amp; environmental factors marked [Assumption] to validate in 6-week pilot.
      </footer>
    </main>
  );
}
