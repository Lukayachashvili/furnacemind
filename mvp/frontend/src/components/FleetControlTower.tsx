"use client";

import React from "react";
import {
  MESSAGES,
  localizeAlertBadge,
  localizeFurnaceName,
  localizeStatus,
  type Locale,
} from "@/lib/i18n";
import type { FurnaceListResponse } from "@/lib/types";

interface FleetControlTowerProps {
  locale: Locale;
  fleet: FurnaceListResponse | null;
  loading: boolean;
  selectedId: number;
  onSelect: (id: number) => void;
}

export function FleetControlTower({
  locale,
  fleet,
  loading,
  selectedId,
  onSelect,
}: FleetControlTowerProps) {
  const t = MESSAGES[locale].fleet;

  return (
    <section id="fleet" className="panel section-anchor">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">{t.title}</h2>
          <p className="panel-subtitle">{t.subtitle}</p>
        </div>
        {fleet && (
          <div className="badges">
            <span className="pill mono">
              {t.fleetLoad}: {fleet.fleet_active_mw.toFixed(1)} {t.mwUnit}
            </span>
            <span className="pill mono">
              {t.fleetAvgSec}: {fleet.fleet_avg_sec_kwh_t.toFixed(0)} {t.kwhTUnit}
            </span>
            <span
              className={`pill ${fleet.alert_count > 0 ? "pill-red" : "pill-green"}`}
            >
              {fleet.alert_count > 0 && <span className="dot-alert" />}
              {t.activeAlerts}: {fleet.alert_count}
            </span>
          </div>
        )}
      </div>

      {loading && !fleet ? (
        <div className="subcard">{t.loadingTelemetry}</div>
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
                : "pill-muted";
            const isSelected = selectedId === f.id;

            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(f.id)}
                className={`furnace-card status-${f.status} ${isSelected ? "selected" : ""}`}
              >
                <div className="fc-top">
                  <div>
                    <div className="fc-code mono">{f.code}</div>
                    <div className="fc-name">
                      {localizeFurnaceName(f.name, locale)}
                    </div>
                  </div>
                  <span className={`pill ${statusPill}`}>
                    {f.status === "ALERT" && <span className="dot-alert" />}
                    {localizeStatus(f.status, locale)}
                  </span>
                </div>

                <div className="fc-metrics">
                  <div>
                    <div className="fc-metric-label">{t.power}</div>
                    <div className="fc-metric-val mono">
                      {f.is_active
                        ? `${f.active_mw.toFixed(1)} ${t.mwUnit}`
                        : `0.0 ${t.mwUnit}`}
                    </div>
                  </div>
                  <div>
                    <div className="fc-metric-label">{t.predSec}</div>
                    <div className="fc-metric-val mono">
                      {f.is_active ? `${f.predicted_sec_kwh_t.toFixed(0)}` : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="fc-metric-label">{t.imbalance}</div>
                    <div className="fc-metric-val mono">
                      {f.is_active ? `${f.phase_imbalance_pct.toFixed(1)}%` : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="fc-metric-label">{t.score}</div>
                    <div
                      className="fc-metric-val mono"
                      style={{ color: scoreColor }}
                    >
                      {f.is_active ? `${f.efficiency_score}/100` : t.off}
                    </div>
                  </div>
                </div>

                <div className="score-bar-track">
                  <div
                    className="score-bar-fill"
                    style={{
                      width: `${f.efficiency_score}%`,
                      background: scoreColor,
                    }}
                  />
                </div>

                {f.alert_badge && (
                  <div className="fc-alert">
                    <span aria-hidden="true">⚠</span>
                    <span>
                      {localizeAlertBadge(f.alert_badge, locale)}{" "}
                      {f.alert_lead_time_min
                        ? `(${f.alert_lead_time_min}${t.leadSuffix})`
                        : ""}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
