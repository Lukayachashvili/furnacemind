"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Any } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { CARD, MONO, S, fx, n0 } from "@/lib/ui";

const BASE_TAPS_PER_SEC = 8; // 1x speed: 500 taps in about a minute; drawn at the display refresh rate, progress is time-based
const SPEEDS = [0.5, 1, 2, 4];
const CYCLE = 30; // the furnace picture repeats every 30 taps (about 4 s at 1x): slow, readable motion instead of one flicker per tap
const WINDOW = 60; // taps shown in the Si strip

type Pre = { cumMwh: number[]; cumT: number[]; cumLow: number[]; cumSpec: number[]; si: number[] };
function prefix(arm: Any): Pre {
  const n = arm.mwh.length;
  const cumMwh = [0],
    cumT = [0],
    cumLow = [0],
    cumSpec = [0];
  for (let i = 0; i < n; i++) {
    cumMwh.push(cumMwh[i] + arm.mwh[i]);
    cumT.push(cumT[i] + arm.metal_t[i]);
    cumLow.push(cumLow[i] + (arm.metal_Si[i] < 16 ? 1 : 0));
    cumSpec.push(cumSpec[i] + (arm.in_spec[i] ? 1 : 0));
  }
  return { cumMwh, cumT, cumLow, cumSpec, si: arm.metal_Si };
}

/** Sums at fractional progress p (taps): whole taps exactly, the running tap interpolated so numbers move smoothly. */
function at(pre: Pre, p: number) {
  const i = Math.min(Math.floor(p), pre.cumMwh.length - 1),
    f = p - i,
    j = Math.min(i + 1, pre.cumMwh.length - 1);
  const mwh = pre.cumMwh[i] + (pre.cumMwh[j] - pre.cumMwh[i]) * f,
    tons = pre.cumT[i] + (pre.cumT[j] - pre.cumT[i]) * f;
  return { i, mwh, tons, perT: tons > 0 ? mwh / tons : 0, low: pre.cumLow[i], spec: pre.cumSpec[i] };
}

const ease = (x: number) => x * x * (3 - 2 * x);
function Furnace({ cyc, tm, running, accent }: { cyc: number; tm: number; running: boolean; accent?: boolean }) {
  const clipId = useId();
  const sink = cyc < 0.88 ? cyc / 0.88 : 1 - ease((cyc - 0.88) / 0.12);
  const top = 74 + 30 * sink;
  const breath = 0.5 + 0.5 * Math.sin(tm * 2.0);
  const glow = running ? 0.62 + 0.36 * breath : 0.4;
  const pour = cyc > 0.86 && cyc < 0.99 ? Math.sin((Math.PI * (cyc - 0.86)) / 0.13) : 0;
  const ladle = cyc > 0.86 ? Math.min(1, (cyc - 0.86) / 0.13) : 0;
  const wave = (x: number) => (Math.sin(x / 17 + tm * 0.8) + Math.sin(x / 9 - tm * 0.5)) * 1.6;
  const surface = Array.from({ length: 11 }, (_, i) => `${i === 0 ? "M" : "L"}${34 + i * 19.2},${(top + wave(34 + i * 19.2)).toFixed(1)}`).join(" ");
  return (
    <svg width="230" height="160" viewBox="0 0 300 208" aria-hidden="true" style={{ flex: "none" }} shapeRendering="geometricPrecision">
      {[84, 142, 200].map((x) => (
        <g key={x}>
          <rect x={x} y="8" width="16" height="96" rx="3" fill="#9d9184" />
          <rect x={x - 4} y="3" width="24" height="9" rx="2.5" fill="#f3ede4" />
          <circle cx={x + 8} cy="108" r="10" fill={accent ? "#c084fc" : "#ff8c24"} opacity={glow * 0.55} />
          <circle cx={x + 8} cy="108" r="5" fill="#ffe8a3" opacity={glow * 0.9} />
        </g>
      ))}
      <path
        d="M38 70 L250 70 L238 176 Q144 196 50 176 Z"
        fill="#13110f"
        stroke={accent ? "#ffb84d" : "rgba(232, 212, 188, 0.42)"}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <clipPath id={clipId}>
        <path d="M41 73 L247 73 L235 173 Q144 192 53 173 Z" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <path d={`${surface} L250,200 L34,200 Z`} fill="#27211c" />
        <path d={surface} fill="none" stroke="#6b5d52" strokeWidth="2.5" strokeLinejoin="round" />
        {[
          [70, 0.0],
          [120, 0.35],
          [168, 0.7],
          [214, 0.15],
        ].map(([x, o], i) => (
          <circle key={i} cx={x} cy={top + 14 + ((sink + o) % 1) * 42} r="3.2" fill="#574c42" opacity="0.95" />
        ))}
        <ellipse cx="144" cy="160" rx="88" ry="18" fill="#ea4c0d" opacity={glow * 0.85} />
        <ellipse cx="144" cy="160" rx="74" ry="13" fill="#ff8c24" opacity={glow} />
        <ellipse cx="144" cy="160" rx="44" ry="7" fill="#ffe08a" opacity={glow} />
      </g>
      <path d="M236 160 L268 172" stroke="rgba(232, 212, 188, 0.65)" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="262" y="172" width="9" height={pour * 20} fill="#ff8c24" rx="2" />
      <path d="M248 204 L255 186 L285 186 L292 204 Z" fill="#1b1714" stroke="rgba(232, 212, 188, 0.5)" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="256" y={204 - 16 * ladle} width="28" height={16 * ladle} fill="#ff8c24" opacity={0.95} />
    </svg>
  );
}

function SiStrip({ pre, p, target, accent }: { pre: Pre; p: number; target: number; accent?: boolean }) {
  const W = 400,
    H = 60,
    y = (v: number) => Math.max(1, Math.min(H - 1, H - ((v - 16) / 3) * H));
  const pts: string[] = [];
  const start = Math.max(0, Math.floor(p) - WINDOW - 1);
  for (let k = start; k <= Math.min(Math.floor(p), pre.si.length - 1); k++) {
    const x = ((k - (p - WINDOW)) / WINDOW) * W;
    pts.push(`${x.toFixed(1)},${y(pre.si[k]).toFixed(1)}`);
  }
  return (
    <svg
      width="100%"
      height="64"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Silicon per tap inside the spec band"
      shapeRendering="geometricPrecision"
      style={{ borderRadius: 8, border: "1px solid rgba(232, 212, 188, 0.12)" }}
    >
      <rect x="0" y="0" width={W} height={H} fill="#0d0b09" />
      <rect x="0" y="0" width={W} height={H} fill="rgba(34, 197, 94, 0.08)" />
      <line x1="0" x2={W} y1={y(target)} y2={y(target)} stroke="#ffb84d" strokeWidth="1.3" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
      <line x1="0" x2={W} y1={H - 1} y2={H - 1} stroke="#f87171" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      {pts.length > 1 && (
        <polyline
          points={pts.join(" ")}
          fill="none"
          stroke={accent ? "#4ade80" : "#f5efe6"}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}

type Labels = { target: string; metal: string; mwht: string; mwh: string; si: string; counts: (low: number, spec: number, n: number) => string };

function Side({
  title,
  target,
  pre,
  p,
  tm,
  running,
  labels,
  accent,
}: {
  title: string;
  target: number;
  pre: Pre;
  p: number;
  tm: number;
  running: boolean;
  labels: Labels;
  accent?: boolean;
}) {
  const v = at(pre, p);
  const cyc = (p % CYCLE) / CYCLE;
  return (
    <div
      style={S(
        `flex:1 1 440px;min-width:0;${CARD};${accent ? "border-color:rgba(255, 184, 77, 0.34)" : ""};padding:20px;display:flex;flex-direction:column;gap:14px`
      )}
    >
      <div style={S("display:flex;justify-content:space-between;align-items:baseline;gap:12px")}>
        <div style={S(`font-size:17px;font-weight:600;color:${accent ? "var(--amber-bright)" : "var(--text)"}`)}>{title}</div>
        <div style={S(`font-size:13px;color:var(--muted);${MONO}`)}>{labels.target}</div>
      </div>
      <div style={S("display:flex;align-items:center;gap:18px")}>
        <Furnace cyc={cyc} tm={tm} running={running} accent={accent} />
        <div style={S("flex:1;min-width:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px")}>
          {[
            [labels.metal, n0(v.tons)],
            [labels.mwht, fx(v.perT, 3)],
            [labels.mwh, n0(v.mwh)],
          ].map(([k, val]) => (
            <div key={k} style={S("display:flex;flex-direction:column;gap:2px")}>
              <span style={S("font-size:12px;color:var(--muted)")}>{k}</span>
              <span style={S(`font-size:20px;font-weight:600;color:var(--text);${MONO}`)}>{val}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={S("display:flex;flex-direction:column;gap:6px")}>
        <div style={S("display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--muted)")}>
          <span>{labels.si}</span>
          <span>{labels.counts(v.low, v.spec, v.i)}</span>
        </div>
        <SiStrip pre={pre} p={p} target={target} accent={accent} />
      </div>
    </div>
  );
}

export function TwinRace({
  arms,
  taps,
  tapsPerDay,
  price,
  run,
  resetToken,
  onFinish,
}: {
  arms: Any;
  taps: number;
  tapsPerDay: number;
  price: number;
  run: boolean;
  resetToken: number;
  onFinish: () => void;
}) {
  const { tr, tf } = useT();
  const pre = useMemo(() => ({ u: prefix(arms.usual), r: prefix(arms.recommended) }), [arms]);
  const [p, setP] = useState(0);
  const [tm, setTm] = useState(0);
  const [speed, setSpeed] = useState(1);
  const pRef = useRef(0);
  const tmRef = useRef(0);
  const speedRef = useRef(1);
  speedRef.current = speed;
  const finished = useRef(false);
  const runRef = useRef(run);
  runRef.current = run;

  useEffect(() => {
    pRef.current = 0;
    tmRef.current = 0;
    finished.current = false;
    setP(0);
    setTm(0);
  }, [resetToken]);
  useEffect(() => {
    if (!run) return;
    let raf = 0,
      last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (pRef.current < taps) pRef.current = Math.min(taps, pRef.current + dt * BASE_TAPS_PER_SEC * speedRef.current);
      tmRef.current += dt;
      setP(pRef.current);
      setTm(tmRef.current);
      if (pRef.current >= taps) {
        if (!finished.current) {
          finished.current = true;
          onFinish();
        }
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, taps]);

  const A = at(pre.u, p),
    B = at(pre.r, p);
  const dPerT = p > 0 ? A.perT - B.perT : 0; // MWh/t, usual minus FurnaceMind
  const saved = dPerT * B.tons; // per tonne x FurnaceMind tonnes: no credit for making less metal
  const months = taps / tapsPerDay / 30.4;
  const L = (title: string, target: number) => ({
    target: tf("Si target {x}%", { x: fx(target, 2) }),
    metal: tr("Metal, t"),
    mwht: tr("MWh/t"),
    mwh: tr("MWh"),
    si: tr("Si per tap · spec 16–19%"),
    counts: (low: number, spec: number, n: number) => `${tf("below 16%: {a} of {b}", { a: low, b: n })} · ${tf("in spec: {a} of {b}", { a: spec, b: n })}`,
  });
  return (
    <div style={S("display:flex;flex-direction:column;gap:16px;margin-top:-12px")}>
      <div style={S("display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px")}>
        <div style={S("flex:1 1 240px;display:flex;flex-direction:column;gap:6px")}>
          <div style={S("display:flex;justify-content:space-between;font-size:12px;color:var(--muted)")}>
            <span>{tf("{a} of {b} taps", { a: Math.floor(p), b: taps })}</span>
            <span className="mono">{Math.round((100 * p) / taps)}%</span>
          </div>
          <div style={S("height:6px;border-radius:3px;background:var(--surface-alt);border:1px solid var(--border);overflow:hidden")}>
            <div
              style={{
                height: "100%",
                width: `${(100 * p) / taps}%`,
                background: "linear-gradient(90deg, #ff7b1c, #ffb84d)",
                borderRadius: 3,
              }}
            />
          </div>
        </div>
        <div
          role="group"
          aria-label={tr("Speed")}
          style={S("display:flex;gap:2px;border:1px solid var(--border-strong);border-radius:999px;padding:3px;background:var(--surface-inset)")}
        >
          {SPEEDS.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => setSpeed(s)}
              aria-pressed={speed === s}
              style={S(
                `min-height:28px;min-width:40px;padding:0 8px;font:inherit;font-size:12px;border:none;border-radius:999px;cursor:pointer;${
                  speed === s
                    ? "background:linear-gradient(135deg, #ffd07b 0%, #ff7b1c 100%);color:#120d09;font-weight:700"
                    : "background:none;color:var(--muted)"
                }`
              )}
            >
              {s}×
            </button>
          ))}
        </div>
      </div>
      <div style={S("display:flex;flex-wrap:wrap;gap:20px")}>
        <Side title={tr("Usual recipe")} target={arms.usual.si_target} pre={pre.u} p={p} tm={tm} running={run && p < taps} labels={L("", arms.usual.si_target)} />
        <Side title="FurnaceMind" target={arms.recommended.si_target} pre={pre.r} p={p} tm={tm} running={run && p < taps} labels={L("", arms.recommended.si_target)} accent />
      </div>
      <div
        style={S(
          "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 24px;padding:20px 24px;border-radius:14px;background:linear-gradient(135deg, rgba(255, 123, 28, 0.16) 0%, rgba(20, 16, 13, 0.98) 55%, rgba(192, 132, 252, 0.12) 100%);border:1px solid rgba(255, 184, 77, 0.36);box-shadow:var(--shadow-card);color:var(--text)"
        )}
      >
        <div style={S("display:flex;flex-direction:column;gap:4px")}>
          <span style={S("font-size:13px;color:var(--text-secondary)")}>{tr("Saved so far · per tonne of metal, grade held")}</span>
          <span style={S(`font-size:28px;font-weight:700;letter-spacing:-0.02em;color:var(--amber-bright);${MONO}`)}>
            {tf("{x} MWh · ₾{y}", { x: saved.toFixed(1), y: n0(saved * price) })}
          </span>
          <span style={S(`font-size:12px;color:var(--muted);${MONO}`)}>{tf("{d} MWh/t × {t} t of FurnaceMind metal", { d: dPerT.toFixed(3), t: n0(B.tons) })}</span>
        </div>
        <span style={S(`font-size:14px;color:var(--text-secondary);${MONO}`)}>{tf("one furnace · {n} taps ≈ {m} months", { n: taps, m: Math.round(months) })}</span>
      </div>
    </div>
  );
}
