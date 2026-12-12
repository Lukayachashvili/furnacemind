"use client";

import React, { useMemo } from "react";
import {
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
import {
  MESSAGES,
  formatDecisionLog,
  formatSignedDelta,
  localizeFurnaceName,
  type DecisionEntry,
  type Locale,
} from "@/lib/i18n";
import type {
  FurnaceRecommendationResponse,
  FurnaceSeriesResponse,
  FurnaceSummary,
} from "@/lib/types";

interface FurnaceDeepDiveProps {
  locale: Locale;
  selectedId: number;
  selectedFurnace: FurnaceSummary | null;
  series: FurnaceSeriesResponse | null;
  rec: FurnaceRecommendationResponse | null;
  decisionEntry: DecisionEntry | undefined;
  onDecision: (furnaceId: number, action: "accepted" | "rejected") => void;
}

const TOOLTIP_STYLE: React.CSSProperties = {
  background: "rgba(8, 13, 23, 0.96)",
  border: "1px solid rgba(148, 163, 184, 0.3)",
  borderRadius: 10,
  fontSize: 12,
  boxShadow: "0 10px 28px rgba(0, 0, 0, 0.55)",
};

export function FurnaceDeepDive({
  locale,
  selectedId,
  selectedFurnace,
  series,
  rec,
  decisionEntry,
  onDecision,
}: FurnaceDeepDiveProps) {
  const td = MESSAGES[locale].deepDive;
  const te = MESSAGES[locale].engine1;
  const tf = MESSAGES[locale].fleet;

  const chartSeries = useMemo(() => {
    if (!series) return [];
    return series.points
      .filter(
        (p, idx) =>
          idx % 3 === 0 ||
          p.lab_sec_kwh_t !== null ||
          idx === series.points.length - 1
      )
      .map((p) => ({
        ...p,
        timeLabel:
          p.minute_offset === 0
            ? td.nowLabel
            : `${p.minute_offset}${td.minSuffix}`,
      }));
  }, [series, td.minSuffix, td.nowLabel]);

  const drivers = rec
    ? locale === "ka"
      ? rec.top_drivers_ka
      : rec.top_drivers
    : [];
  const copilotText = rec
    ? locale === "ka"
      ? rec.copilot_ka
      : rec.copilot_en
    : "";

  return (
    <section id="deep-dive" className="two-col section-anchor">
      <div className="panel" style={{ marginBottom: 0 }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              {td.titlePrefix} —{" "}
              {selectedFurnace
                ? `${selectedFurnace.code} · ${localizeFurnaceName(selectedFurnace.name, locale)}`
                : `F-${String(selectedId).padStart(2, "0")}`}
            </h2>
            <p className="panel-subtitle">{td.subtitle}</p>
          </div>
          {selectedFurnace && selectedFurnace.is_active && (
            <div className="badges">
              <span className="pill mono">
                {td.tapLabel} {selectedFurnace.transformer_tap}
              </span>
              <span className="pill mono">
                R = {selectedFurnace.resistance_mohm.toFixed(2)} mΩ
              </span>
              <span className="pill mono">
                cosφ {selectedFurnace.cos_phi.toFixed(2)}
              </span>
              <span className="pill mono">
                {selectedFurnace.production_tph.toFixed(2)} {td.tphUnit}
              </span>
            </div>
          )}
        </div>

        <div className="subcard">
          <div className="kpi-label" style={{ marginBottom: 8 }}>
            {td.currentsChartTitle}
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartSeries}
                margin={{ top: 6, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="rgba(148, 163, 184, 0.12)"
                  strokeDasharray="3 3"
                />
                <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  domain={["auto", "auto"]}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11.5 }} />
                <Line
                  type="monotone"
                  dataKey="i_a_ka"
                  name={td.phaseA}
                  stroke="#38bdf8"
                  dot={false}
                  strokeWidth={2.1}
                />
                <Line
                  type="monotone"
                  dataKey="i_b_ka"
                  name={td.phaseB}
                  stroke="#f59e0b"
                  dot={false}
                  strokeWidth={2.1}
                />
                <Line
                  type="monotone"
                  dataKey="i_c_ka"
                  name={td.phaseC}
                  stroke="#a78bfa"
                  dot={false}
                  strokeWidth={2.1}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="subcard">
          <div className="kpi-label" style={{ marginBottom: 8 }}>
            {td.secChartTitle}
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartSeries}
                margin={{ top: 6, right: 16, left: -6, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="rgba(148, 163, 184, 0.12)"
                  strokeDasharray="3 3"
                />
                <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  domain={["dataMin - 80", "dataMax + 80"]}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11.5 }} />
                <ReferenceLine
                  y={4500}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  label={{
                    value: td.targetLabel,
                    fill: "#34d399",
                    fontSize: 10.5,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="predicted_sec_kwh_t"
                  name={td.softSensorSec}
                  stroke="#f59e0b"
                  dot={false}
                  strokeWidth={2.4}
                />
                <Scatter
                  dataKey="lab_sec_kwh_t"
                  name={td.limsLabAssay}
                  fill="#38bdf8"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Engine 1 Recommendation & Bilingual Copilot */}
      <div className="panel" style={{ marginBottom: 0 }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">{te.title}</h2>
            <p className="panel-subtitle">{te.subtitle}</p>
          </div>
          {rec && (
            <span
              className={`pill ${rec.simn65_in_spec ? "pill-green" : "pill-red"}`}
            >
              {rec.simn65_in_spec ? te.inSpec : te.checkSpec}
            </span>
          )}
        </div>

        {rec ? (
          <>
            <div className="delta-grid">
              <div className="delta-tile">
                <div className="delta-tile-label">{te.cokeAdjustment}</div>
                <div
                  className="delta-tile-val mono"
                  style={{ color: "#fbbf24" }}
                >
                  {formatSignedDelta(rec.deltas.coke_kg, te.kgUnit)}
                </div>
                <div className="kpi-sub mono">
                  {rec.current_recipe.coke_kg} → {rec.recommended_recipe.coke_kg}{" "}
                  {te.kgUnit}
                </div>
              </div>

              <div className="delta-tile">
                <div className="delta-tile-label">{te.quartziteAdjustment}</div>
                <div
                  className="delta-tile-val mono"
                  style={{ color: "#38bdf8" }}
                >
                  {formatSignedDelta(rec.deltas.quartzite_kg, te.kgUnit)}
                </div>
                <div className="kpi-sub mono">
                  {rec.current_recipe.quartzite_kg} →{" "}
                  {rec.recommended_recipe.quartzite_kg} {te.kgUnit}
                </div>
              </div>

              <div className="delta-tile">
                <div className="delta-tile-label">{te.dolomiteOre}</div>
                <div className="delta-tile-val mono">
                  {formatSignedDelta(rec.deltas.dolomite_kg, te.kgUnit)} ·{" "}
                  {formatSignedDelta(rec.deltas.ore_kg, te.kgUnit)}
                </div>
                <div className="kpi-sub mono">
                  {te.basicityPrefix} {rec.predicted_slag_basicity.toFixed(2)}
                </div>
              </div>

              <div className="delta-tile">
                <div className="delta-tile-label">{te.transformerTap}</div>
                <div
                  className="delta-tile-val mono"
                  style={{ color: "#a78bfa" }}
                >
                  {te.tapPrefix} {rec.recommended_recipe.transformer_tap}
                </div>
                <div className="kpi-sub mono">
                  {te.currentTapPrefix} {rec.current_recipe.transformer_tap}
                </div>
              </div>
            </div>

            <div className="compare-grid">
              <div className="compare-tile">
                <div className="fc-metric-label">{te.expectedSecCut}</div>
                <div
                  className="fc-metric-val mono"
                  style={{ color: "#34d399" }}
                >
                  −{rec.expected_delta_kwh_t.toFixed(0)} {tf.kwhTUnit}
                </div>
              </div>
              <div className="compare-tile">
                <div className="fc-metric-label">{te.expectedSaving}</div>
                <div
                  className="fc-metric-val mono"
                  style={{ color: "#34d399" }}
                >
                  ${rec.expected_saving_usd_h.toFixed(1)}
                  {te.perHourUnit}
                </div>
              </div>
              <div className="compare-tile">
                <div className="fc-metric-label">{te.predictedGrade}</div>
                <div className="fc-metric-val mono">
                  Mn {rec.predicted_alloy_mn_pct.toFixed(1)}% · Si{" "}
                  {rec.predicted_alloy_si_pct.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="copilot-box">
              <div className="copilot-title">
                <span>{te.copilotTitle}</span>
                <span className="pill mono" style={{ fontSize: 10.5 }}>
                  {rec.copilot_source === "gemini_api"
                    ? te.sourceGemini
                    : te.sourceOffline}
                </span>
              </div>
              <p className="copilot-text">{copilotText}</p>
            </div>

            <div className="subcard">
              <div className="kpi-label">{te.topDriversTitle}</div>
              <ul className="driver-list">
                {drivers.map((d, i) => (
                  <li key={i} className="driver-item">
                    {d}
                  </li>
                ))}
              </ul>

              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onDecision(rec.furnace_id, "accepted")}
                >
                  {te.acceptBtn}
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => onDecision(rec.furnace_id, "rejected")}
                >
                  {te.rejectBtn}
                </button>
              </div>

              {decisionEntry && (
                <p className="decision-log mono">
                  {formatDecisionLog(decisionEntry, locale)}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="subcard">{te.loadingOpt}</div>
        )}
      </div>
    </section>
  );
}
