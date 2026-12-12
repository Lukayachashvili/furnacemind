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
  localizeAlertBadge,
  localizeFurnaceName,
  localizeStatus,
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
  displayNumber: string;
  selectedFurnace: FurnaceSummary;
  series: FurnaceSeriesResponse | null;
  rec: FurnaceRecommendationResponse | null;
  decisionEntry: DecisionEntry | undefined;
  onDecision: (furnaceId: number, action: "accepted" | "rejected") => void;
  onClose: () => void;
}

const TOOLTIP_STYLE: React.CSSProperties = {
  background: "rgba(16, 13, 11, 0.97)",
  border: "1px solid rgba(232, 212, 188, 0.28)",
  borderRadius: 10,
  fontSize: 12,
  boxShadow: "0 12px 28px rgba(0, 0, 0, 0.65)",
};

export function FurnaceDeepDive({
  locale,
  displayNumber,
  selectedFurnace,
  series,
  rec,
  decisionEntry,
  onDecision,
  onClose,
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

  const scoreColor =
    selectedFurnace.status === "STANDBY"
      ? "#64748b"
      : selectedFurnace.efficiency_score >= 82
      ? "#10b981"
      : selectedFurnace.efficiency_score >= 70
      ? "#f59e0b"
      : "#ef4444";

  const statusPill =
    selectedFurnace.status === "ALERT"
      ? "pill-red"
      : selectedFurnace.status === "WATCH"
      ? "pill-amber"
      : selectedFurnace.status === "OPTIMAL"
      ? "pill-green"
      : "pill-muted";

  const drivers = rec
    ? locale === "ka"
      ? rec.top_drivers_ka
      : rec.top_drivers
    : [];
  const actions = rec
    ? locale === "ka"
      ? rec.recommended_actions_ka
      : rec.recommended_actions_en
    : [];
  const copilotText = rec
    ? locale === "ka"
      ? rec.copilot_ka
      : rec.copilot_en
    : "";

  return (
    <section className="panel">
      <div className="panel-header">
        <div className="panel-title-row">
          <h2 className="panel-title">
            #{displayNumber} · {selectedFurnace.code} ·{" "}
            {localizeFurnaceName(selectedFurnace.name, locale)}
          </h2>
          <span className={`pill ${statusPill}`}>
            {selectedFurnace.status === "ALERT" && <span className="dot-alert" />}
            {localizeStatus(selectedFurnace.status, locale)}
          </span>
          {selectedFurnace.alert_badge && (
            <span className="pill pill-red">
              ⚠ {localizeAlertBadge(selectedFurnace.alert_badge, locale)}
              {selectedFurnace.alert_lead_time_min
                ? ` (${selectedFurnace.alert_lead_time_min}${tf.leadSuffix})`
                : ""}
            </span>
          )}
        </div>

        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {tf.closeDetails}
        </button>
      </div>

      {/* Complete Live Metrics for Clicked Furnace */}
      <div className="detail-metrics-grid">
        <div className="metric-tile">
          <div className="metric-label">{tf.power}</div>
          <div className="metric-val mono">
            {selectedFurnace.is_active
              ? `${selectedFurnace.active_mw.toFixed(1)} ${tf.mwUnit}`
              : `0.0 ${tf.mwUnit}`}
          </div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">{tf.predSec}</div>
          <div className="metric-val mono">
            {selectedFurnace.is_active
              ? `${selectedFurnace.predicted_sec_kwh_t.toFixed(0)} ${tf.kwhTUnit}`
              : "—"}
          </div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">{tf.imbalance}</div>
          <div className="metric-val mono">
            {selectedFurnace.is_active
              ? `${selectedFurnace.phase_imbalance_pct.toFixed(1)}%`
              : "—"}
          </div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">{tf.score}</div>
          <div className="metric-val mono" style={{ color: scoreColor }}>
            {selectedFurnace.is_active
              ? `${selectedFurnace.efficiency_score}/100`
              : tf.off}
          </div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">
            {tf.tap} · {tf.cosPhi} · R
          </div>
          <div className="metric-val mono">
            {selectedFurnace.transformer_tap} ·{" "}
            {selectedFurnace.cos_phi.toFixed(2)} ·{" "}
            {selectedFurnace.resistance_mohm.toFixed(2)}mΩ
          </div>
        </div>
        <div className="metric-tile">
          <div className="metric-label">
            {tf.production} · {tf.mnRecovery}
          </div>
          <div className="metric-val mono">
            {selectedFurnace.is_active
              ? `${selectedFurnace.production_tph.toFixed(1)} ${tf.tphUnit} · ${selectedFurnace.predicted_mn_recovery_pct.toFixed(1)}%`
              : "—"}
          </div>
        </div>
      </div>

      {/* Charts + Burden Optimizer & Copilot */}
      <div className="two-col">
        <div>
          <div className="subcard">
            <div className="kpi-label" style={{ marginBottom: 8 }}>
              {td.currentsChartTitle}
            </div>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartSeries}
                  margin={{ top: 6, right: 14, left: -14, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(232, 212, 188, 0.1)"
                    strokeDasharray="3 3"
                  />
                  <XAxis dataKey="timeLabel" stroke="#8a7f72" fontSize={11} />
                  <YAxis
                    stroke="#8a7f72"
                    fontSize={11}
                    domain={["auto", "auto"]}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11.5 }} />
                  <Line
                    type="monotone"
                    dataKey="i_a_ka"
                    name={td.phaseA}
                    stroke="#ffb84d"
                    dot={false}
                    strokeWidth={2.1}
                  />
                  <Line
                    type="monotone"
                    dataKey="i_b_ka"
                    name={td.phaseB}
                    stroke="#ff6b1a"
                    dot={false}
                    strokeWidth={2.1}
                  />
                  <Line
                    type="monotone"
                    dataKey="i_c_ka"
                    name={td.phaseC}
                    stroke="#c084fc"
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
                  margin={{ top: 6, right: 14, left: -8, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(232, 212, 188, 0.1)"
                    strokeDasharray="3 3"
                  />
                  <XAxis dataKey="timeLabel" stroke="#8a7f72" fontSize={11} />
                  <YAxis
                    stroke="#8a7f72"
                    fontSize={11}
                    domain={["dataMin - 80", "dataMax + 80"]}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11.5 }} />
                  <ReferenceLine
                    y={4500}
                    stroke="#22c55e"
                    strokeDasharray="4 4"
                    label={{
                      value: td.targetLabel,
                      fill: "#4ade80",
                      fontSize: 10.5,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted_sec_kwh_t"
                    name={td.softSensorSec}
                    stroke="#ff7b1c"
                    dot={false}
                    strokeWidth={2.4}
                  />
                  <Scatter
                    dataKey="lab_sec_kwh_t"
                    name={td.limsLabAssay}
                    fill="#c084fc"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Engine 1 Burden Optimizer & Copilot */}
        <div className="subcard">
          <div className="panel-header" style={{ marginBottom: 12, paddingBottom: 10 }}>
            <h3 className="panel-title">{te.title}</h3>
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

              <div className={`action-box action-${selectedFurnace.status}`}>
                <div className="action-title">{te.actionsTitle}</div>
                <ol className="action-list">
                  {actions.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>

              <div className="copilot-box">
                <div className="copilot-title">{te.copilotTitle}</div>
                <p className="copilot-text">{copilotText}</p>
              </div>

              <div>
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
            <div className="kpi-sub">{te.loadingOpt}</div>
          )}
        </div>
      </div>
    </section>
  );
}
