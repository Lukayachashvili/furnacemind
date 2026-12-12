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
  const moltenTop =
    status === "ALERT"
      ? "#fca5a5"
      : status === "WATCH"
      ? "#fde047"
      : status === "STANDBY"
      ? "#57534e"
      : "#ffd07b";

  const moltenBottom =
    status === "ALERT"
      ? "#dc2626"
      : status === "WATCH"
      ? "#ea580c"
      : status === "STANDBY"
      ? "#292524"
      : "#ff7b1c";

  const shellStroke = selected
    ? "#ffb84d"
    : status === "ALERT"
    ? "#f87171"
    : status === "WATCH"
    ? "#f59e0b"
    : status === "OPTIMAL"
    ? "#4ade80"
    : "#78716c";

  const isAlert = status === "ALERT";
  const isStandby = status === "STANDBY";
  const gradId = `bath-${status}`;

  return (
    <svg
      className="furnace-svg"
      viewBox="0 0 68 68"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="16" y1="38" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={moltenTop} />
          <stop offset="100%" stopColor={moltenBottom} />
        </linearGradient>
      </defs>

      {/* Overhead busbar & electrode clamps */}
      <rect x="16" y="12" width="36" height="3.2" rx="1.6" fill="#44403c" />

      {/* Three Søderberg graphite electrodes (Phase C asymmetrically lifted on ALERT) */}
      <rect x="21" y="6" width="4.4" height="26" rx="1.6" fill={isStandby ? "#57534e" : "#d6cfc4"} />
      <rect x="31.8" y="4.5" width="4.4" height="28.5" rx="1.6" fill={isStandby ? "#57534e" : "#f5efe6"} />
      <rect
        x="42.6"
        y={isAlert ? "4" : "6"}
        width="4.4"
        height={isAlert ? "20" : "26"}
        rx="1.6"
        fill={isAlert ? "#fca5a5" : isStandby ? "#57534e" : "#d6cfc4"}
      />

      {/* Refractory furnace vessel cutaway */}
      <path
        d="M11 24H57L53 51C52.4 55.6 48.5 59 43.9 59H24.1C19.5 59 15.6 55.6 15 51L11 24Z"
        fill="#0d0b09"
        stroke={shellStroke}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Tap-hole notch on right lower wall */}
      <path d="M53.5 47H58.5" stroke={shellStroke} strokeWidth="2.2" strokeLinecap="round" />

      {/* Slag + molten SiMn hearth layer */}
      <path
        d="M17.2 40.5C22.4 38 27.6 42.5 34 40C40.4 37.5 45.6 42.2 50.8 40.5L49.5 50.2C49.1 53.3 46.5 55.5 43.4 55.5H24.6C21.5 55.5 18.9 53.3 18.5 50.2L17.2 40.5Z"
        fill={`url(#${gradId})`}
        fillOpacity={isStandby ? 0.35 : 0.92}
      />

      {/* Electric arc glow beneath electrode tips */}
      {!isStandby && (
        <g className="furnace-arc-glow">
          <circle cx="23.2" cy="35" r="2.1" fill="#fde68a" />
          <circle cx="34" cy="35.5" r="2.5" fill="#ffffff" />
          <circle
            cx="44.8"
            cy={isAlert ? "28.5" : "35"}
            r={isAlert ? "3.2" : "2.1"}
            fill={isAlert ? "#ef4444" : "#fde68a"}
          />
          {isAlert && (
            <path
              d="M44.8 31.5L42.5 36.2L46.5 35.8L44.2 39.8"
              stroke="#fca5a5"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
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
