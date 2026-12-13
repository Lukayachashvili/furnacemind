"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { FurnaceMindLogo } from "@/components/FurnaceMindLogo";
import { api, type Any } from "./api";
import { useT } from "./i18n";

/** Parse a CSS declaration string into a React style object. */
export function S(css: string): React.CSSProperties {
  const o: Record<string, string> = {};
  for (const part of css.split(";")) {
    const i = part.indexOf(":");
    if (i < 0) continue;
    const k = part.slice(0, i).trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    o[k] = part.slice(i + 1).trim();
  }
  return o as React.CSSProperties;
}

export const MONO = "font-family:var(--font-mono);font-variant-numeric:tabular-nums";
export const CARD =
  "background:linear-gradient(180deg, rgba(22, 18, 15, 0.96) 0%, rgba(15, 12, 10, 0.98) 100%);border:1px solid var(--border);border-radius:14px;box-shadow:var(--shadow-card)";
export const INSET = "background:var(--surface-inset);border:1px solid var(--border);border-radius:10px";
export const INPUT_STYLE =
  "min-height:40px;font:inherit;font-size:14px;color:var(--text);background:var(--surface-inset);border:1px solid var(--border-strong);border-radius:8px;padding:0 10px";
export const dash = "—";
export const n0 = (x: number | null | undefined) => (x == null || Number.isNaN(x) ? dash : Math.round(x).toLocaleString("en-US"));
export const fx = (x: number | null | undefined, d: number) => (x == null || Number.isNaN(x) ? dash : x.toFixed(d));

export function useData<T = Any>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    loader().then(setData).catch((e) => setErr(String(e.message || e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { data, err };
}

function ShellInner({ active, children }: { active: "audit" | "advisor" | "twin"; children: React.ReactNode }) {
  const { data } = useData(() => api.advisorMeta());
  const { tr, tf, mon, loc, setLoc } = useT();
  const h = data?.header;
  const pill = h
    ? tf("Simulated data · {taps} taps · {a} – {b}", { taps: n0(h.rows), a: mon(h.period[0]), b: mon(h.period[1]) })
    : tr("Simulated data");
  const tab = (id: string, href: string, label: string) => (
    <Link href={href} className={`tab-btn ${active === id ? "active" : ""}`}>
      {tr(label)}
    </Link>
  );
  const lb = (l: "en" | "ka", text: string) => (
    <button
      type="button"
      onClick={() => setLoc(l)}
      aria-pressed={loc === l}
      className={`lang-btn ${loc === l ? "active" : ""}`}
    >
      {text}
    </button>
  );
  return (
    <div style={S("min-height:100vh;box-sizing:border-box;font-family:var(--font-sans);color:var(--text)")}>
      <div className="topbar-wrap">
        <header className="topbar">
          <Link href="/" className="brand">
            <FurnaceMindLogo size={40} />
            <div className="brand-wordmark">
              <div className="brand-title">
                <span className="brand-word-light">FURNACE</span>
                <span className="brand-word-molten">MIND</span>
              </div>
              <span className="brand-tag mono">SiMn · AI</span>
            </div>
          </Link>
          <nav className="tab-bar" aria-label="Primary">
            {tab("audit", "/", "Audit")}
            {tab("advisor", "/advisor", "Advisor")}
            {tab("twin", "/twin", "Twin check")}
          </nav>
          <div className="topbar-controls">
            <div className="data-pill mono" title={pill}>
              {pill}
            </div>
            <div role="group" aria-label="Language" className="lang-switch">
              {lb("en", "EN")}
              {lb("ka", "ქარ")}
            </div>
          </div>
        </header>
      </div>
      {children}
    </div>
  );
}

export const Shell = ShellInner;

export function Loading({ err, what }: { err: string | null; what: string }) {
  const { tf, tr } = useT();
  return (
    <main style={S("max-width:1200px;margin:0 auto;padding:40px 24px;font-size:15px;color:var(--muted)")}>
      <div style={S(`${CARD};padding:28px;color:${err ? "var(--red-bright)" : "var(--text-secondary)"}`)}>
        {err ? tf("Could not load {what}: {err}", { what: tr(what), err }) : tf("Loading {what}…", { what: tr(what) })}
      </div>
    </main>
  );
}

export function Row({ k, v, pad = 10 }: { k: React.ReactNode; v: React.ReactNode; pad?: number }) {
  return (
    <div style={S(`display:flex;justify-content:space-between;gap:16px;padding:${pad}px 0;border-bottom:1px solid var(--border);font-size:14px`)}>
      <span style={S("color:var(--muted)")}>{k}</span>
      <span style={S(`${MONO};text-align:right;color:var(--text)`)}>{v}</span>
    </div>
  );
}

export function DetailsBtn({ open, onClick }: { open: boolean; onClick: () => void }) {
  const { tr } = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      className="fm-btn-secondary"
      style={S("align-self:flex-start;min-height:44px;font:inherit;font-size:14px;font-weight:500;border-radius:10px;cursor:pointer;padding:0 18px")}
    >
      {open ? tr("Hide details") : tr("Show all data")}
    </button>
  );
}

export function Pill({ c, b, children }: { c: string; b: string; children: React.ReactNode }) {
  return (
    <span
      style={S(
        `display:inline-block;font-size:12px;font-weight:600;color:${c};background:${b};border:1px solid ${c}44;border-radius:999px;padding:4px 11px`
      )}
    >
      {children}
    </span>
  );
}
