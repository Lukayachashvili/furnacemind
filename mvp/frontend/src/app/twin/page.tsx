"use client";

import React, { useState } from "react";
import { api, type Any } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { TwinRace } from "@/components/TwinRace";
import { CARD, DetailsBtn, Loading, MONO, Pill, Row, S, Shell, dash, fx, n0, useData } from "@/lib/ui";

const GRID = "display:grid;grid-template-columns:minmax(0,1fr) 100px 100px;gap:10px;padding:9px 0;border-bottom:1px solid var(--border);font-size:14px";
const GHEAD = "display:grid;grid-template-columns:minmax(0,1fr) 100px 100px;gap:10px;padding:9px 0;border-bottom:1px solid var(--border);font-size:12px;color:var(--muted)";

export default function TwinPage() {
  const { tr, tf } = useT();
  const { data: T, err } = useData(() => api.twin());
  const [run, setRun] = useState(true);
  const [done, setDone] = useState(false);
  const [sd, setSd] = useState(false);
  const [reset, setReset] = useState(0);
  const N: number = T?.race.taps ?? 500;

  if (!T) return <Shell active="twin"><Loading err={err} what="twin check" /></Shell>;
  const price = T.price_default_gel_per_mwh;
  const fid = Object.keys(T.race.furnaces)[0];
  const arms = T.race.furnaces[fid];
  const NT: number = T.race.taps;
  const cnt = (frac: number) => Math.round(frac * NT);
  const cc = T.cost_check as Record<string, Any>,
    oc = T.optimizer_check as Record<string, Any>;
  const tested: number[] = T.tested_furnaces;
  const rows: Any[] = tested.map((f) => {
    const b = cc[String(f)].b,
      s = b.save_mwh.cost,
      ok = s.real && b.safe.cost && s.mean > 0;
    return ok
      ? { r: tf("Lower Si target, furnace {f}", { f }), w: tr("Less electricity, grade held"), res: tf("−{x} MWh/t · {k} of {n} in spec", { x: fx(s.mean, 3), k: cnt(b.stats.cost.in_spec), n: NT }), d: "Passed" }
      : { r: tf("Lower Si target, furnace {f}", { f }), w: tr("Target barely moves"), res: tr("no saving"), d: "No safe saving" };
  });
  const worstCoke = tested.map((f) => ({ f, a: cc[String(f)].a })).sort((x, y) => x.a.stats.cost.in_spec - y.a.stats.cost.in_spec)[0];
  const [cLo, cHi] = T.coke_cut_pct_range as number[];
  const pct = (x: number) => `${Math.round(10 * 100 * x) / 10}%`;
  if (worstCoke && worstCoke.a.stats.cost.in_spec < worstCoke.a.stats.usual.in_spec - 0.01)
    rows.push({
      r: tf("Cut coke {a}–{b}%", { a: fx(cLo, 1).replace(/\.0$/, ""), b: fx(cHi, 0) }),
      w: tr("Metal drops below spec"),
      res: tf("in spec {a} → {b} of {n}, furnace {f}", { a: cnt(worstCoke.a.stats.usual.in_spec), b: cnt(worstCoke.a.stats.cost.in_spec), n: NT, f: worstCoke.f }),
      d: "Blocked",
    });
  if (T.quartzite_cut)
    rows.push({
      r: tr("Cut quartzite to the minimum"),
      w: tr("Si risk rises"),
      res: tf("Si < 16 risk {a} → {b}", { a: pct(T.quartzite_cut.usual), b: pct(T.quartzite_cut.new) }),
      d: "Blocked",
    });
  const DEC: Record<string, [string, string]> = {
    Passed: ["#4ade80", "rgba(34, 197, 94, 0.16)"],
    "No safe saving": ["#ffb84d", "rgba(255, 123, 28, 0.16)"],
    Blocked: ["#fca5a5", "rgba(239, 68, 68, 0.16)"],
  };

  const val = T.validation,
    vc = (k: string) => val.checks.find((c: Any) => c.key === k);
  const allMatched = val.checks.filter((c: Any) => c.status !== "no_plant_number").every((c: Any) => c.status === "within_plant_range");
  const rec = T.recovery,
    blindOk = !!rec.model_worst3 && rec.model_worst3 === rec.true_worst3,
    nullOk = T.null.spread_null != null && T.null.spread_v2 != null && T.null.spread_null < 0.1 * T.null.spread_v2;
  const dot = (ok: boolean) => (
    <span style={S(`width:8px;height:8px;border-radius:50%;background:${ok ? "#4ade80" : "#f87171"};box-shadow:0 0 8px ${ok ? "rgba(74, 222, 128, 0.65)" : "rgba(248, 113, 113, 0.65)"}`)} />
  );
  const range = (c: Any) => (c.plant_range ? `${c.plant_range[0]}–${c.plant_range[1]}` : c.key === "off_spec_share" ? tr("rare") : c.plant_text);
  const S2 = T.summary;

  return (
    <Shell active="twin">
      <main style={S("max-width:1200px;margin:0 auto;padding:24px 24px 56px;display:flex;flex-direction:column;gap:32px")}>
        <div style={S("display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px")}>
          <div style={S("display:flex;flex-direction:column;gap:8px")}>
            <h1 style={S("margin:0;font-size:32px;font-weight:700;letter-spacing:-0.02em;color:var(--text)")}>{tr("First in the twin, then in the furnace")}</h1>
            <p style={S("margin:0;font-size:16px;color:var(--text-secondary);max-width:700px")}>
              {tf("The twin is a computer copy of the plant. Same furnace {f}, same ore, {n} taps: the usual Si target against FurnaceMind’s.", { f: fid, n: N })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => (done ? (setReset((x) => x + 1), setDone(false), setRun(true)) : setRun(!run))}
            className="fm-btn-primary"
            style={S("min-height:44px;min-width:120px;font:inherit;font-weight:700;border-radius:10px;cursor:pointer;padding:0 20px")}
          >
            {done ? tr("Replay") : run ? tr("Pause") : tr("Play")}
          </button>
        </div>
        <TwinRace
          arms={arms}
          taps={N}
          tapsPerDay={T.race.taps_per_day}
          price={price}
          run={run}
          resetToken={reset}
          onFinish={() => {
            setRun(false);
            setDone(true);
          }}
        />
        <div style={S("display:flex;flex-direction:column;gap:12px")}>
          <h2 style={S("margin:0;font-size:16px;font-weight:600;color:var(--text)")}>{tr("Every idea is tested. Unsafe ones are blocked.")}</h2>
          <div style={{ overflowX: "auto" }}>
            <table className="t">
              <thead>
                <tr>
                  <th scope="col" style={{ width: "28%" }}>
                    {tr("Recommendation")}
                  </th>
                  <th scope="col" style={{ width: "28%" }}>
                    {tr("What the twin showed")}
                  </th>
                  <th scope="col" style={{ width: "26%" }}>
                    {tr("Result")}
                  </th>
                  <th scope="col" style={{ width: "18%" }}>
                    {tr("Decision")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.r}>
                    <th scope="row" style={{ fontWeight: 500, color: "var(--text)" }}>
                      {r.r}
                    </th>
                    <td style={{ color: "var(--text-secondary)" }}>{r.w}</td>
                    <td style={S(`${MONO};font-size:13px;color:var(--text)`)}>{r.res}</td>
                    <td>
                      <Pill c={DEC[r.d][0]} b={DEC[r.d][1]}>
                        {tr(r.d)}
                      </Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div style={S(`${CARD};display:flex;flex-wrap:wrap;align-items:center;gap:10px 22px;padding:16px 20px;font-size:14px;color:var(--text)`)}>
          <span style={{ fontWeight: 600, color: "var(--amber-bright)" }}>{tr("Model status")}</span>
          <span style={S("display:inline-flex;align-items:center;gap:6px")}>
            {dot(allMatched)}
            {tr("Twin calibrated to plant figures")}
          </span>
          <span style={S("display:inline-flex;align-items:center;gap:6px")}>
            {dot(blindOk)}
            {tr(blindOk ? "Blind test passed" : "Blind test not passed")}
          </span>
          <span style={S("display:inline-flex;align-items:center;gap:6px")}>
            {dot(nullOk)}
            {tr(nullOk ? "Null test passed" : "Null test not passed")}
          </span>
          <span style={{ color: "var(--muted)" }}>{tf("Tested furnaces: {l}", { l: tested.join(", ") })}</span>
        </div>
        <div style={S("display:flex;flex-direction:column;gap:16px")}>
          <DetailsBtn open={sd} onClick={() => setSd(!sd)} />
          {sd && (
            <div style={S(`${CARD};padding:24px;display:flex;flex-wrap:wrap;gap:32px`)}>
              <div style={S("flex:1 1 340px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("Twin vs plant figures")}</div>
                <div style={S(GHEAD)}>
                  <span />
                  <span style={{ textAlign: "right" }}>{tr("Twin")}</span>
                  <span style={{ textAlign: "right" }}>{tr("Plant")}</span>
                </div>
                {(
                  [
                    [tr("Electricity, MWh/t"), vc("mwh_per_t"), fx(vc("mwh_per_t").sim.mean, 2)],
                    [tr("Metal per tap, t"), vc("metal_t_per_tap"), fx(vc("metal_t_per_tap").sim.mean, 2)],
                    [tr("Slag per tap, t"), vc("slag_t_per_tap"), fx(vc("slag_t_per_tap").sim.mean, 2)],
                    [tr("Off-spec taps"), vc("off_spec_share"), `${fx(100 * vc("off_spec_share").sim.share, 1)}%`],
                    [tr("Taps per day"), vc("taps_per_furnace_per_day"), fx(vc("taps_per_furnace_per_day").sim.per_operating_day, 1)],
                  ] as [string, Any, string][]
                ).map(([k, c, v]) => (
                  <div key={k} style={S(GRID)}>
                    <span style={{ color: "var(--text-secondary)" }}>{k}</span>
                    <span style={S(`text-align:right;${MONO};color:var(--text)`)}>{v}</span>
                    <span style={S(`text-align:right;${MONO};color:var(--muted)`)}>{range(c)}</span>
                  </div>
                ))}
              </div>
              <div style={S("flex:1 1 340px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("What the model found vs the truth")}</div>
                <div style={S(GHEAD)}>
                  <span />
                  <span style={{ textAlign: "right" }}>{tr("Found")}</span>
                  <span style={{ textAlign: "right" }}>{tr("Truth")}</span>
                </div>
                {(
                  [
                    [tr("Worst furnaces"), rec.model_worst3 ?? dash, rec.true_worst3 ?? dash],
                    [tr("Broken electrode effect"), rec.ratio.electrode_broken, 1],
                    [tr("Lining aging effect"), rec.ratio.age_loss, 1],
                    [tr("Furnace inefficiency size"), rec.ratio.furnace_eff, 1],
                  ] as [string, Any, Any][]
                ).map(([k, f, tru], i) => (
                  <div key={k} style={S(GRID)}>
                    <span style={{ color: "var(--text-secondary)" }}>{k}</span>
                    <span style={S(`text-align:right;${MONO};color:var(--text)`)}>{i === 0 ? f : `${fx(f, 2)}×`}</span>
                    <span style={S(`text-align:right;${MONO};color:var(--muted)`)}>{i === 0 ? tru : `${fx(tru, 1)}×`}</span>
                  </div>
                ))}
              </div>
              <div style={S("flex:1 1 340px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("Accuracy")}</div>
                <Row pad={9} k={tr("Null test gap")} v={tf("{x} MWh/t", { x: `${fx(T.null.spread_v2, 3)} → ${fx(T.null.spread_null, 3)}` })} />
                <Row pad={9} k={tr("Error, textbook formula")} v={tf("{x} MWh/t", { x: fx(S2.mae["grey-box textbook"], 3) })} />
                <Row pad={9} k={tr("Error, FurnaceMind")} v={tf("{x} MWh/t", { x: fx(S2.mae["advisor: XGB on textbook residual"], 3) })} />
                <Row pad={9} k={tr("Band coverage, MWh/t")} v={`${Math.round(100 * S2.coverage.mwh)}%`} />
                <Row pad={9} k={tr("Band coverage, Si")} v={`${Math.round(100 * S2.coverage.si)}%`} />
                <Row pad={9} k={tr("Band coverage, Mn")} v={`${Math.round(100 * S2.coverage.mn)}%`} />
              </div>
              <div style={S("flex:1 1 340px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("Raw twin results, 500 taps")}</div>
                {tested.map((f) => (
                  <Row
                    pad={9}
                    key={`b${f}`}
                    k={tf("Furnace {f}, Si target only", { f })}
                    v={tf("{x}/t · {k} of {n} in spec", {
                      x: `${cc[String(f)].b.save_gel.cost.mean < 0 ? "−" : ""}₾${fx(Math.abs(cc[String(f)].b.save_gel.cost.mean), 1)}`,
                      k: cnt(cc[String(f)].b.stats.cost.in_spec),
                      n: NT,
                    })}
                  />
                ))}
                {tested.map((f) => (
                  <Row
                    pad={9}
                    key={`a${f}`}
                    k={tf("Furnace {f}, model recipe", { f })}
                    v={tf("{x}/t · {k} of {n} in spec", {
                      x: `${cc[String(f)].a.save_gel.cost.mean < 0 ? "−" : ""}₾${fx(Math.abs(cc[String(f)].a.save_gel.cost.mean), 1)}`,
                      k: cnt(cc[String(f)].a.stats.cost.in_spec),
                      n: NT,
                    })}
                  />
                ))}
              </div>
              <div style={S("flex:1 1 340px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("Honest limits")}</div>
                <div style={S("font-size:14px;color:var(--text-secondary);line-height:1.6;display:flex;flex-direction:column;gap:8px")}>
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
