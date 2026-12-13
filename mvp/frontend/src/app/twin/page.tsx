"use client";

import React, { useEffect, useRef, useState } from "react";
import { api, type Any } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { DetailsBtn, Loading, MONO, Pill, Row, S, Shell, dash, fx, n0, useData } from "@/lib/ui";

const GRID = "display:grid;grid-template-columns:minmax(0,1fr) 100px 100px;gap:10px;padding:9px 0;border-bottom:1px solid #EFEDEA;font-size:14px";
const GHEAD = "display:grid;grid-template-columns:minmax(0,1fr) 100px 100px;gap:10px;padding:9px 0;border-bottom:1px solid #EFEDEA;font-size:12px;color:#6B6B6B";

function Side({ title, target, arm, n, run, tr, tf }: { title: string; target: number; arm: Any; n: number; run: boolean; tr: (s: string) => string; tf: (s: string, p?: Record<string, string | number>) => string }) {
  const sum = (a: number[]) => a.slice(0, n).reduce((x, y) => x + y, 0);
  const mwh = sum(arm.mwh), tons = sum(arm.metal_t), perT = tons > 0 ? mwh / tons : 0;   // per tonne = total MWh / total metal tonnes
  const inSpec = (arm.in_spec as boolean[]).slice(0, n).filter(Boolean).length;
  const shown: number[] = arm.metal_Si.slice(Math.max(0, n - 40), Math.max(n, 1));
  const pts = shown.map((v, i) => `${Math.round((i / 39) * 400)},${Math.max(2, Math.min(54, 56 - ((v - 16) / 3) * 56)).toFixed(1)}`).join(" ") || "0,28";
  const low = arm.metal_Si.slice(0, n).filter((v: number) => v < 16).length;
  const phase = n % 8, fill = 30 + phase * 8;
  return { mwh, tons, perT, low, jsx: () => (
    <div style={S("flex:1 1 440px;min-width:0;background:#FFFFFF;border:1px solid #E7E5E4;border-radius:12px;padding:20px;display:flex;flex-direction:column;gap:14px")}>
      <div style={S("display:flex;justify-content:space-between;align-items:baseline;gap:12px")}><div style={S("font-size:17px;font-weight:600")}>{title}</div><div style={S(`font-size:13px;color:#6B6B6B;${MONO}`)}>{tf("Si target {x}%", { x: fx(target, 2) })}</div></div>
      <div style={S("display:flex;align-items:center;gap:18px")}>
        <svg width="150" height="110" viewBox="0 0 260 190" aria-hidden="true" style={{ flex: "none" }}>
          <rect x="70" y="14" width="14" height="70" rx="2" fill="#57534E" /><rect x="123" y="14" width="14" height="70" rx="2" fill="#57534E" /><rect x="176" y="14" width="14" height="70" rx="2" fill="#57534E" />
          <path d="M40 60 L220 60 L210 160 Q130 176 50 160 Z" fill="#F5F4F2" stroke="#18181B" strokeWidth="3" />
          <rect x="52" y={150 - fill} width="156" height={fill} fill="#D6D3D1" />
          <ellipse cx="130" cy="140" rx="70" ry="12" fill={run ? "#F4C27A" : "#EADFD0"} />
          <path d="M210 140 L240 152" stroke="#18181B" strokeWidth="3" /><rect x="236" y="152" width="8" height={run && phase < 2 ? 24 : 0} fill="#E0892B" />
        </svg>
        <div style={S("flex:1;min-width:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px")}>
          {[[tr("Metal, t"), n0(tons)], [tr("MWh/t"), fx(perT, 3)], [tr("MWh"), n0(mwh)]].map(([k, v]) => (
            <div key={k} style={S("display:flex;flex-direction:column;gap:2px")}><span style={S("font-size:12px;color:#6B6B6B")}>{k}</span><span style={S(`font-size:20px;font-weight:600;${MONO}`)}>{v}</span></div>
          ))}
        </div>
      </div>
      <div style={S("display:flex;flex-direction:column;gap:6px")}>
        <div style={S("display:flex;justify-content:space-between;font-size:12px;color:#6B6B6B")}><span>{tr("Si per tap · spec 16–19%")}</span><span>{tf("below 16%: {a} of {b}", { a: low, b: n })} · {tf("in spec: {a} of {b}", { a: inSpec, b: n })}</span></div>
        <svg width="100%" height="56" viewBox="0 0 400 56" preserveAspectRatio="none" role="img" aria-label="Silicon per tap inside the spec band">
          <rect x="0" y="0" width="400" height="56" fill="#E8F1EE" /><line x1="0" y1="56" x2="400" y2="56" stroke="#9B2C24" strokeWidth="2" />
          <polyline points={pts} fill="none" stroke="#18181B" strokeWidth="1.5" />
        </svg>
      </div>
    </div>) };
}

export default function TwinPage() {
  const { tr, tf } = useT();
  const { data: T, err } = useData(() => api.twin());
  const [n, setN] = useState(0);
  const [run, setRun] = useState(false);
  const [sd, setSd] = useState(false);
  const t = useRef<ReturnType<typeof setInterval> | null>(null);
  const N = T?.race.taps ?? 500;
  const start = (from: number) => {
    if (t.current) clearInterval(t.current);
    let k = from >= N ? 0 : from;
    setRun(true);
    t.current = setInterval(() => { k = Math.min(N, k + 4); setN(k); if (k >= N && t.current) { clearInterval(t.current); setRun(false); } }, 200);
  };
  const stop = () => { if (t.current) clearInterval(t.current); setRun(false); };
  useEffect(() => { if (T) start(0); return () => { if (t.current) clearInterval(t.current); }; /* eslint-disable-next-line */ }, [T]);

  if (!T) return <Shell active="twin"><Loading err={err} what="twin check" /></Shell>;
  const price = T.price_default_gel_per_mwh;
  const fid = Object.keys(T.race.furnaces)[0];
  const arms = T.race.furnaces[fid];
  const A = Side({ title: tr("Usual recipe"), target: arms.usual.si_target, arm: arms.usual, n, run, tr, tf });
  const B = Side({ title: "FurnaceMind", target: arms.recommended.si_target, arm: arms.recommended, n, run, tr, tf });
  const NT: number = T.race.taps;
  const cnt = (frac: number) => Math.round(frac * NT);
  const dPerT = A.perT - B.perT;                // MWh/t, usual minus FurnaceMind
  const saved = n > 0 ? dPerT * B.tons : 0;     // per tonne of metal x FurnaceMind tonnes, so a side that made less metal gets no credit
  const months = (N / T.race.taps_per_day / 30.4);

  const cc = T.cost_check as Record<string, Any>, oc = T.optimizer_check as Record<string, Any>;
  const tested: number[] = T.tested_furnaces;
  const rows: Any[] = tested.map((f) => {
    const b = cc[String(f)].b, s = b.save_mwh.cost, ok = s.real && b.safe.cost && s.mean > 0;
    return ok ? { r: tf("Lower Si target, furnace {f}", { f }), w: tr("Less electricity, grade held"), res: tf("−{x} MWh/t · {k} of {n} in spec", { x: fx(s.mean, 3), k: cnt(b.stats.cost.in_spec), n: NT }), d: "Passed" }
              : { r: tf("Lower Si target, furnace {f}", { f }), w: tr("Target barely moves"), res: tr("no saving"), d: "No safe saving" };
  });
  const worstCoke = tested.map((f) => ({ f, a: cc[String(f)].a })).sort((x, y) => x.a.stats.cost.in_spec - y.a.stats.cost.in_spec)[0];
  const [cLo, cHi] = T.coke_cut_pct_range as number[];
  const pct = (x: number) => `${Math.round(10 * 100 * x) / 10}%`;
  if (worstCoke && worstCoke.a.stats.cost.in_spec < worstCoke.a.stats.usual.in_spec - 0.01)
    rows.push({ r: tf("Cut coke {a}–{b}%", { a: fx(cLo, 1).replace(/\.0$/, ""), b: fx(cHi, 0) }), w: tr("Metal drops below spec"), res: tf("in spec {a} → {b} of {n}, furnace {f}", { a: cnt(worstCoke.a.stats.usual.in_spec), b: cnt(worstCoke.a.stats.cost.in_spec), n: NT, f: worstCoke.f }), d: "Blocked" });
  if (T.quartzite_cut) rows.push({ r: tr("Cut quartzite to the minimum"), w: tr("Si risk rises"), res: tf("Si < 16 risk {a} → {b}", { a: pct(T.quartzite_cut.usual), b: pct(T.quartzite_cut.new) }), d: "Blocked" });
  const DEC: Record<string, [string, string]> = { Passed: ["#0F5C4D", "#E8F1EE"], "No safe saving": ["#8A4B00", "#FBF1E2"], Blocked: ["#9B2C24", "#FBECEA"] };

  const val = T.validation, vc = (k: string) => val.checks.find((c: Any) => c.key === k);
  const allMatched = val.checks.filter((c: Any) => c.status !== "no_plant_number").every((c: Any) => c.status === "within_plant_range");
  const rec = T.recovery, blindOk = !!rec.model_worst3 && rec.model_worst3 === rec.true_worst3, nullOk = T.null.spread_null != null && T.null.spread_v2 != null && T.null.spread_null < 0.1 * T.null.spread_v2;
  const dot = (ok: boolean) => <span style={S(`width:8px;height:8px;border-radius:50%;background:${ok ? "#0F5C4D" : "#9B2C24"}`)} />;
  const range = (c: Any) => (c.plant_range ? `${c.plant_range[0]}–${c.plant_range[1]}` : c.key === "off_spec_share" ? tr("rare") : c.plant_text);
  const S2 = T.summary;

  return (
    <Shell active="twin">
      <main style={S("max-width:1200px;margin:0 auto;padding:40px;display:flex;flex-direction:column;gap:36px")}>
        <div style={S("display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px")}>
          <div style={S("display:flex;flex-direction:column;gap:8px")}>
            <h1 style={S("margin:0;font-size:32px;font-weight:600;letter-spacing:-0.02em")}>{tr("First in the twin, then in the furnace")}</h1>
            <p style={S("margin:0;font-size:16px;color:#6B6B6B;max-width:700px")}>{tf("The twin is a computer copy of the plant. Same furnace {f}, same ore, {n} taps: the usual Si target against FurnaceMind’s.", { f: fid, n: N })}</p>
          </div>
          <button onClick={() => (run ? stop() : start(n))} style={S("min-height:44px;min-width:120px;font:inherit;font-weight:500;color:#FFFFFF;background:#18181B;border:none;border-radius:8px;cursor:pointer;padding:0 18px")}>{run ? tr("Pause") : n >= N ? tr("Replay") : tr("Play")}</button>
        </div>
        <div style={S("display:flex;flex-direction:column;gap:16px;margin-top:-12px")}>
          <div style={S("display:flex;flex-wrap:wrap;gap:20px")}>{A.jsx()}{B.jsx()}</div>
          <div style={S("display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 24px;padding:18px 22px;border-radius:12px;background:#18181B;color:#FFFFFF")}>
            <div style={S("display:flex;flex-direction:column;gap:2px")}><span style={S("font-size:13px;color:#D6D3D1")}>{tr("Saved so far · per tonne of metal, grade held")}</span><span style={S(`font-size:28px;font-weight:600;letter-spacing:-0.02em;${MONO}`)}>{tf("{x} MWh · ₾{y}", { x: saved.toFixed(1), y: n0(saved * price) })}</span><span style={S(`font-size:12px;color:#D6D3D1;${MONO}`)}>{tf("{d} MWh/t × {t} t of FurnaceMind metal", { d: dPerT.toFixed(3), t: n0(B.tons) })}</span></div>
            <span style={S(`font-size:14px;color:#D6D3D1;${MONO}`)}>{tf("one furnace · {n} taps ≈ {m} months", { n: N, m: Math.round(months) })}</span>
          </div>
        </div>
        <div style={S("display:flex;flex-direction:column;gap:12px")}>
          <h2 style={S("margin:0;font-size:16px;font-weight:600")}>{tr("Every idea is tested. Unsafe ones are blocked.")}</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="t">
              <thead><tr><th scope="col" style={{ width: "28%" }}>{tr("Recommendation")}</th><th scope="col" style={{ width: "28%" }}>{tr("What the twin showed")}</th><th scope="col" style={{ width: "26%" }}>{tr("Result")}</th><th scope="col" style={{ width: "18%" }}>{tr("Decision")}</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.r}><th scope="row" style={{ fontWeight: 500 }}>{r.r}</th><td style={{ color: "#44403C" }}>{r.w}</td><td style={S(`${MONO};font-size:13px`)}>{r.res}</td><td><Pill c={DEC[r.d][0]} b={DEC[r.d][1]}>{tr(r.d)}</Pill></td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
        <div style={S("display:flex;flex-wrap:wrap;align-items:center;gap:10px 22px;padding:14px 18px;border:1px solid #E7E5E4;border-radius:12px;background:#FFFFFF;font-size:14px")}>
          <span style={{ fontWeight: 600 }}>{tr("Model status")}</span>
          <span style={S("display:inline-flex;align-items:center;gap:6px")}>{dot(allMatched)}{tr("Twin calibrated to Zestafoni")}</span>
          <span style={S("display:inline-flex;align-items:center;gap:6px")}>{dot(blindOk)}{tr(blindOk ? "Blind test passed" : "Blind test not passed")}</span>
          <span style={S("display:inline-flex;align-items:center;gap:6px")}>{dot(nullOk)}{tr(nullOk ? "Null test passed" : "Null test not passed")}</span>
          <span style={{ color: "#6B6B6B" }}>{tf("Tested furnaces: {l}", { l: tested.join(", ") })}</span>
        </div>
        <div style={S("display:flex;flex-direction:column;gap:16px")}>
          <DetailsBtn open={sd} onClick={() => setSd(!sd)} />
          {sd && (
            <div style={S("background:#FFFFFF;border:1px solid #E7E5E4;border-radius:12px;padding:24px;display:flex;flex-wrap:wrap;gap:32px")}>
              <div style={S("flex:1 1 340px;min-width:0;display:flex;flex-direction:column")}><div style={S("font-size:13px;font-weight:600;padding-bottom:6px")}>{tr("Twin vs Zestafoni")}</div>
                <div style={S(GHEAD)}><span /><span style={{ textAlign: "right" }}>{tr("Twin")}</span><span style={{ textAlign: "right" }}>{tr("Plant")}</span></div>
                {([[tr("Electricity, MWh/t"), vc("mwh_per_t"), fx(vc("mwh_per_t").sim.mean, 2)], [tr("Metal per tap, t"), vc("metal_t_per_tap"), fx(vc("metal_t_per_tap").sim.mean, 2)], [tr("Slag per tap, t"), vc("slag_t_per_tap"), fx(vc("slag_t_per_tap").sim.mean, 2)],
                  [tr("Off-spec taps"), vc("off_spec_share"), `${fx(100 * vc("off_spec_share").sim.share, 1)}%`], [tr("Taps per day"), vc("taps_per_furnace_per_day"), fx(vc("taps_per_furnace_per_day").sim.per_operating_day, 1)]] as [string, Any, string][]).map(([k, c, v]) => (
                  <div key={k} style={S(GRID)}><span style={{ color: "#44403C" }}>{k}</span><span style={S(`text-align:right;${MONO}`)}>{v}</span><span style={S(`text-align:right;${MONO}`)}>{range(c)}</span></div>
                ))}
              </div>
              <div style={S("flex:1 1 340px;min-width:0;display:flex;flex-direction:column")}><div style={S("font-size:13px;font-weight:600;padding-bottom:6px")}>{tr("What the model found vs the truth")}</div>
                <div style={S(GHEAD)}><span /><span style={{ textAlign: "right" }}>{tr("Found")}</span><span style={{ textAlign: "right" }}>{tr("Truth")}</span></div>
                {([[tr("Worst furnaces"), rec.model_worst3 ?? dash, rec.true_worst3 ?? dash], [tr("Broken electrode effect"), rec.ratio.electrode_broken, 1], [tr("Lining aging effect"), rec.ratio.age_loss, 1], [tr("Furnace inefficiency size"), rec.ratio.furnace_eff, 1]] as [string, Any, Any][]).map(([k, f, tru], i) => (
                  <div key={k} style={S(GRID)}><span style={{ color: "#44403C" }}>{k}</span><span style={S(`text-align:right;${MONO}`)}>{i === 0 ? f : `${fx(f, 2)}×`}</span><span style={S(`text-align:right;${MONO}`)}>{i === 0 ? tru : `${fx(tru, 1)}×`}</span></div>
                ))}
              </div>
              <div style={S("flex:1 1 340px;min-width:0;display:flex;flex-direction:column")}><div style={S("font-size:13px;font-weight:600;padding-bottom:6px")}>{tr("Accuracy")}</div>
                <Row pad={9} k={tr("Null test gap")} v={tf("{x} MWh/t", { x: `${fx(T.null.spread_v2, 3)} → ${fx(T.null.spread_null, 3)}` })} />
                <Row pad={9} k={tr("Error, textbook formula")} v={tf("{x} MWh/t", { x: fx(S2.mae["grey-box textbook"], 3) })} />
                <Row pad={9} k={tr("Error, FurnaceMind")} v={tf("{x} MWh/t", { x: fx(S2.mae["advisor: XGB on textbook residual"], 3) })} />
                <Row pad={9} k={tr("Band coverage, MWh/t")} v={`${Math.round(100 * S2.coverage.mwh)}%`} /><Row pad={9} k={tr("Band coverage, Si")} v={`${Math.round(100 * S2.coverage.si)}%`} /><Row pad={9} k={tr("Band coverage, Mn")} v={`${Math.round(100 * S2.coverage.mn)}%`} />
              </div>
              <div style={S("flex:1 1 340px;min-width:0;display:flex;flex-direction:column")}><div style={S("font-size:13px;font-weight:600;padding-bottom:6px")}>{tr("Raw twin results, 500 taps")}</div>
                {tested.map((f) => <Row pad={9} key={`b${f}`} k={tf("Furnace {f}, Si target only", { f })} v={tf("{x}/t · {k} of {n} in spec", { x: `${cc[String(f)].b.save_gel.cost.mean < 0 ? "−" : ""}₾${fx(Math.abs(cc[String(f)].b.save_gel.cost.mean), 1)}`, k: cnt(cc[String(f)].b.stats.cost.in_spec), n: NT })} />)}
                {tested.map((f) => <Row pad={9} key={`a${f}`} k={tf("Furnace {f}, model recipe", { f })} v={tf("{x}/t · {k} of {n} in spec", { x: `${cc[String(f)].a.save_gel.cost.mean < 0 ? "−" : ""}₾${fx(Math.abs(cc[String(f)].a.save_gel.cost.mean), 1)}`, k: cnt(cc[String(f)].a.stats.cost.in_spec), n: NT })} />)}
              </div>
              <div style={S("flex:1 1 340px;min-width:0;display:flex;flex-direction:column")}><div style={S("font-size:13px;font-weight:600;padding-bottom:6px")}>{tr("Honest limits")}</div>
                <div style={S("font-size:14px;color:#44403C;line-height:1.6;display:flex;flex-direction:column;gap:8px")}>
                  <span>{tf("The model alone overstates savings about {x}×, so we only show twin-verified numbers.", { x: fx(T.overstate_factor, 0) })}</span>
                  <span>{tr("It finds the right causes but underestimates their size, so ₾ figures are conservative.")}</span>
                  <span>{tf("Only furnaces {l} are tested so far.", { l: tested.join(", ") })}</span>
                  <span>{tr("The twin is built on our assumptions. Real data in the pilot replaces them.")}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </Shell>
  );
}
