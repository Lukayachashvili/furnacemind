"use client";

import React from "react";
import { MESSAGES, type Locale } from "@/lib/i18n";
import type { RoiResponse } from "@/lib/types";

interface RoiStripProps {
  locale: Locale;
  roi: RoiResponse | null;
}

function localizeRange(raw: string, locale: Locale): string {
  if (locale !== "ka") return raw;
  return raw
    .replace("mln kWh/yr", "მლნ კვტ·სთ/წ")
    .replace("/kWh", "/კვტ·სთ")
    .replace("/yr", "/წ");
}

export function RoiStrip({ locale, roi }: RoiStripProps) {
  const t = MESSAGES[locale].roi;

  return (
    <section className="roi-strip" aria-label={t.ariaLabel}>
      <div className="kpi-card accent-bar-cyan">
        <div className="kpi-label">{t.energySavedLabel}</div>
        <div className="kpi-value accent-cyan mono">
          {roi
            ? `${(roi.annual_saved_kwh / 1_000_000).toFixed(1)} ${t.mlnKwhUnit}`
            : "—"}
        </div>
        <div className="kpi-sub">
          {roi
            ? `${roi.target_energy_saving_pct_range} ${t.targetSuffix} (${localizeRange(roi.annual_saved_kwh_range, locale)})`
            : t.loading}
        </div>
      </div>

      <div className="kpi-card accent-bar-green">
        <div className="kpi-label">{t.energyValueLabel}</div>
        <div className="kpi-value accent-green mono">
          {roi ? localizeRange(roi.annual_energy_saving_usd_range, locale) : "—"}
        </div>
        <div className="kpi-sub">
          {roi
            ? `${t.tariffAtPrefix} ${localizeRange(roi.weighted_tariff_usd_kwh_range, locale)} · ${t.paybackPrefix} ~${roi.estimated_payback_months} ${t.monthsShort}`
            : t.loading}
        </div>
      </div>

      <div className="kpi-card accent-bar-amber">
        <div className="kpi-label">{t.mnRecoveryLabel}</div>
        <div className="kpi-value accent-amber mono">{t.mnRecoveryValue}</div>
        <div className="kpi-sub">{t.mnRecoverySub}</div>
      </div>

      <div className="kpi-card accent-bar-slate">
        <div className="kpi-label">{t.co2AvoidedLabel}</div>
        <div className="kpi-value mono">
          {roi
            ? `${roi.annual_co2_avoided_tons.toLocaleString()} ${t.co2Unit}`
            : "—"}
        </div>
        <div className="kpi-sub">{roi ? t.commercialSummary : t.loading}</div>
      </div>
    </section>
  );
}
