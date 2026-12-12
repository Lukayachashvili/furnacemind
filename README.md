# FurnaceMind

Software-only, read-only **Closed-Loop Furnace & Energy Copilot** for ferroalloy smelters, built for the 2-day industrial hackathon around Zestafoni Ferroalloys (Georgian Manganese).

FurnaceMind ingests existing PLC/SCADA telemetry, delayed LIMS assays, and hourly power tariffs plus Vartsikhe HPP forecasts, then runs two advisory engines:

1. **Metallurgical Soft-Sensor & Burden Optimizer** — predicts SEC, alloy chemistry, and slag MnO loss before the lab returns; recommends concrete burden and transformer-tap setpoints with a Georgian operator explanation.
2. **Multi-Furnace Energy Orchestrator** — schedules the 12-furnace fleet inside a safe thermal band to cut peak-tariff imports and aligns planned pauses with expensive hours.

**No new hardware. No PLC write-back. Human-in-the-loop.**

## Repository layout

| Path | What it is |
| --- | --- |
| [`mvp/`](mvp/) | Runnable 48-hour MVP: FastAPI backend + Next.js dashboard |
| [`pitch-deck.md`](pitch-deck.md) | 12-slide, 4-minute pitch + judge Q&A + live demo script |
| [`docs/business-plan.md`](docs/business-plan.md) | Business plan, ROI math, GTM, pilot KPIs |
| [`docs/how-the-furnace-works.md`](docs/how-the-furnace-works.md) | Process metallurgy, physics, IT/OT architecture, build guide |

## Quick start

```bash
cd mvp
./start_demo.sh
```

- Dashboard: <http://127.0.0.1:3000>
- API docs: <http://127.0.0.1:8000/docs>

The first run bootstraps the Python venv, installs dependencies, generates the synthetic dataset, trains both soft-sensors, and builds the frontend. Everything runs offline — no API key or plant network required.

## What is verified vs synthetic

The demo uses a physics-based synthetic 12-furnace dataset calibrated to public and contact figures for Zestafoni (`4.5–4.9 MWh/t` actual, `12 installed / 11 operating`, `700 mln–1 bln kWh/yr`). Every plant-specific or economic parameter is labelled `[Verified]`, `[Contact]`, `[Industry]`, `[Assumption]`, or `[To validate in pilot]` in the docs.

The demo does **not** use confidential plant data and makes no production-control claim.

## Headline economics `[Assumption]`

- `3–5%` energy reduction on `850 mln kWh/yr` = `25.5–42.5 mln kWh/yr`
- At `USD 0.055–0.065/kWh` = **USD 1.4–2.7M/yr**
- Plus `+1–1.5%` Mn recovery = **USD 1M+/yr**
- Commercial model: 6-week pilot on 1–2 furnaces → `USD 5–10k/mo` SaaS + `10–15%` Year-1 gain-share

## Verification

- `pytest`: **11 passed**
- `npm run build`: production build passes
- ML: SEC **R² 0.939 / MAE 36.1 kWh/t**; Mn recovery **R² 0.893**
- Dispatch: **−3.24%** daily cost, **−136.7 MWh** peak import on the modeled peak day

## Status

Hackathon prototype. Not for production control. A pilot requires plant-signed constraints, read-only OT integration, and an agreed M&V protocol.
