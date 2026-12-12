# FurnaceMind — 3-Minute Live Demo Guide & Troubleshooting

## One-Command Startup

```bash
cd /Users/lukacho/Desktop/FurnaceMind-hackathon/mvp
./start_demo.sh
```

Wait ~3 seconds for both services to come up:
- **Dashboard:** `http://127.0.0.1:3000`
- **API Swagger Docs:** `http://127.0.0.1:8000/docs`

> Works **100% offline** — no `GEMINI_API_KEY`, no internet, and no plant network connection required during the demo.

---

## 3-Minute Live Demo Walkthrough (`3:00`)

### Step 1 — Framing & 12-Furnace Control Tower (`0:00–0:35`)
1. Point to the top disclosure banner: clearly state this is a **physics-based 12-furnace synthetic simulator calibrated to Zestafoni actuals** (`4.5–4.9 MWh/t [Contact]`, `12 installed [Verified] / 11 operating [Contact]`).
2. Point to the **ROI Strip**: `25.5–42.5 mln kWh/yr` (`3–5%`), `USD 1.4–2.7M/yr` energy savings at `USD 0.055–0.065/kWh`, `+USD 1M+/yr` Mn recovery, and `CO₂ avoided @ 0.18 kg/kWh [Assumption]`.
3. Show the **12-Furnace Control Tower**: 11 active furnaces + `F-12` in scheduled standby, live 5-second polling, and **Furnace #4 (`F-04`)** flashing **`⚠ Phase Imbalance Risk (45m lead)`**.

### Step 2 — Furnace Deep-Dive & Georgian Copilot (`0:35–1:25`)
1. Confirm **`F-04`** is selected (default on load; click any other furnace such as `F-10` rebuilt No. 26 to contrast efficiency scores).
2. Show the **3-Phase Current chart ($I_A, I_B, I_C$)** diverging over the last 60 minutes.
3. Show the **SEC chart**: blue LIMS lab dots stop **2+ hours ago** (reflecting the 2–4h lab delay), while the amber **Soft-Sensor** line continuously predicts SEC before lab results arrive.
4. Show the **Engine 1 SLSQP Burden Optimizer** panel: concrete deltas (`Coke`, `Quartzite`, `Dolomite`, `Transformer Tap`), **`SiMn65 In Spec`** badge, slag basicity `(CaO+MgO)/SiO₂`, and expected **`−kWh/t` + `$/h`**.
5. Read the **Georgian Copilot** explanation aloud (`ოპერატორის კოპილოტი`), then click **`Accept Recommendation`** to demonstrate human-in-the-loop logging with **zero PLC write-back**.

### Step 3 — 24h Multi-Furnace Energy Dispatch (`1:25–2:10`)
1. Scroll to **Engine 2 — 24h Multi-Furnace Energy Dispatch**.
2. Point out the blue **Vartsikhe HPP** area, amber **hourly tariff** bars peaking at `17:00–21:00`, dashed **Baseline MW** line, and green **PuLP MILP Optimized MW** line.
3. Highlight the chips: daily cost saved (`$/day`), **Peak Grid Import Reduction (`MWh`)**, and **Planned Pauses Shifted to Peak** (electrode burning / minor repairs moved out of daytime into evening peaks within the `±7%` safe thermal band).

### Step 4 — Interactive What-If Crisis Simulator (`2:10–2:50`)
1. In the **What-If Crisis Simulator** panel, click **`Winter Hydro −35 MW`** (or drag `Ore Moisture Shock` / `Phase Imbalance` live if a judge asks).
2. Show the live **Before vs After** tiles and bar chart: `Daily MWh`, `Daily USD`, `Daily CO₂ (0.18 kg/kWh [Assumption])`, annualized USD/CO₂ impact, and the Georgian summary below.
3. If a judge asks how the number is built: **the same crisis is applied to both sides** — traditional control and FurnaceMind — so the delta is the optimization value, not the crisis penalty. The programme saving is capped at the documented `3–5%` band, which keeps the annualized result inside `USD 1.4–2.7M/yr`.

### Step 5 — Pilot Close (`2:50–3:00`)
- Close cleanly: *"Zero hardware, read-only OT boundary, runs on-prem in the plant DMZ. Next step is a 6-week pilot on 1–2 furnaces → USD 5–10k/mo SaaS + 10–15% Year-1 gain-share."*

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Address already in use` on port `8000` or `3000` | Previous server still running | Run `lsof -ti:8000,3000 \| xargs kill -9` then re-run `./start_demo.sh` |
| Red banner: `Backend connection issue` | Backend stopped or slow boot | Check `curl http://127.0.0.1:8000/api/health`; restart `./start_demo.sh` |
| Need to regenerate data or retrain ML | After changing physics parameters | Run `make data && make train && make test` |
| Want Gemini API wording in Georgian Copilot | Optional live LLM mode | Export `GEMINI_API_KEY=...` before running `./start_demo.sh` (automatically falls back offline if key is absent or network fails) |
