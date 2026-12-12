"use client";

import React from "react";
import { MESSAGES, type Locale } from "@/lib/i18n";
import type {
  FurnaceListResponse,
  HealthResponse,
  ModelMetricsResponse,
} from "@/lib/types";

interface TopBarProps {
  locale: Locale;
  onLocaleChange: (next: Locale) => void;
  lastUpdated: string;
  fleet: FurnaceListResponse | null;
  metrics: ModelMetricsResponse | null;
  health: HealthResponse | null;
  error: string | null;
  onRetry: () => void;
}

export function TopBar({
  locale,
  onLocaleChange,
  lastUpdated,
  fleet,
  metrics,
  health,
  error,
  onRetry,
}: TopBarProps) {
  const t = MESSAGES[locale];

  return (
    <>
      <div className="topbar-wrap">
        <header className="topbar">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              FM
            </div>
            <div>
              <h1>{t.header.title}</h1>
              <p>{t.header.subtitle}</p>
            </div>
          </div>

          <nav className="nav-links" aria-label="Dashboard sections">
            <a className="nav-link" href="#fleet">
              {t.header.navFleet}
            </a>
            <a className="nav-link" href="#deep-dive">
              {t.header.navDeepDive}
            </a>
            <a className="nav-link" href="#dispatch">
              {t.header.navDispatch}
            </a>
            <a className="nav-link" href="#what-if">
              {t.header.navWhatIf}
            </a>
          </nav>

          <div className="topbar-controls">
            <span className="pill pill-green mono">
              <span className="dot-live" />
              {t.header.livePoll}
              {lastUpdated ? ` · ${lastUpdated}` : ""}
            </span>

            <div
              className="lang-switch"
              role="group"
              aria-label={t.header.languageLabel}
            >
              <button
                type="button"
                className={`lang-btn ${locale === "en" ? "active" : ""}`}
                aria-pressed={locale === "en"}
                onClick={() => onLocaleChange("en")}
              >
                EN
              </button>
              <button
                type="button"
                className={`lang-btn ${locale === "ka" ? "active" : ""}`}
                aria-pressed={locale === "ka"}
                onClick={() => onLocaleChange("ka")}
              >
                ქარ
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* Compact System & Model Telemetry Strip */}
      <div className="system-strip">
        <div className="badges">
          <span className="pill pill-cyan">
            {fleet
              ? t.system.installedActive(fleet.installed_count, fleet.operating_count)
              : t.system.furnacesFallback}
          </span>
          <span className="pill">{t.system.readOnlyBadge}</span>
        </div>

        <div className="badges">
          {metrics && (
            <span className="pill mono">
              {t.system.mlPrefix}: {metrics.ml_backend} · {t.system.secMae}{" "}
              {metrics.sec_model.mae} {t.fleet.kwhTUnit} (R² {metrics.sec_model.r2})
            </span>
          )}
          {health && (
            <span className="pill pill-amber mono">
              {t.system.dispatchPrefix}: {health.dispatch_solver}
            </span>
          )}
        </div>
      </div>

      {/* Disclosure / Error Banner */}
      {error ? (
        <div className="banner banner-error" role="alert">
          <span>
            {t.banner.errorPrefix} {error}. {t.banner.errorHint}
          </span>
          <button type="button" className="btn" onClick={onRetry}>
            {t.banner.retryNow}
          </button>
        </div>
      ) : (
        <div className="banner">
          <span>
            <strong>{t.banner.disclosureTitle}</strong> {t.banner.disclosureBody}
          </span>
          <span className="mono">{t.banner.co2Factor}</span>
        </div>
      )}
    </>
  );
}
