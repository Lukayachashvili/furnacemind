# FurnaceMind — 48-Hour Hackathon MVP

**FurnaceMind** is a software-only, read-only, advisory (human-in-the-loop) **Closed-Loop Furnace & Energy Copilot** for ferroalloy smelters.

This repository is a complete runnable vertical slice matching `FurnaceMind — Business Plan` and `FurnaceMind — How the Furnace Works and Where We Come In`, built to run **100% offline** with zero API keys or external plant network access.

---

## Architecture

```
[Synthetic 12-Furnace SAF Physics Engine]
   ├── 90-day 30-min historical DB (SQLite, strict 2–4h LIMS delay — zero leakage)
   └── Live 1-min telemetry generator (U, I, R=U/I, cosφ, tap, electrode depth, burden)
           │
           ▼
[Backend — Python 3.13 + FastAPI (port 8000)]
   ├── Engine 1A: Physics-Informed ML Soft-Sensor (LightGBM / sklearn HistGBR fallback)
   │              → Predicts SEC (kWh/t) & Mn recovery (%) BEFORE 2–4h lab arrival
   ├── Engine 1B: Burden Recipe Optimizer (SciPy SLSQP)
   │              → Optimizes ore/quartzite/coke/dolomite + tap under SiMn65 & basicity constraints
   ├── Engine 1C: Georgian Operator Copilot (offline deterministic + optional GEMINI_API_KEY hook)
   ├── Engine 2 : 24h Multi-Furnace Energy Orchestrator (PuLP MILP CBC / greedy fallback)
   │              → Schedules 12 furnaces × 24h within ±5–8% thermal band + Vartsikhe HPP + tariffs
   └── What-If Crisis Simulator (before/after kWh, USD, CO₂ @ 0.18 kg/kWh)
           │
           ▼
[Frontend — Next.js 15 + TypeScript + Recharts (port 3000)]
   └── Dark industrial Control Tower, Furnace Deep-Dive, 24h Dispatch, What-If & ROI Strip (5s polling)
```

---

## Quick Start

### One-command demo launch
```bash
cd /Users/lukacho/Desktop/FurnaceMind-hackathon/mvp
chmod +x start_demo.sh
./start_demo.sh
```
On a fresh clone the script creates the Python venv, installs dependencies, trains the models, and builds the frontend automatically on first run (a few minutes).
Open **`http://127.0.0.1:3000`** (Backend API docs: **`http://127.0.0.1:8000/docs`**).

### Manual commands (via `Makefile`)
```bash
make data      # Generate frozen 90-day synthetic dataset (51,744 rows, 2–4h lab delay)
make train     # Train SEC & Mn-recovery soft-sensors (chronological 80/20 split)
make test      # Run full FastAPI TestClient pytest suite (11 tests)
make build-fe  # Production Next.js TypeScript build
make demo      # Launch both backend (8000) and frontend (3000)
```

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service status, ML backend, PuLP solver, furnace counts |
| `GET` | `/api/furnaces` | 12-furnace Control Tower snapshot (MW, SEC, score, alerts) |
| `GET` | `/api/furnaces/{id}/series?minutes=180` | Live 1-min 3-phase telemetry + pre-lab SEC vs delayed LIMS dots |
| `GET` | `/api/furnaces/{id}/recommendation` | SciPy SLSQP SiMn65 burden recommendation + Georgian copilot |
| `GET` | `/api/energy/dispatch` | 24h PuLP MILP schedule (baseline vs optimized, tariffs, Vartsikhe HPP) |
| `POST` | `/api/whatif` | Interactive crisis simulation (before/after kWh, USD, CO₂) |
| `GET` | `/api/roi` | Annualized Zestafoni-scale ROI & commercial summary |
| `GET` | `/api/model/metrics` | Chronological test MAE/RMSE/R² and top feature importances |

---

## Transparency: What Is Verified vs Synthetic / `[Assumption]`

No public melt-by-melt silicomanganese dataset exists. This MVP keeps verified facts and synthetic modeling assumptions strictly separated:

- **Plant facts used for calibration:**
  - `12` electric arc furnaces listed on company site `[Verified]`; `11` operating `[Contact]`.
  - Furnace No. 26 rated `22.5 MW` `[Verified]`; Vartsikhe HPP cascade `184 MW`, `~1.0 bln kWh/yr` projected, run-of-river `[Verified]`.
  - Zestafoni actual SEC range `4.5–4.9 MWh/t` `[Contact]` vs `3,800–4,500+ kWh/t` industry benchmark `[Industry]`.
  - Zestafoni electricity consumption `808 mln kWh` in 11M 2023 `[Verified]` (`700 mln–1 bln kWh/yr` operating range).
- **Synthetic / `[Assumption]` elements in this MVP:**
  - All 1-min PLC/SCADA waveforms, ore batch drifts, furnace-specific efficiency offsets, and hourly Vartsikhe/tariff curves are generated synthetically and calibrated to the figures above.
  - The **Control Tower MW snapshot is an instantaneous high-load moment**. Annual figures are anchored to the `850 mln kWh/yr` midpoint (≈46% implied annual utilization), so do not extrapolate the live MW by 8,760 hours.
  - The **What-If simulator applies the same stress scenario to both sides** (traditional control vs FurnaceMind); the reported saving is the optimization delta, capped at the documented 3–5% band so annualized results stay inside `USD 1.4–2.7M/yr`.
  - Economic parameters (`USD 0.055–0.065/kWh` weighted tariff, `3–5%` energy saving = `USD 1.4–2.7M/yr`, `+1–1.5%` Mn recovery = `USD 1M+/yr`, `0.18 kg CO₂/kWh` Georgia grid factor, `±5–8%` thermal band, `6-week pilot → USD 5–10k/mo SaaS + 10–15% Yr-1 gain-share`) are explicitly marked `[Assumption]` / `[To validate in pilot]`.

---

## Transitioning From Synthetic MVP to Real Plant Data (6-Week Pilot)

1. **Replace `app/sim/generate.py` with a read-only OT connector:** Connect via read-only OPC UA / Modbus TCP client, mirrored SCADA historian SQL view, or scheduled SFTP/CSV batch exports (zero PLC write-back).
2. **Map LIMS lab schema:** Ingest historical 12–24 month ore assays, metal Mn/Si/C, slag MnO/basicity, and actual tap-to-lab timestamps.
3. **Lock technologist constraints:** Replace default `SiMn65` bounds, basicity `[0.65, 0.84]`, and `±5–8%` thermal power bands in `app/optim/burden.py` and `app/optim/dispatch.py` with plant-signed limits.
4. **Integrate real energy feeds:** Connect daily Vartsikhe HPP inflow/generation forecasts and ESCO/GENEX hourly tariffs in `app/sim/tariffs.py`.
5. **Deploy on-premise:** Package the FastAPI + DuckDB/SQLite + Next.js services via Docker inside the plant's OT/DMZ server so proprietary recipes never leave the site.
