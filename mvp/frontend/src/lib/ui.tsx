"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { api, type Any } from "./api";
import { useT } from "./i18n";

/** Parse a CSS declaration string (copied from the design files) into a React style object. */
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

export const MONO = "font-family:'JetBrains Mono',monospace";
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
  const pill = h ? tf("Simulated data · {taps} taps · {a} – {b}", { taps: n0(h.rows), a: mon(h.period[0]), b: mon(h.period[1]) }) : tr("Simulated data");
  const tab = (id: string, href: string, label: string) => (
    <Link href={href} style={S(`padding:8px 14px;border-radius:8px;${active === id ? "background:#F1F0EE;font-weight:500" : "color:#6B6B6B"}`)}>{tr(label)}</Link>
  );
  const lb = (l: "en" | "ka", text: string) => (
    <button onClick={() => setLoc(l)} aria-pressed={loc === l} style={S(`min-height:32px;padding:0 10px;font:inherit;font-size:13px;border:none;border-radius:6px;cursor:pointer;${loc === l ? "background:#F1F0EE;color:#18181B;font-weight:600" : "background:none;color:#6B6B6B"}`)}>{text}</button>
  );
  return (
    <div style={S("min-height:900px;box-sizing:border-box;font-family:Inter,'Noto Sans Georgian',system-ui,sans-serif;color:#18181B;background:#FAFAF9")}>
      <header style={S("display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;padding:20px 40px;border-bottom:1px solid #E7E5E4;background:#FFFFFF")}>
        <div style={S("display:flex;align-items:center;gap:12px")}>
          <div style={S("width:28px;height:28px;border-radius:7px;background:#18181B;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600")}>FM</div>
          <div style={S("font-size:16px;font-weight:600")}>FurnaceMind</div>
          <div style={S("font-size:14px;color:#6B6B6B")}>{tr("Zestafoni Ferroalloy Plant")}</div>
        </div>
        <nav style={S("display:flex;gap:4px;font-size:14px")}>
          {tab("audit", "/", "Audit")}
          {tab("advisor", "/advisor", "Advisor")}
          {tab("twin", "/twin", "Twin check")}
        </nav>
        <div style={S("display:flex;align-items:center;gap:12px;flex-wrap:wrap")}>
          <div role="group" aria-label="Language" style={S("display:flex;gap:2px;border:1px solid #E7E5E4;border-radius:8px;padding:2px")}>{lb("en", "EN")}{lb("ka", "ქარ")}</div>
          <div style={S("font-size:12px;color:#6B6B6B;border:1px solid #E7E5E4;border-radius:999px;padding:6px 12px")}>{pill}</div>
        </div>
      </header>
      {children}
    </div>
  );
}

export const Shell = ShellInner;

export function Loading({ err, what }: { err: string | null; what: string }) {
  const { tf, tr } = useT();
  return (
    <main style={S("max-width:1200px;margin:0 auto;padding:40px;font-size:15px;color:#6B6B6B")}>
      {err ? tf("Could not load {what}: {err}", { what: tr(what), err }) : tf("Loading {what}…", { what: tr(what) })}
    </main>
  );
}

export function Row({ k, v, pad = 10 }: { k: React.ReactNode; v: React.ReactNode; pad?: number }) {
  return (
    <div style={S(`display:flex;justify-content:space-between;gap:16px;padding:${pad}px 0;border-bottom:1px solid #EFEDEA;font-size:14px`)}>
      <span style={S("color:#6B6B6B")}>{k}</span>
      <span style={S(`${MONO};text-align:right`)}>{v}</span>
    </div>
  );
}

export function DetailsBtn({ open, onClick }: { open: boolean; onClick: () => void }) {
  const { tr } = useT();
  return (
    <button onClick={onClick} style={S("align-self:flex-start;min-height:44px;font:inherit;font-size:14px;font-weight:500;color:#18181B;background:#FFFFFF;border:1px solid #D6D3D1;border-radius:8px;cursor:pointer;padding:0 16px")}>
      {open ? tr("Hide details") : tr("Show all data")}
    </button>
  );
}

export function Pill({ c, b, children }: { c: string; b: string; children: React.ReactNode }) {
  return <span style={S(`display:inline-block;font-size:12px;font-weight:500;color:${c};background:${b};border-radius:999px;padding:4px 10px`)}>{children}</span>;
}
