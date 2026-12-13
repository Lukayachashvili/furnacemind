"use client";

import React, { useEffect, useRef, useState } from "react";
import { api, type Any } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { CARD, DetailsBtn, INPUT_STYLE, INSET, Loading, MONO, Pill, Row, S, Shell, dash, fx, n0, useData } from "@/lib/ui";

const REASONS = ["Ore looks different", "Furnace unstable", "Grade risk too high", "Other"];
const KEYS = ["kg", "mno", "sio2", "feo", "moist", "cao", "mgo", "al2o3", "p"] as const;
const INPUT = `width:100%;box-sizing:border-box;${INPUT_STYLE}`;

export default function AdvisorPage() {
  const { tr, tf } = useT();
  const { data: meta, err: merr } = useData(() => api.advisorMeta());
  const [fid, setFid] = useState("1");
  const [D, setD] = useState<Any>(null);
  const [form, setForm] = useState("");
  const [ore, setOre] = useState<Record<string, string>>({});
  const [res, setRes] = useState<Any>(null);
  const [live, setLive] = useState<null | "checking" | Any>(null);
  const gen = useRef(0);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const [hist, setHist] = useState(false);
  const [sd, setSd] = useState(false);
  const [dec, setDec] = useState<null | "ask" | "a" | "r">(null);
  const [why, setWhy] = useState<string | null>(null);
  const [log, setLog] = useState<Any>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    gen.current++;
    setD(null);
    setRes(null);
    setLive(null);
    setDec(null);
    api
      .advisorDefaults(fid)
      .then((d) => {
        setD(d);
        setForm(d.form);
        const o: Record<string, string> = { kg: String(Math.round(d.kg_ore)) };
        Object.entries(d.ore).forEach(([k, v]) => (o[k] = v == null ? "" : (v as number).toFixed(2)));
        setOre(o);
      })
      .catch((e) => setErr(String(e.message)));
  }, [fid]);
  useEffect(() => {
    api.advisorLog().then(setLog).catch(() => {});
  }, []);

  if (!meta || !D) return <Shell active="advisor"><Loading err={err || merr} what="advisor" /></Shell>;

  const edit = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    gen.current++;
    setOre({ ...ore, [k]: e.target.value });
    setRes(null);
    setLive(null);
    setDec(null);
  };
  const run = async () => {
    setBusy(true);
    setDec(null);
    setWhy(null);
    try {
      const o: Record<string, number | null> = {};
      (["mno", "sio2", "feo", "moist", "cao", "mgo", "al2o3", "p"] as const).forEach((k) => (o[k] = ore[k] === "" ? null : parseFloat(ore[k])));
      const body = { furnace_id: Number(fid), ore: o, kg_ore: parseFloat(ore.kg), form, electrode_mode: D.electrode_mode, days_since_relining: D.days_since_relining };
      const my = ++gen.current;
      setLive(null);
      const r = await api.advisorRecommend(body);
      if (my !== gen.current) return;
      setRes(r);
      setErr(null);
      if (r.status === "ready") {
        setLive("checking");
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 8000);
        api
          .advisorTwinLive({ ...body, si_from: r.from, si_to: r.to, prev_si: D.prev.metal_Si }, ctl.signal)
          .then((x) => my === gen.current && setLive(x))
          .catch(() => my === gen.current && setLive({ status: "error" }))
          .finally(() => clearTimeout(timer));
      }
    } catch (e) {
      setErr((e as Error).message);
      setRes(null);
    } finally {
      setBusy(false);
    }
  };
  const decide = async (action: "accepted" | "rejected", reason?: string) => {
    setLog(await api.advisorDecision({ furnace_id: Number(fid), action, reason, si_from: res.from, si_to: res.to, predicted_si: res.pred.si }));
    setDec(action === "accepted" ? "a" : "r");
    setWhy(reason ?? null);
  };
  const undo = async () => {
    setLog(await api.advisorUndo(fid));
    setDec(null);
    setWhy(null);
  };

  const field = (k: (typeof KEYS)[number], label: string, unit: string) => (
    <div style={S("display:flex;flex-direction:column;gap:4px")}>
      <label htmlFor={`f_${k}`} style={S("font-size:12px;color:var(--muted)")}>
        {tr(label)}
      </label>
      <div style={S("display:flex;align-items:center;gap:6px")}>
        <input id={`f_${k}`} value={ore[k] ?? ""} onChange={edit(k)} inputMode="decimal" style={S(`${INPUT};${MONO}`)} />
        <span style={S("font-size:12px;color:var(--muted);min-width:22px")}>{tr(unit)}</span>
      </div>
    </div>
  );
  const stRow = (k: string, v: React.ReactNode) => (
    <div key={k} style={S("display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid var(--border);font-size:14px")}>
      <span style={S("color:var(--muted)")}>{tr(k)}</span>
      <span style={S(`${MONO};text-align:right;color:var(--text)`)}>{v}</span>
    </div>
  );
  const sp = D.spec;
  const pill = (c: string, b: string, t: string) => (
    <span style={S("align-self:flex-start")}>
      <Pill c={c} b={b}>
        {t}
      </Pill>
    </span>
  );

  // Si history chart
  const last = D.last40_si as number[];
  const Y = (v: number) => (120 - ((v - 15.5) / 3) * 120).toFixed(1);
  const liveDone = live && live !== "checking";
  const liveOk = liveDone && live.status === "ok";
  const liveFail = res?.status === "ready" && liveOk && !(live.grade_safe && live.real);
  const noEvidence = res?.status === "ready" && liveDone && !liveOk && !res.stored_ok;
  const R: Any = liveFail ? { status: "none", reason: live.grade_safe ? "no_saving_ore" : "unsafe_ore" } : noEvidence ? { status: "none", reason: "twin_unavailable" } : res;
  const cur = D.current_si_target,
    nw = R?.status === "ready" ? R.to : cur;

  const charge =
    R?.status === "ready"
      ? [
          ["Ore", "kg_ore"],
          ["Coke", "kg_coke"],
          ["Quartzite", "kg_quartzite"],
          ["Flux", "kg_flux"],
        ].map(([n, k]) => {
          const u = Math.round(res.usual_charge[k]),
            v = Math.round(res.new_charge[k]),
            x = v - u;
          return { n, u, v, x };
        })
      : [];
  const twinRows = Object.entries(meta.twin_verified as Record<string, Any>);

  return (
    <Shell active="advisor">
      <main style={S("max-width:1200px;margin:0 auto;padding:24px 24px 56px;display:flex;flex-direction:column;gap:28px")}>
        <div style={S("display:flex;flex-direction:column;gap:8px")}>
          <h1 style={S("margin:0;font-size:32px;font-weight:700;letter-spacing:-0.02em;color:var(--text)")}>{tr("Plan the next charge")}</h1>
          <p style={S("margin:0;font-size:16px;color:var(--text-secondary)")}>{tr("Pick a furnace. Today's ore and the furnace's state fill in from the plant data.")}</p>
        </div>
        <div style={S("display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start")}>
          <section style={S(`flex:1 1 380px;min-width:0;${CARD};padding:24px;display:flex;flex-direction:column;gap:16px`)}>
            <div style={S("font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--amber-bright)")}>{tr("Input")}</div>
            <div style={S("display:flex;flex-direction:column;gap:4px")}>
              <label htmlFor="fsel" style={S("font-size:12px;color:var(--muted)")}>
                {tr("Furnace")}
              </label>
              <select
                id="fsel"
                value={fid}
                onChange={(e) => setFid(e.target.value)}
                style={S(`width:100%;min-height:44px;font:inherit;font-size:15px;font-weight:600;color:var(--text);background:var(--surface-inset);border:1px solid var(--border-strong);border-radius:10px;padding:0 12px`)}
              >
                {Array.from({ length: meta.header.furnaces }, (_, i) => i + 1).map((i) => (
                  <option key={i} value={i}>
                    {tr("Furnace")} {i}
                  </option>
                ))}
              </select>
            </div>
            <div style={S("font-size:13px;font-weight:600;color:var(--text);padding-top:4px")}>{tr("Ore batch · last lab analysis")}</div>
            <div style={S("display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px")}>
              <div style={S("display:flex;flex-direction:column;gap:4px")}>
                <label htmlFor="f_form" style={S("font-size:12px;color:var(--muted)")}>
                  {tr("Ore form")}
                </label>
                <select
                  id="f_form"
                  value={form}
                  onChange={(e) => {
                    gen.current++;
                    setForm(e.target.value);
                    setRes(null);
                    setLive(null);
                  }}
                  style={S(`width:100%;${INPUT_STYLE}`)}
                >
                  {D.ore_forms.map((o: string) => (
                    <option key={o} value={o}>
                      {tr(o[0].toUpperCase() + o.slice(1))}
                    </option>
                  ))}
                </select>
              </div>
              {field("kg", "Ore weight", "kg")}
              {field("mno", "MnO", "%")}
              {field("sio2", "SiO₂", "%")}
              {field("feo", "FeO", "%")}
              {field("moist", "Moisture", "%")}
            </div>
            <button
              type="button"
              onClick={() => setMore(!more)}
              style={S("align-self:flex-start;min-height:36px;font:inherit;font-size:13px;font-weight:500;color:var(--amber-bright);background:none;border:none;padding:0;cursor:pointer;text-decoration:underline;text-underline-offset:3px")}
            >
              {more ? tr("Hide more ore fields") : tr("More ore fields (CaO, MgO, Al₂O₃, P)")}
            </button>
            {more && (
              <div style={S("display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px")}>
                {field("cao", "CaO", "%")}
                {field("mgo", "MgO", "%")}
                {field("al2o3", "Al₂O₃", "%")}
                {field("p", "P", "%")}
              </div>
            )}
            <div style={S("font-size:13px;font-weight:600;color:var(--text);padding-top:4px")}>{tr("Furnace state")}</div>
            <div style={S("display:flex;flex-direction:column")}>
              {stRow("Lining age", tf("{m} months", { m: Math.round(D.days_since_relining / 30) }))}
              {stRow("Electrodes", tr(D.electrode_mode))}
              {stRow("Previous tap", tf("Si {si}% · {t} t", { si: fx(D.prev.metal_Si, 2), t: fx(D.prev.metal_t, 2) }))}
              {stRow("Current Si target", `${fx(D.current_si_target, 2)}%`)}
            </div>
            <div style={S("font-size:13px;font-weight:600;color:var(--text);padding-top:4px")}>{tr("Product spec · SiMn")}</div>
            <div style={S("display:flex;flex-direction:column")}>
              {stRow("Si", `${sp.si[0]}–${sp.si[1]}%`)}
              {stRow("Mn", `≥ ${sp.mn_min}%`)}
              {stRow("C", `≤ ${sp.c_max}%`)}
            </div>
            <button
              type="button"
              onClick={run}
              disabled={busy}
              className="fm-btn-primary"
              style={S("min-height:48px;font:inherit;font-size:15px;font-weight:700;border-radius:10px;cursor:pointer")}
            >
              {busy ? tr("Working…") : tr("Get recommendation")}
            </button>
          </section>
          <section style={S(`flex:1 1 440px;min-width:0;${CARD};padding:24px;display:flex;flex-direction:column;gap:18px`)}>
            <div style={S("font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--violet)")}>{tr("Recommendation")}</div>
            {err && <div style={S("font-size:14px;color:var(--red-bright)")}>{err}</div>}
            {!res && !busy && (
              <div
                style={S(
                  "display:flex;align-items:center;justify-content:center;min-height:320px;border:1px dashed var(--border-strong);background:var(--surface-inset);border-radius:12px;font-size:15px;color:var(--muted);text-align:center;padding:24px"
                )}
              >
                {tr("Choose a furnace and press Get recommendation")}
              </div>
            )}
            {res?.status === "ore_outside" && (
              <div style={S("display:flex;flex-direction:column;gap:10px")}>
                {pill("#fca5a5", "rgba(239, 68, 68, 0.16)", tr("Ore outside known range"))}
                <div style={S("font-size:28px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;color:var(--text)")}>{tr("No advice for this ore")}</div>
                <div style={S("font-size:15px;color:var(--text-secondary);line-height:1.5")}>
                  {(res.items as Any[])
                    .map((i) =>
                      i.kind === "missing"
                        ? tf("{f} is missing.", { f: tr(i.field) })
                        : tf("{f} {v}% is outside {lo}–{hi}%.", { f: tr(i.field), v: +i.value.toFixed(2), lo: i.lo.toFixed(1), hi: i.hi.toFixed(1) })
                    )
                    .join(" ")}{" "}
                  {tr("The model has not seen ore like this, so it stays silent. Use the usual recipe.")}
                </div>
              </div>
            )}
            {res?.status === "not_checked" && (
              <div style={S("display:flex;flex-direction:column;gap:10px")}>
                {pill("#ffb84d", "rgba(255, 123, 28, 0.16)", tr("Twin check pending"))}
                <div style={S("font-size:28px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;color:var(--text)")}>{tr("No advice yet")}</div>
                <div style={S("font-size:15px;color:var(--text-secondary);line-height:1.5")}>{tr("This furnace has not been tested in the digital twin. Advice appears only after it passes.")}</div>
              </div>
            )}
            {R?.status === "none" && (
              <div style={S("display:flex;flex-direction:column;gap:10px")}>
                {pill(
                  "#ffb84d",
                  "rgba(255, 123, 28, 0.16)",
                  tr(R.reason === "uncertain" ? "Uncertain prediction" : R.reason === "unsafe_ore" ? "Not safe for this ore" : R.reason === "twin_unavailable" ? "Twin check unavailable" : "No safe saving")
                )}
                <div style={S("font-size:28px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;color:var(--text)")}>
                  {tr(R.reason === "uncertain" ? "No advice for this charge" : R.reason === "unsafe_ore" ? "No advice for this ore" : R.reason === "twin_unavailable" ? "No advice yet" : "Keep the current target")}
                </div>
                <div style={S("font-size:15px;color:var(--text-secondary);line-height:1.5")}>
                  {R.reason === "no_safe_saving"
                    ? tf("Furnace {f}: {text}", { f: fid, text: tr("In the twin the safe target barely moves, so FurnaceMind gives no advice here.") })
                    : R.reason === "unsafe_ore"
                    ? tr("In the twin this target was not safe for this ore, so FurnaceMind gives no advice. Use the usual recipe.")
                    : R.reason === "no_saving_ore"
                    ? tr("In the twin this target saved no electricity for this ore, so FurnaceMind gives no advice here.")
                    : R.reason === "twin_unavailable"
                    ? tr("The live twin check did not finish and this furnace has no stored result, so FurnaceMind gives no advice. Use the usual recipe.")
                    : ""}
                </div>
              </div>
            )}
            {R?.status === "ready" && (
              <>
                <div style={S("display:flex;flex-direction:column;gap:6px")}>
                  {pill(
                    live === "checking" || live === null ? "#d8b4fe" : "#4ade80",
                    live === "checking" || live === null ? "rgba(192, 132, 252, 0.16)" : "rgba(34, 197, 94, 0.16)",
                    tr(live === "checking" || live === null ? "Checking in twin…" : liveOk ? "Passed the twin check" : "Passed the twin check · stored result")
                  )}
                  <div style={S("font-size:15px;color:var(--text-secondary);padding-top:8px")}>{tr("Target: set the Si target to")}</div>
                  <div style={S("display:flex;align-items:baseline;gap:14px;flex-wrap:wrap")}>
                    <span style={S(`font-size:56px;font-weight:700;letter-spacing:-0.03em;line-height:1;color:var(--amber-bright);${MONO}`)}>{fx(res.to, 2)}%</span>
                    <span style={S(`font-size:18px;color:var(--muted);${MONO}`)}>{tf("from {x}%", { x: fx(res.from, 2) })}</span>
                  </div>
                  <div style={S("font-size:14px;color:var(--muted)")}>{tr("Charge recalculated with the plant's standard formula.")}</div>
                </div>
                <div style={S("display:flex;flex-direction:column")}>
                  <div style={S("display:grid;grid-template-columns:minmax(0,1fr) 80px 80px 64px;gap:10px;font-size:12px;color:var(--muted);padding-bottom:8px;border-bottom:1px solid var(--border)")}>
                    <span>{tr("Charge, kg")}</span>
                    <span style={{ textAlign: "right" }}>{tr("Usual")}</span>
                    <span style={{ textAlign: "right" }}>{tr("New")}</span>
                    <span style={{ textAlign: "right" }}>{tr("Change")}</span>
                  </div>
                  {charge.map((c) => (
                    <div key={c.n} style={S("display:grid;grid-template-columns:minmax(0,1fr) 80px 80px 64px;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--border);font-size:14px")}>
                      <span style={{ color: "var(--text)" }}>{tr(c.n)}</span>
                      <span style={S(`text-align:right;${MONO};color:var(--muted)`)}>{n0(c.u)}</span>
                      <span style={{ ...S(`text-align:right;${MONO};color:var(--text)`), fontWeight: c.x === 0 ? 400 : 700 }}>{n0(c.v)}</span>
                      <span style={S(`text-align:right;${MONO};color:${c.x === 0 ? "var(--muted)" : c.x < 0 ? "var(--green-bright)" : "var(--amber-bright)"}`)}>
                        {c.x === 0 ? "—" : (c.x < 0 ? "−" : "+") + Math.abs(c.x)}
                      </span>
                    </div>
                  ))}
                </div>
                {Object.keys(res.clamped ?? {}).length > 0 && (
                  <div style={S("font-size:13px;line-height:1.5;color:#ffb84d;background:rgba(255, 123, 28, 0.14);border:1px solid rgba(255, 184, 77, 0.32);border-radius:10px;padding:10px 14px")}>
                    {tf("Limited to ±{m}% of the usual charge, the range the model was fitted on: {l}. The expected result may differ from the target.", {
                      m: Math.round(res.max_change_pct),
                      l: Object.entries(res.clamped as Record<string, Any>)
                        .map(
                          ([k, c]) =>
                            `${tr({ kg_coke: "Coke", kg_quartzite: "Quartzite", kg_flux: "Flux" }[k] as string)} ${c.raw_pct > 0 ? "+" : "−"}${Math.abs(c.raw_pct).toFixed(1)}% → ${c.pct > 0 ? "+" : "−"}${Math.abs(c.pct).toFixed(0)}%`
                        )
                        .join("; "),
                    })}
                  </div>
                )}
                <div style={S("font-size:13px;font-weight:600;color:var(--text)")}>{tr("Predicted for this charge")}</div>
                <div style={S("display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px")}>
                  {(
                    [
                      [tr("Si · expected result"), `${fx(res.pred.si, 2)}%`, tf("target {t}% · ± {x}", { t: fx(res.to, 2), x: fx(res.pred.si_band, 2) })],
                      [
                        tr("Electricity"),
                        <>
                          {fx(res.pred.mwh, 2)}
                          <span style={S("font-size:12px;font-weight:400;color:var(--muted)")}> · {tf("usual {x}", { x: fx(res.pred_usual.mwh, 2) })}</span>
                        </>,
                        tf("± {x} MWh/t", { x: fx(res.pred.mwh_band, 2) }),
                      ],
                      ["Mn", `${fx(res.pred.mn, 1)}%`, tf("spec ≥ {x}", { x: sp.mn_min })],
                      [tr("Metal"), tf("{x} t", { x: fx(res.pred.metal_t, 2) }), tr("per tap")],
                      [tr("Risk Si < 16%"), `${fx(100 * res.pred.risk_si_low, 1)}%`, tf("limit {x}%", { x: 100 * D.rules.max_risk })],
                    ] as [string, React.ReactNode, string][]
                  ).map(([k, v, s]) => (
                    <div key={k} style={S(`${INSET};padding:12px;display:flex;flex-direction:column;gap:3px`)}>
                      <span style={S("font-size:12px;color:var(--muted)")}>{k}</span>
                      <span style={S(`font-size:18px;font-weight:700;color:var(--text);${MONO}`)}>{v}</span>
                      <span style={S(`font-size:12px;color:var(--muted);${MONO}`)}>{s}</span>
                    </div>
                  ))}
                </div>
                <div style={S("display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;font-size:13px;color:#4ade80;background:rgba(34, 197, 94, 0.12);border:1px solid rgba(74, 222, 128, 0.3);border-radius:10px;padding:12px 14px")}>
                  <span style={{ fontWeight: 600 }}>
                    {live === "checking" || live === null
                      ? tr("Checking in twin…")
                      : liveOk
                      ? tf("Passed in twin for this ore: −{p}% electricity · {x} of {n} test taps in spec", { p: fx(live.pct, 1), x: Math.round(live.new.in_spec * live.taps), n: live.taps })
                      : tf("Verified on the last recorded ore: −{p}% electricity · {x} of {n} test taps in spec (stored run, live check unavailable)", {
                          p: fx(res.pct, 1),
                          x: Math.round(res.twin.in_spec_new * res.twin.taps),
                          n: res.twin.taps,
                        })}
                  </span>
                </div>
                <div style={S("font-size:14px;color:var(--text-secondary);line-height:1.5")}>
                  {liveDone && (liveOk || res.twin)
                    ? tf("Why: {x}", {
                        x: tf(
                          "the last {n} lab results averaged Si {m}%, {a} of {n} at or above the 16% limit; the twin held the grade at the lower target ({x} of {t} test taps in spec).",
                          {
                            n: res.why.n,
                            m: res.why.mean.toFixed(2),
                            a: res.why.above,
                            x: liveOk ? Math.round(live.new.in_spec * live.taps) : Math.round(res.twin.in_spec_new * res.twin.taps),
                            t: liveOk ? live.taps : res.twin.taps,
                          }
                        ),
                      })
                    : null}
                </div>
                {dec === null && live !== "checking" && live !== null && (
                  <div style={S("display:flex;gap:10px")}>
                    <button
                      type="button"
                      onClick={() => decide("accepted")}
                      className="fm-btn-primary"
                      style={S("flex:1;min-height:44px;font:inherit;font-weight:700;border-radius:10px;cursor:pointer")}
                    >
                      {tr("Accept")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDec("ask")}
                      className="fm-btn-secondary"
                      style={S("flex:1;min-height:44px;font:inherit;font-weight:600;border-radius:10px;cursor:pointer")}
                    >
                      {tr("Reject")}
                    </button>
                  </div>
                )}
                {dec === "ask" && (
                  <div style={S("display:flex;flex-direction:column;gap:8px")}>
                    <div style={S("font-size:13px;color:var(--muted)")}>{tr("Why reject? One tap helps the pilot learn.")}</div>
                    <div style={S("display:flex;flex-wrap:wrap;gap:8px")}>
                      {REASONS.map((r) => (
                        <button
                          type="button"
                          key={r}
                          onClick={() => decide("rejected", r)}
                          className="fm-btn-secondary"
                          style={S("min-height:40px;font:inherit;font-size:13px;border-radius:999px;padding:0 14px;cursor:pointer")}
                        >
                          {tr(r)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {(dec === "a" || dec === "r") && (
                  <div style={S(`${INSET};display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;padding:0 14px;font-size:14px;color:var(--text)`)}>
                    <span>{dec === "a" ? tr("Accepted · logged for this shift") : tf("Rejected · {r} · logged", { r: why ? tr(why) : "" })}</span>
                    <button type="button" onClick={undo} style={S("font:inherit;font-size:13px;color:var(--amber-bright);background:none;border:none;cursor:pointer;text-decoration:underline")}>
                      {tr("Undo")}
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setHist(!hist)}
                  style={S("align-self:flex-start;min-height:36px;font:inherit;font-size:13px;font-weight:500;color:var(--amber-bright);background:none;border:none;padding:0;cursor:pointer;text-decoration:underline;text-underline-offset:3px")}
                >
                  {hist ? tr("Hide Si history") : tr("Show Si history for this furnace")}
                </button>
                {hist && (
                  <div style={S("display:flex;flex-direction:column;gap:6px")}>
                    <div style={S("display:flex;justify-content:space-between;font-size:12px;color:var(--muted)")}>
                      <span>{tf("Si per tap, last {n} · lab result", { n: last.length })}</span>
                      <span>{tf("predicted vs actual error: ± {x}", { x: fx(D.si_mae, 2) })}</span>
                    </div>
                    <svg
                      width="100%"
                      height="120"
                      viewBox="0 0 400 120"
                      preserveAspectRatio="none"
                      role="img"
                      aria-label="Silicon per tap against the spec limit and targets"
                      style={{ borderRadius: 8, border: "1px solid rgba(232, 212, 188, 0.14)" }}
                    >
                      <rect x="0" y="0" width="400" height="120" fill="#0d0b09" />
                      <line x1="0" y1={Y(sp.si[0])} x2="400" y2={Y(sp.si[0])} stroke="#f87171" strokeWidth="1.5" />
                      <line x1="0" y1={Y(cur)} x2="400" y2={Y(cur)} stroke="#9a8f82" strokeWidth="1.5" strokeDasharray="5 4" />
                      <line x1="0" y1={Y(nw)} x2="400" y2={Y(nw)} stroke="#4ade80" strokeWidth="1.5" strokeDasharray="5 4" />
                      {last.map((v, i) => (
                        <circle key={i} cx={(i / (last.length - 1)) * 390 + 5} cy={Y(v)} r="2.7" fill="#ffb84d" />
                      ))}
                    </svg>
                    <div style={S("display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;color:var(--muted)")}>
                      <span>
                        <span style={{ color: "#f87171" }}>—</span> {tf("spec limit {x}%", { x: sp.si[0] })}
                      </span>
                      <span>{tr("- - current target")}</span>
                      <span>
                        <span style={{ color: "#4ade80" }}>- -</span> {tr("new target")}
                      </span>
                      <span>{tr("gap above red line = safety margin")}</span>
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={S("margin-top:auto;font-size:13px;color:var(--muted)")}>{tr("Advice only. The operator decides.")}</div>
          </section>
        </div>
        <div style={S("display:flex;flex-direction:column;gap:16px")}>
          <DetailsBtn open={sd} onClick={() => setSd(!sd)} />
          {sd && (
            <div style={S(`${CARD};padding:24px;display:flex;flex-wrap:wrap;gap:32px`)}>
              <div style={S("flex:1 1 300px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("Safety rules")}</div>
                <Row pad={9} k={tr("Max recipe change")} v={`± ${Math.round(100 * D.rules.trust)}%`} />
                <Row pad={9} k={tr("Ore range accepted")} v={tf("seen in history, {a}–{b}%", { a: D.rules.bounds_pct[0], b: D.rules.bounds_pct[1] })} />
                <Row pad={9} k={tr("Risk Si below 16%")} v={`≤ ${100 * D.rules.max_risk}%`} />
                <Row pad={9} k={tr("Uncertain prediction")} v={tr("no advice")} />
              </div>
              <div style={S("flex:1 1 300px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("Twin results, 500 taps each")}</div>
                {twinRows.map(([f, v]) => (
                  <Row
                    pad={9}
                    key={f}
                    k={`${tr("Furnace")} ${f}`}
                    v={v.real && v.grade_safe ? tf("−{x} MWh/t · {k} of {n} test taps in spec", { x: fx(v.saving_mwh_per_t, 3), k: Math.round(v.in_spec_new * v.taps), n: v.taps }) : tr("no saving")}
                  />
                ))}
                <Row pad={9} k={tr("Other furnaces")} v={tr("not checked yet")} />
              </div>
              <div style={S("flex:1 1 300px;min-width:0;display:flex;flex-direction:column")}>
                <div style={S("font-size:13px;font-weight:600;color:var(--amber-bright);padding-bottom:6px")}>{tr("Pilot log")}</div>
                <Row pad={9} k={tr("Recommendations shown")} v={log ? log.shown : dash} />
                <Row pad={9} k={tr("Accepted")} v={log ? log.accepted : dash} />
                <Row pad={9} k={tr("Rejected, top reason")} v={log?.top_reject_reason ? tr(log.top_reject_reason) : dash} />
                <Row pad={9} k={tr("Predicted vs lab Si")} v={log?.predicted_vs_lab_si ?? dash} />
              </div>
            </div>
          )}
        </div>
      </main>
    </Shell>
  );
}
