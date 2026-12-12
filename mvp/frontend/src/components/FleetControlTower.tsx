"use client";

import React from "react";
import {
  MESSAGES,
  VISIBLE_FURNACE_IDS,
  localizeStatus,
  type Locale,
} from "@/lib/i18n";
import type { FurnaceSummary } from "@/lib/types";

interface FleetControlTowerProps {
  locale: Locale;
  furnaces: FurnaceSummary[];
  loading: boolean;
  selectedIds: number[];
  onSelect: (id: number) => void;
}

function FurnaceLogoIcon({
  status,
  selected,
}: {
  status: FurnaceSummary["status"];
  selected: boolean;
}) {
  const glowColor =
    status === "ALERT"
      ? "#ef4444"
      : status === "WATCH"
      ? "#f59e0b"
      : status === "STANDBY"
      ? "#64748b"
      : "#10b981";

  const shellStroke = selected
    ? "#fbbf24"
    : status === "ALERT"
    ? "#f87171"
    : status === "WATCH"
    ? "#f59e0b"
    : status === "OPTIMAL"
    ? "#34d399"
    : "#64748b";

  return (
    <svg
      className="furnace-svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      {/* Three vertical graphite electrodes */}
      <rect x="20" y="7" width="4" height="23" rx="2" fill="#94a3b8" />
      <rect x="30" y="5" width="4" height="25" rx="2" fill="#cbd5e1" />
      <rect x="40" y="7" width="4" height="23" rx="2" fill="#94a3b8" />

      {/* Top electrode busbar */}
      <rect x="16" y="12" width="32" height="3" rx="1.5" fill="#475569" />

      {/* Furnace roof & crucible shell */}
      <path
        d="M12 24H52L49 49C48.5 53.5 44.8 57 40.2 57H23.8C19.2 57 15.5 53.5 15 49L12 24Z"
        fill="#0b1220"
        stroke={shellStroke}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Molten bath glow inside furnace */}
      <path
        d="M17.5 39C22 36.5 26 41.5 32 39C38 36.5 42 41.5 46.5 39L45.4 48.2C45 51.3 42.4 53.5 39.3 53.5H24.7C21.6 53.5 19 51.3 18.6 48.2L17.5 39Z"
        fill={glowColor}
        fillOpacity={status === "STANDBY" ? 0.25 : 0.85}
      />

      {/* Electric arc sparks */}
      {status !== "STANDBY" && (
        <>
          <circle cx="22" cy="34" r="1.8" fill="#fde68a" />
          <circle cx="32" cy="33" r="2.2" fill="#fef3c7" />
          <circle cx="42" cy="34" r="1.8" fill="#fde68a" />
        </>
      )}
    </svg>
  );
}

export function FleetControlTower({
  locale,
  furnaces,
  loading,
  selectedIds,
  onSelect,
}: FleetControlTowerProps) {
  const t = MESSAGES[locale].fleet;

  const visibleFurnaces = VISIBLE_FURNACE_IDS.map((id) =>
    furnaces.find((f) => f.id === id)
  ).filter((f): f is FurnaceSummary => Boolean(f));

  if (loading && visibleFurnaces.length === 0) {
    return (
      <section className="furnace-selector-section">
        <div className="select-hint-bar">{t.loading}</div>
      </section>
    );
  }

  return (
    <section
      className="furnace-selector-section"
      aria-label={t.title}
    >
      <div className="furnace-logo-grid">
        {visibleFurnaces.map((f, index) => {
          const num = String(index + 1).padStart(2, "0");
          const isSelected = selectedIds.includes(f.id);
          const statusLabel = localizeStatus(f.status, locale);
          const chipClass =
            f.status === "ALERT"
              ? "pill-red"
              : f.status === "WATCH"
              ? "pill-amber"
              : f.status === "OPTIMAL"
              ? "pill-green"
              : "pill-muted";

          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={isSelected}
              aria-label={t.furnaceAria(num, statusLabel)}
              onClick={() => onSelect(f.id)}
              className={`furnace-logo-card status-${f.status} ${isSelected ? "selected" : ""}`}
            >
              <span className={`furnace-status-dot ${f.status}`} />
              <FurnaceLogoIcon status={f.status} selected={isSelected} />
              <span className="furnace-num-badge mono">{num}</span>
              <span className={`furnace-status-chip ${chipClass}`}>
                {statusLabel}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
