"use client";

import Link from "next/link";
import React, { useMemo, useState } from "react";
import { api, type Any } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { CARD, DetailsBtn, INPUT_STYLE, INSET, Loading, MONO, Pill, Row, S, Shell, dash, fx, n0, useData } from "@/lib/ui";

type OwnK = "rec" | "mnt" | "fur" | "una" | "ore";
const OWN: Record<string, { c: string; b: string; w: string; k: OwnK }> = {
  "Furnace condition": { c: "#fca5a5", b: "rgba(239, 68, 68, 0.16)", w: "Furnace condition", k: "fur" },
  Maintenance: { c: "#d4c9bc", b: "rgba(232, 212, 188, 0.12)", w: "Maintenance", k: "mnt" },
  "Operations · tapping practice": { c: "#d8b4fe", b: "rgba(192, 132, 252, 0.16)", w: "Operations · tapping practice", k: "una" },
  "Si margin · Advisor": { c: "#4ade80", b: "rgba(34, 197, 94, 0.15)", w: "Si margin · Advisor", k: "rec" },
  "Ore handling": { c: "#ffb84d", b: "rgba(255, 123, 28, 0.16)", w: "Ore handling", k: "ore" },
};
const pctile = (a: number[], p: number) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.round((p / 100) * (s.length - 1))))];
};

export default function AuditPage() {
  const { tr, tf, mon } = useT();
  const { data: A, err } = useData(() => api.audit());
  const [sel, setSel] = useState<number | null>(null);
  const [sd, setSd] = useState(false);
  const [trend, setTrend] = useState(false);
  const [period, setPeriod] = useState("all");
  const [price, setPrice] = useState<string | null>(null);
  const [basis, setBasis] = useState("actual");

  const calc = useMemo(() => {
    if (!A) return null;
    const P = A.periods[period];
    const pr = parseFloat(price ?? String(A.price_default_gel_per_mwh)) || A.price_default_gel_per_mwh;
    const ids: number[] = Object.keys(P.furnaces).map(Number);
    const tons = (f: number) => (basis === "actual" ? P.furnaces[f].tons_per_year_actual : P.furnaces[f].tons_per_year_full);
    const gel = (f: number, mwhT: number) => mwhT * tons(f) * pr;
    const gap = (f: number) => gel(f, P.furnaces[f].gap_mwh_per_t);
    const ver = (f: number) => {
      const v = A.twin_verified[String(f)];
      return v && v.real && v.grade_safe && v.saving_mwh_per_t > 0 ? gel(f, v.saving_mwh_per_t) : 0;
    };
    const G = A.driver_groups;
    const label = (key: string, f: number) => {
      const st = A.furnace_state[String(f)];
      if (key === "lining") return tf("Lining age, {m} months", { m: Math.round(st.days_since_relining / 30) });
      if (key === "electrode") return tr("Electrodes on manual");
      if (key === "moisture") {
        const dm = st.mean_moisture - A.fleet_state.mean_moisture;
        return tf("Wet ore, {d}% moisture", { d: `${dm >= 0 ? "+" : "−"}${Math.abs(dm).toFixed(1)}` });
      }
      if (key === "carryover") return tr("Previous tap carry-over");
      return tr("Furnace condition (equipment, crew)");
    };
    const drivers: Record<number, Any[]> = {};
    let recSum = 0; // the Si-margin part of the gap of above-median furnaces (twin-verified saving, capped at the gap)
    for (const f of ids) {
      const g = gap(f);
      if (g <= 0) {
        drivers[f] = [];
        continue;
      }
      const rec = Math.min(ver(f), g);
      recSum += rec;
      const raw = Object.entries(G)
        .filter(([k]) => k !== "recipe")
        .map(([k, v]: [string, Any]) => ({ key: k, owner: v.owner, gel: gel(f, v.mwh_per_t[String(f)]) }))
        .filter((d) => d.gel > 0);
      const sum = raw.reduce((a, d) => a + d.gel, 0);
      const scale = sum > 0 ? (g - rec) / sum : 0;
      const list = raw.map((d) => ({ label: label(d.key, f), gel: d.gel * scale, owner: d.owner }));
      drivers[f] = list.sort((a, b) => b.gel - a.gel);
    }
    const rows = ids.map((f) => ({ id: f, v: gap(f) })).sort((a, b) => b.v - a.v);
    const max = Math.max(...rows.map((r) => Math.abs(r.v)), 1);
    const own: Record<OwnK, number> = { rec: 0, mnt: 0, fur: 0, una: 0, ore: 0 };
    ids.forEach((f) => drivers[f].forEach((d) => (own[OWN[d.owner].k] += d.gel)));
    own.rec = recSum;
    const pos = rows.filter((r) => r.v > 0).reduce((a, r) => a + r.v, 0);
    const verList = ids.filter((f) => ver(f) > 0).map((f) => ({ f, gel: ver(f) }));
    const verTotal = verList.reduce((a, x) => a + x.gel, 0);
    const elecCost = ids.reduce((a, f) => a + P.furnaces[f].mean_mwh_per_t * tons(f) * pr, 0);
    const rp = A.recipe_potential;
    const potential = { lo: (elecCost * rp.lo_pct) / 100, hi: (elecCost * rp.hi_pct) / 100, loPct: rp.lo_pct, hiPct: rp.hi_pct };
    const nS = P.furnaces[ids[0]].gap_samples.length;
    const totS = Array.from({ length: nS }, (_, i) => ids.reduce((a, f) => a + Math.max(0, gel(f, P.furnaces[f].gap_samples[i])), 0));
    const range = (f: number) => [pctile(P.furnaces[f].gap_samples.map((x: number) => gel(f, x)), 2.5), pctile(P.furnaces[f].gap_samples.map((x: number) => gel(f, x)), 97.5)];
    const ratio = ids.reduce((a, f) => a + P.furnaces[f].tons_per_year_actual / P.furnaces[f].tons_per_year_full, 0) / ids.length;
    return { verList, verTotal, potential, P, pr, rows, max, own, pos, totRange: [pctile(totS, 2.5), pctile(totS, 97.5)], drivers, range, tons, ratio };
  }, [A, period, price, basis, tf, tr]);

  if (!A || !calc) return <Shell active="audit"><Loading err={err} what="audit" /></Shell>;
  const { P, pr, rows, max, own, pos, totRange, drivers, range, tons, verList, verTotal, potential } = calc;
  const sid = sel ?? rows[0].id;
  const M = (v: number) => "₾" + (Math.abs(v) / 1e6).toFixed(2).replace(/0$/, "") + "M";
  const fmt = (v: number) => (Math.abs(v) < 1 ? tr("median") : (v > 0 ? "+" : "−") + M(v));
  const v = rows.find((r) => r.id === sid)!.v;
  const d = drivers[sid] ?? [];
  const [lo, hi] = range(sid);
  const extra = v / (tons(sid) * pr);
  const small = Math.abs(v) < 0.05 * max;
  const top = d[0];
  const think =
    v > 0 && !small && top
      ? tf("Furnace {id} loses most to: {label} ({owner}).", { id: sid, label: top.label.toLowerCase(), owner: tr(top.owner).toLowerCase() }) +
        (top.owner === "Operations · tapping practice" ? " " + tr("This cause comes from how the previous tap was run and needs the operations team's look.") : "")
      : v > 0
      ? tr("A small gap, close to the median. Nothing urgent.")
      : v < 0
      ? tr("This furnace uses less electricity than the median under the same conditions. It is a good reference for the others.")
      : tr("No meaningful gap. Nothing to fix here.");
  const hasD = d.length > 0;
  const wk: (number | null)[] = A.trend.furnaces[String(sid)];
  const allv = [...wk.filter((x): x is number => x != null), ...A.trend.median];
  const t0 = Math.min(...allv) - 0.02,
    t1 = Math.max(...allv) + 0.02;
  const Y = (y: number) => (100 - ((y - t0) / (t1 - t0)) * 100).toFixed(1);
  const pts = wk.map((y, i) => (y == null ? null : `${Math.round((i / (wk.length - 1)) * 400)},${Y(y)}`)).filter(Boolean).join(" ");
  const medY = A.trend.median.reduce((a: number, b: number) => a + b, 0) / A.trend.median.length;
  const early = wk.slice(0, 6).filter((x): x is number => x != null),
    late = wk.slice(-6).filter((x): x is number => x != null);
  const slope = late.reduce((a, b) => a + b, 0) / late.length - early.reduce((a, b) => a + b, 0) / early.length;
  const medW: number[] = A.trend.median;
  const above = wk.reduce((a: number, y, i) => a + (y != null && y > medW[i] ? 1 : 0), 0);
  const weeksN = wk.filter((y) => y != null).length;
  const persistent = v > 0 && weeksN > 0 && above / weeksN >= 0.8;
  const note = tr(slope > 0.03 ? "rising" : slope < -0.03 ? "falling" : "stable");
  const rec = A.recovery,
    S2 = A.summary;
  const sizeRatio = rec.ratio.furnace_eff;
  const missing = (P.taps ? 100 * (A.periods[period].missing_ore_P_share ?? 0) : 0).toFixed(1);

  const label = (id: string, text: string, node: React.ReactNode) => (
    <div style={S("display:flex;flex-direction:column;gap:5px")}>
      <label htmlFor={id} style={S("font-size:12px;color:var(--muted)")}>
        {text}
      </label>
      {node}
    </div>
  );

  return (
    <Shell active="audit">
      <main style={S("max-width:1200px;margin:0 auto;padding:24px 24px 56px;display:flex;flex-direction:column;gap:28px")}>
        <div style={S("display:flex;flex-direction:column;gap:18px")}>
          <h1 style={S("margin:0;font-size:32px;font-weight:700;letter-spacing:-0.02em;color:var(--text)")}>{tr("Where the plant loses money")}</h1>
          <div style={S("display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px 16px")}>
            {label(
              "a_per",
              tr("Period"),
              <select id="a_per" value={period} onChange={(e) => setPeriod(e.target.value)} style={S(INPUT_STYLE)}>
                <option value="30">{tr("Last 30 days")}</option>
                <option value="90">{tr("Last 90 days")}</option>
                <option value="all">{tr("All data")}</option>
              </select>
            )}
            {label(
              "a_price",
              tr("Electricity price, ₾/MWh"),
              <input id="a_price" value={price ?? String(A.price_default_gel_per_mwh)} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" style={S(`${INPUT_STYLE};width:120px;${MONO}`)} />
            )}
            {label(
              "a_basis",
              tr("Production basis"),
              <select id="a_basis" value={basis} onChange={(e) => setBasis(e.target.value)} style={S(INPUT_STYLE)}>
                <option value="actual">{tf("Actual tons (~{p}% of full capacity)", { p: Math.round(100 * calc.ratio) })}</option>
                <option value="full">{tr("Full capacity")}</option>
              </select>
            )}
            <div style={S(`font-size:12px;color:var(--muted);${MONO};padding-bottom:10px`)}>
              {tf("{taps} taps · {m}% missing · {d}% downtime excluded", { taps: n0(P.taps), m: missing, d: A.downtime_pct ?? dash })}
            </div>
          </div>
          <div style={S("display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 18px")}>
            <div style={S(`font-size:48px;font-weight:700;letter-spacing:-0.03em;line-height:1;color:var(--amber-bright);${MONO}`)}>
              {M(pos)}
              <span style={S("font-size:18px;color:var(--muted);font-weight:400;font-family:var(--font-sans)")}> {tr("per year")}</span>
            </div>
            <div style={S("font-size:15px;color:var(--text-secondary)")}>{tf("above the median furnace · range {a}–{b} · conservative", { a: M(totRange[0]), b: M(totRange[1]) })}</div>
          </div>
          <div style={S("display:flex;flex-wrap:wrap;gap:12px")}>
            {(
              [
                ["Operations · tapping practice", own.una, "carried over from the previous tap"],
                ["Furnace condition", own.fur, "equipment, crew habits · inspect the furnace"],
                ["Maintenance", own.mnt, "linings, electrodes"],
                ["Si margin · Advisor", own.rec, "Advisor can act today"],
                ["Ore handling", own.ore, "stockpile moisture"],
              ] as [string, number, string][]
            )
              .filter(([, val]) => Math.abs(val) >= 5000)
              .sort((x, y) => y[1] - x[1])
              .map(([w, val, sub]) => (
                <div key={w} style={S(`flex:1 1 160px;min-width:0;${CARD};padding:16px 18px;display:flex;flex-direction:column;gap:8px`)}>
                  <span style={S(`align-self:flex-start;font-size:12px;font-weight:600;color:${OWN[w].c};background:${OWN[w].b};border:1px solid ${OWN[w].c}44;border-radius:999px;padding:4px 10px`)}>
                    {tr(w)}
                  </span>
                  <span style={S(`font-size:24px;font-weight:700;color:var(--text);${MONO}`)}>{M(val)}</span>
                  <span style={S("font-size:12px;color:var(--muted)")}>{tr(sub)}</span>
                </div>
              ))}
          </div>
          <section
            style={S(
              "background:linear-gradient(135deg, rgba(255, 123, 28, 0.1) 0%, rgba(22, 18, 15, 0.98) 55%, rgba(192, 132, 252, 0.08) 100%);border:1px solid rgba(255, 184, 77, 0.28);border-radius:14px;box-shadow:var(--shadow-card);padding:20px 24px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px 32px"
            )}
          >
            <div style={S("display:flex;flex-direction:column;gap:12px;min-width:0")}>
              <div style={S("font-size:16px;font-weight:600;color:var(--text)")}>{tr("Recipe saving, all furnaces")}</div>
              <div style={S("display:flex;flex-wrap:wrap;gap:12px 40px")}>
                <div style={S("display:flex;flex-direction:column;gap:4px")}>
                  <span style={S("align-self:flex-start")}>
                    <Pill c="#4ade80" b="rgba(34, 197, 94, 0.15)">
                      {tr("Verified")}
                    </Pill>
                  </span>
                  <span style={S(`font-size:24px;font-weight:700;color:var(--text);${MONO}`)}>
                    {M(verTotal)} <span style={S("font-size:13px;color:var(--muted);font-weight:400;font-family:var(--font-sans)")}>{tr("per year")}</span>
                  </span>
                  <span style={S("font-size:12px;color:var(--muted)")}>{tf("twin-verified Si-target savings, furnaces {l}", { l: verList.map((x) => x.f).join(", ") || dash })}</span>
                </div>
                <div style={S("display:flex;flex-direction:column;gap:4px")}>
                  <span style={S("align-self:flex-start")}>
                    <Pill c="#ffb84d" b="rgba(255, 123, 28, 0.16)">
                      {tr("Potential")}
                    </Pill>
                  </span>
                  <span style={S(`font-size:24px;font-weight:700;color:var(--text);${MONO}`)}>
                    {M(potential.lo)}–{M(potential.hi)}{" "}
                    <span style={S("font-size:13px;color:var(--muted);font-weight:400;font-family:var(--font-sans)")}>{tr("per year")}</span>
                  </span>
                  <span style={S("font-size:12px;color:var(--muted)")}>
                    {tf("{a}–{b}% of plant electricity cost · estimate until each furnace passes twin check", { a: potential.loPct, b: potential.hiPct })}
                  </span>
                </div>
              </div>
            </div>
            <Link
              href="/advisor"
              className="fm-btn-primary"
              style={S("display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:10px;font-size:14px;font-weight:700")}
            >
              {tr("Open Advisor")}
            </Link>
          </section>
        </div>
        <div style={S("display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start")}>
          <section style={S(`flex:1 1 440px;min-width:0;${CARD};padding:24px;display:flex;flex-direction:column;gap:14px`)}>
            <div style={S("display:flex;justify-content:space-between;align-items:baseline;gap:12px")}>
              <h2 style={S("margin:0;font-size:16px;font-weight:600;color:var(--text)")}>{tr("Furnaces vs median, same ore and recipe")}</h2>
              <span style={S("font-size:12px;color:var(--muted)")}>{tr("₾ / year")}</span>
            </div>
            <div style={S("display:flex;flex-direction:column;gap:4px")}>
              {rows.map((r) => {
                const on = r.id === sid,
                  w = (Math.abs(r.v) / max) * 50;
                return (
                  <button
                    type="button"
                    key={r.id}
                    onClick={() => setSel(r.id)}
                    style={S(
                      `display:grid;grid-template-columns:96px minmax(0,1fr) 74px;align-items:center;gap:12px;min-height:40px;font:inherit;font-size:14px;color:var(--text);background:${
                        on ? "rgba(255, 123, 28, 0.14)" : "transparent"
                      };border:1px solid ${on ? "rgba(255, 184, 77, 0.55)" : "transparent"};border-radius:10px;padding:0 12px;cursor:pointer;text-align:left;transition:background 0.15s ease`
                    )}
                  >
                    <span style={{ fontWeight: on ? 600 : 400, color: on ? "#ffd07b" : "var(--text)" }}>
                      {tr("Furnace")} {r.id}
                    </span>
                    <span style={S("position:relative;height:10px;background:var(--surface-inset);border:1px solid var(--border);border-radius:5px")}>
                      <span style={S("position:absolute;left:50%;top:-4px;width:1px;height:16px;background:var(--border-strong)")} />
                      <span
                        style={{
                          ...S("position:absolute;top:0;height:8px;border-radius:4px"),
                          left: r.v >= 0 ? "50%" : `${50 - w}%`,
                          width: `${Math.max(w, Math.abs(r.v) < 1 ? 0 : 1)}%`,
                          background: r.v > 0 ? "linear-gradient(90deg, #ff7b1c, #ffb84d)" : "#4ade80",
                        }}
                      />
                    </span>
                    <span style={S(`text-align:right;${MONO};font-size:13px;color:${r.v > 0 ? "var(--amber-bright)" : r.v < 0 ? "var(--green-bright)" : "var(--muted)"}`)}>
                      {fmt(r.v)}
                    </span>
                  </button>
                );
              })}
            </div>
            <div style={S("display:flex;justify-content:space-between;font-size:12px;color:var(--muted);padding:0 12px")}>
              <span>{tr("uses less than median")}</span>
              <span>{tr("uses more")}</span>
            </div>
          </section>
          <aside style={S(`flex:1 1 440px;min-width:0;${CARD};padding:24px;display:flex;flex-direction:column;gap:18px`)}>
            <div style={S("display:flex;flex-direction:column;gap:4px")}>
              <div style={S("font-size:13px;color:var(--amber-bright);font-weight:600")}>
                {tr("Furnace")} {sid}
              </div>
              <div style={S("font-size:28px;font-weight:700;letter-spacing:-0.02em;color:var(--text)")}>
                {v > 0 ? tf("{m} per year above median", { m: M(v) }) : v < 0 ? tr("Better than median") : tr("At the median")}
              </div>
              <div style={S(`font-size:14px;color:var(--muted);${MONO}`)}>
                {v > 0 ? tf("range {a}–{b} · ≈ {x} MWh/t extra · {t} t/year", { a: M(lo), b: M(hi), x: extra.toFixed(2), t: n0(tons(sid)) }) : tr("No loss to recover here")}
              </div>
            </div>
            {v > 0 && weeksN > 0 && (
              <div
                style={S(
                  `font-size:13px;line-height:1.5;color:${persistent ? "#fca5a5" : "var(--text-secondary)"};${
                    persistent ? "background:rgba(239, 68, 68, 0.14);border:1px solid rgba(248, 113, 113, 0.35);border-radius:10px;padding:10px 14px" : ""
                  }`
                )}
              >
                {tf("Above the plant median in {a} of {b} weeks.", { a: above, b: weeksN })}
                {persistent ? " " + tr("A gap that lasts every week points to the furnace itself, not to one ore batch or recipe. Inspect it.") : ""}
              </div>
            )}
            <button
              type="button"
              onClick={() => setTrend(!trend)}
              style={S("align-self:flex-start;min-height:36px;font:inherit;font-size:13px;font-weight:500;color:var(--amber-bright);background:none;border:none;padding:0;cursor:pointer;text-decoration:underline;text-underline-offset:3px")}
            >
              {trend ? tr("Hide trend") : tr("Show trend over time")}
            </button>
            {trend && (
              <div style={S("display:flex;flex-direction:column;gap:6px")}>
                <div style={S("display:flex;justify-content:space-between;font-size:12px;color:var(--muted)")}>
                  <span>{tr("MWh/t per week")}</span>
                  <span>{note}</span>
                </div>
                <svg
                  width="100%"
                  height="100"
                  viewBox="0 0 400 100"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Energy per ton by week against the plant median"
                  style={{ borderRadius: 8, border: "1px solid rgba(232, 212, 188, 0.14)" }}
                >
                  <rect x="0" y="0" width="400" height="100" fill="#0d0b09" />
                  <line x1="0" y1={Y(medY)} x2="400" y2={Y(medY)} stroke="#9a8f82" strokeWidth="1.5" strokeDasharray="5 4" />
                  <polyline points={pts} fill="none" stroke="#ffb84d" strokeWidth="2.2" />
                </svg>
                <div style={S("display:flex;gap:16px;font-size:12px;color:var(--muted)")}>
                  <span>
                    <span style={{ color: "#ffb84d" }}>—</span> {tr("— this furnace").replace(/^—\s*/, "")}
                  </span>
                  <span>{tr("- - plant median")}</span>
                </div>
              </div>
            )}
            {hasD ? (
              <>
                <div style={S("display:flex;flex-direction:column")}>
                  <div style={S("display:grid;grid-template-columns:minmax(0,1fr) 72px 136px;gap:12px;font-size:12px;color:var(--muted);padding-bottom:8px;border-bottom:1px solid var(--border)")}>
                    <span>{tr("Why")}</span>
                    <span style={{ textAlign: "right" }}>{tr("₾ / year")}</span>
                    <span>{tr("Who fixes it")}</span>
                  </div>
                  {d.slice(0, 3).map((x: Any) => (
                    <div
                      key={x.label}
                      style={S("display:grid;grid-template-columns:minmax(0,1fr) 72px 136px;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid var(--border);font-size:14px")}
                    >
                      <span style={{ color: "var(--text)" }}>{x.label}</span>
                      <span style={S(`text-align:right;${MONO};color:var(--text)`)}>{M(x.gel)}</span>
                      <span>
                        <span
                          style={S(
                            `display:inline-block;font-size:11.5px;font-weight:600;color:${OWN[x.owner].c};background:${OWN[x.owner].b};border:1px solid ${OWN[x.owner].c}44;border-radius:999px;padding:4px 10px;white-space:nowrap`
                          )}
                        >
                          {tr(x.owner)}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
                <div style={S(`${INSET};padding:16px;display:flex;flex-direction:column;gap:6px`)}>
                  <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright)")}>{tr("What we think")}</div>
                  <div style={S("font-size:14px;color:var(--text-secondary);line-height:1.55")}>{think}</div>
                </div>
              </>
            ) : (
              <div style={S("font-size:15px;color:var(--text-secondary);line-height:1.55")}>{think}</div>
            )}
            <div style={S("font-size:12px;color:var(--muted);line-height:1.5")}>{tr("Causes are found in the data and must be confirmed by the plant's engineers.")}</div>
          </aside>
        </div>
        <div style={S("display:flex;flex-direction:column;gap:16px")}>
          <DetailsBtn open={sd} onClick={() => setSd(!sd)} />
          {sd && (
            <div style={S(`${CARD};padding:24px;display:flex;flex-wrap:wrap;gap:32px`)}>
              <div style={S("flex:1 1 300px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("Data")}</div>
                <Row k={tr("Taps analysed")} v={n0(S2.rows_clean)} />
                <Row k={tr("Furnaces")} v={A.header.furnaces} />
                <Row k={tr("Period")} v={`${mon(A.header.period[0])} – ${mon(A.header.period[1])}`} />
                <Row k={tr("Test data from")} v={mon(S2.split)} />
                <Row k={tr("Electricity price")} v={tf("₾{p} / MWh", { p: pr })} />
              </div>
              <div style={S("flex:1 1 300px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("Model accuracy (MWh/t error)")}</div>
                <Row k={tr("Textbook formula")} v={fx(S2.mae["grey-box textbook"], 3)} />
                <Row k={tr("Per-furnace average")} v={fx(S2.mae["per-furnace average"], 3)} />
                <Row k="FurnaceMind" v={fx(S2.mae["advisor: XGB on textbook residual"], 3)} />
                <Row k={tr("Prediction band coverage")} v={`${Math.round(100 * S2.coverage.mwh)}%`} />
              </div>
              <div style={S("flex:1 1 300px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("How ₾ is calculated")}</div>
                <Row k={tr("Extra MWh/t vs median")} v={tr("× yearly tons")} />
                <Row k={tr("× electricity price")} v={tr("= ₾ / year")} />
                <Row k={tr("Ranking in blind test")} v={tr(rec.model_worst3 && rec.model_worst3 === rec.true_worst3 ? "correct" : "partly correct")} />
                <Row k={tr("Size in blind test")} v={sizeRatio != null ? tf("{r}× of true · conservative", { r: sizeRatio.toFixed(2) }) : dash} />
                <Row k={tr("Driver split")} v={tr("model shares scaled to the gap")} />
              </div>
            </div>
          )}
        </div>
      </main>
    </Shell>
  );
}
