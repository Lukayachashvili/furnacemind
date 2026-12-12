"use client";

import React, { useMemo } from "react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MESSAGES, type Locale } from "@/lib/i18n";
import type {
  DispatchResponse,
  WhatIfRequest,
  WhatIfResponse,
} from "@/lib/types";

interface EnergyAndWhatIfProps {
  locale: Locale;
  dispatch: DispatchResponse | null;
  whatIfReq: WhatIfRequest;
  whatIfRes: WhatIfResponse | null;
  whatIfLoading: boolean;
  onWhatIfChange: (updater: (prev: WhatIfRequest) => WhatIfRequest) => void;
  onRunWhatIf: (req: WhatIfRequest) => void;
  onApplyPreset: (name: "hydro" | "moisture" | "imbalance") => void;
}

const TOOLTIP_STYLE: React.CSSProperties = {
  background: "rgba(8, 13, 23, 0.96)",
  border: "1px solid rgba(148, 163, 184, 0.3)",
  borderRadius: 10,
  fontSize: 12,
  boxShadow: "0 10px 28px rgba(0, 0, 0, 0.55)",
};

export function EnergyAndWhatIf({
  locale,
  dispatch,
  whatIfReq,
  whatIfRes,
  whatIfLoading,
  onWhatIfChange,
  onRunWhatIf,
  onApplyPreset,
}: EnergyAndWhatIfProps) {
  const td = MESSAGES[locale].dispatch;
  const tw = MESSAGES[locale].whatIf;
  const tf = MESSAGES[locale].fleet;

  const whatIfBars = useMemo(() => {
    if (!whatIfRes) return [];
    return [
      {
        metric: tw.barCost,
        baseline: Math.round(whatIfRes.before.usd_day),
        optimized: Math.round(whatIfRes.after.usd_day),
      },
      {
        metric: tw.barMwh,
        baseline: Math.round(whatIfRes.before.kwh_day / 1000),
        optimized: Math.round(whatIfRes.after.kwh_day / 1000),
      },
      {
        metric: tw.barCo2,
        baseline: Number((whatIfRes.before.co2_kg_day / 1000).toFixed(1)),
        optimized: Number((whatIfRes.after.co2_kg_day / 1000).toFixed(1)),
      },
    ];
  }, [tw.barCo2, tw.barCost, tw.barMwh, whatIfRes]);

  const whatIfSummary = whatIfRes
    ? locale === "ka"
      ? whatIfRes.copilot_summary_ka
      : whatIfRes.copilot_summary_en
    : "";

  return (
    <section className="two-col-even">
      {/* Engine 2: 24h Multi-Furnace Energy Dispatch */}
      <div id="dispatch" className="panel section-anchor" style={{ marginBottom: 0 }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">{td.title}</h2>
            <p className="panel-subtitle">
              {td.subtitle(dispatch?.thermal_band_pct ?? 7)}
            </p>
          </div>
          {dispatch && (
            <div className="badges">
              <span className="pill pill-green mono">
                −${dispatch.cost_saving_usd_day.toFixed(0)}
                {td.perDayUnit}
              </span>
              <span className="pill pill-amber mono">
                {td.peakImportChip(dispatch.peak_import_reduction_mwh.toFixed(1))}
              </span>
              <span className="pill pill-cyan mono">
                {td.peakPauseChip(dispatch.planned_pauses_shifted_to_peak)}
              </span>
            </div>
          )}
        </div>

        <div className="chart-box-tall">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={dispatch?.hours || []}
              margin={{ top: 8, right: 14, left: -8, bottom: 0 }}
            >
              <CartesianGrid
                stroke="rgba(148, 163, 184, 0.12)"
                strokeDasharray="3 3"
              />
              <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
              <YAxis
                yAxisId="mw"
                stroke="#94a3b8"
                fontSize={11}
                domain={[0, 270]}
              />
              <YAxis
                yAxisId="tariff"
                orientation="right"
                stroke="#fbbf24"
                fontSize={11}
                domain={[0.03, 0.11]}
                tickFormatter={(v) => `$${Number(v).toFixed(2)}`}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 11.5 }} />
              <Area
                yAxisId="mw"
                type="monotone"
                dataKey="vartsikhe_hpp_mw"
                name={td.vartsikheHpp}
                fill="rgba(56, 189, 248, 0.18)"
                stroke="#38bdf8"
                strokeWidth={1.6}
              />
              <Line
                yAxisId="mw"
                type="stepAfter"
                dataKey="baseline_total_mw"
                name={td.baselineFleet}
                stroke="#94a3b8"
                strokeDasharray="5 5"
                dot={false}
                strokeWidth={2}
              />
              <Line
                yAxisId="mw"
                type="stepAfter"
                dataKey="optimized_total_mw"
                name={td.furnaceMindDispatch}
                stroke="#10b981"
                dot={false}
                strokeWidth={2.5}
              />
              <Bar
                yAxisId="tariff"
                dataKey="tariff_usd_kwh"
                name={td.tariffSeries}
                fill="rgba(245, 158, 11, 0.25)"
                barSize={10}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {dispatch && (
          <p className="kpi-sub" style={{ marginTop: 12 }}>
            {td.summaryNote} {td.dailyCostLabel}{" "}
            <span className="mono">
              ${dispatch.baseline_cost_usd.toLocaleString()}
            </span>{" "}
            →{" "}
            <span className="mono" style={{ color: "#34d399" }}>
              ${dispatch.optimized_cost_usd.toLocaleString()}
            </span>{" "}
            (−{dispatch.cost_saving_pct}%).
          </p>
        )}
      </div>

      {/* Interactive What-If Crisis Simulator */}
      <div id="what-if" className="panel section-anchor" style={{ marginBottom: 0 }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">{tw.title}</h2>
            <p className="panel-subtitle">{tw.subtitle}</p>
          </div>
          <div className="btn-row" style={{ marginTop: 0 }}>
            <button
              type="button"
              className="btn btn-amber"
              onClick={() => onApplyPreset("hydro")}
            >
              {tw.presetHydro}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onApplyPreset("moisture")}
            >
              {tw.presetMoisture}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onApplyPreset("imbalance")}
            >
              {tw.presetImbalance}
            </button>
          </div>
        </div>

        <div className="subcard">
          <div className="control-group">
            <div className="control-label">
              <span>{tw.oreMoistureShock}</span>
              <span className="mono">
                {whatIfReq.ore_moisture_delta_pct >= 0 ? "+" : ""}
                {whatIfReq.ore_moisture_delta_pct.toFixed(1)}%
              </span>
            </div>
            <input
              type="range"
              min={-2}
              max={8}
              step={0.5}
              value={whatIfReq.ore_moisture_delta_pct}
              onChange={(e) =>
                onWhatIfChange((r) => ({
                  ...r,
                  ore_moisture_delta_pct: Number(e.target.value),
                }))
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>{tw.hppDelta}</span>
              <span className="mono">
                {whatIfReq.hydro_delta_mw >= 0 ? "+" : ""}
                {whatIfReq.hydro_delta_mw} {tf.mwUnit}
              </span>
            </div>
            <input
              type="range"
              min={-60}
              max={30}
              step={5}
              value={whatIfReq.hydro_delta_mw}
              onChange={(e) =>
                onWhatIfChange((r) => ({
                  ...r,
                  hydro_delta_mw: Number(e.target.value),
                }))
              }
            />
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>{tw.targetImbalance}</span>
              <span className="mono">
                F-{String(whatIfReq.furnace_id).padStart(2, "0")} ·{" "}
                {whatIfReq.phase_imbalance_pct.toFixed(0)}%
              </span>
            </div>
            <div className="control-inline">
              <select
                value={whatIfReq.furnace_id}
                onChange={(e) =>
                  onWhatIfChange((r) => ({
                    ...r,
                    furnace_id: Number(e.target.value),
                  }))
                }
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
                onChange={(e) =>
                  onWhatIfChange((r) => ({
                    ...r,
                    phase_imbalance_pct: Number(e.target.value),
                  }))
                }
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={whatIfLoading}
                onClick={() => onRunWhatIf(whatIfReq)}
              >
                {whatIfLoading ? tw.runningBtn : tw.runBtn}
              </button>
            </div>
          </div>
        </div>

        {whatIfRes && (
          <>
            <div className="compare-grid">
              <div className="compare-tile">
                <div className="fc-metric-label">{tw.dailyEnergySaved}</div>
                <div
                  className="fc-metric-val mono"
                  style={{ color: "#38bdf8" }}
                >
                  −{(whatIfRes.delta_kwh_day / 1000).toFixed(1)} {tw.mwhPerDay}
                </div>
                <div className="kpi-sub mono">
                  {(whatIfRes.before.kwh_day / 1000).toFixed(0)} →{" "}
                  {(whatIfRes.after.kwh_day / 1000).toFixed(0)} {tw.mwhUnit}
                </div>
              </div>
              <div className="compare-tile">
                <div className="fc-metric-label">{tw.dailyCostSaved}</div>
                <div
                  className="fc-metric-val mono"
                  style={{ color: "#34d399" }}
                >
                  −${whatIfRes.delta_usd_day.toLocaleString()}
                  {tw.perDayShort}
                </div>
                <div className="kpi-sub mono">
                  ~${(whatIfRes.annualized_saving_usd / 1_000_000).toFixed(2)}M
                  {tw.perYearShort}
                </div>
              </div>
              <div className="compare-tile">
                <div className="fc-metric-label">{tw.co2AvoidedLabel}</div>
                <div
                  className="fc-metric-val mono"
                  style={{ color: "#fbbf24" }}
                >
                  −{(whatIfRes.delta_co2_kg_day / 1000).toFixed(1)}{" "}
                  {tw.tonsPerDay}
                </div>
                <div className="kpi-sub mono">
                  ~{whatIfRes.annualized_co2_tons.toLocaleString()}{" "}
                  {tw.tonsCo2PerYear}
                </div>
              </div>
            </div>

            <div className="chart-box-compact">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={whatIfBars}
                  margin={{ top: 6, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(148, 163, 184, 0.12)"
                    strokeDasharray="3 3"
                  />
                  <XAxis dataKey="metric" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11.5 }} />
                  <Bar
                    dataKey="baseline"
                    name={tw.legendBaseline}
                    fill="#64748b"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="optimized"
                    name={tw.legendFurnaceMind}
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="summary-callout">
              <div className="summary-callout-title">{tw.summaryHeading}</div>
              <div>{whatIfSummary}</div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
