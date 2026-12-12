"use client";

import React from "react";
import { FurnaceMindLogo } from "@/components/FurnaceMindLogo";
import { MESSAGES, type DashboardTab, type Locale } from "@/lib/i18n";

interface TopBarProps {
  locale: Locale;
  onLocaleChange: (next: Locale) => void;
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  error: string | null;
  onRetry: () => void;
}

export function TopBar({
  locale,
  onLocaleChange,
  activeTab,
  onTabChange,
  error,
  onRetry,
}: TopBarProps) {
  const t = MESSAGES[locale];

  return (
    <>
      <div className="topbar-wrap">
        <header className="topbar">
          <div className="brand">
            <FurnaceMindLogo size={40} />
            <div className="brand-wordmark">
              <h1>
                <span className="brand-word-light">FURNACE</span>
                <span className="brand-word-molten">MIND</span>
              </h1>
              <span className="brand-tag mono">SiMn · AI</span>
            </div>
          </div>

          <nav className="tab-bar" role="tablist" aria-label={t.header.navLabel}>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "furnaces"}
              className={`tab-btn ${activeTab === "furnaces" ? "active" : ""}`}
              onClick={() => onTabChange("furnaces")}
            >
              {t.header.tabFurnaces}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "dispatch"}
              className={`tab-btn ${activeTab === "dispatch" ? "active" : ""}`}
              onClick={() => onTabChange("dispatch")}
            >
              {t.header.tabDispatch}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "simulator"}
              className={`tab-btn ${activeTab === "simulator" ? "active" : ""}`}
              onClick={() => onTabChange("simulator")}
            >
              {t.header.tabSimulator}
            </button>
          </nav>

          <div className="topbar-controls">
            <span className="live-pill">
              <span className="dot-live" />
              {t.header.live}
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

      {error && (
        <div className="banner-error" role="alert">
          <span>
            {t.banner.errorPrefix} {error}
          </span>
          <button type="button" className="btn" onClick={onRetry}>
            {t.banner.retryNow}
          </button>
        </div>
      )}
    </>
  );
}
