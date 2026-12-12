# FurnaceMind — MVP Guide (`EN / KA`)

**Language / ენა:** [English](#english) · [ქართული](#ქართული)

---

## English

**FurnaceMind** is a software-only, read-only, advisory (human-in-the-loop) **Closed-Loop Furnace & Energy Copilot** for ferroalloy smelters.

This `mvp/` directory is a complete runnable vertical slice matching the [Business Plan](../docs/business-plan.md) and [How the Furnace Works](../docs/how-the-furnace-works.md), built to run **100% offline** with zero API keys or external plant network access.

### Architecture

```
[Synthetic 12-Furnace SAF Physics Engine]
   ├── 90-day 30-min historical DB (SQLite, strict 2–4h LIMS delay — zero leakage)
   └── Live 1-min telemetry generator (U, I, R=U/I, cosφ, tap, electrode depth, burden)
           │
           ▼
[Backend — Python 3.13 + FastAPI (port 8001)]
   ├── Engine 1A: Physics-Informed ML Soft-Sensor (LightGBM / sklearn HistGBR fallback)
   │              → Predicts SEC (kWh/t) & Mn recovery (%) BEFORE 2–4h lab arrival
   ├── Engine 1B: Burden Recipe Optimizer (SciPy SLSQP)
   │              → Optimizes ore/quartzite/coke/dolomite + tap under SiMn65 & basicity constraints
   ├── Engine 1C: Bilingual Operator Copilot & Status Action Checklists (EN / KA, offline deterministic)
   ├── Engine 2 : 24h Multi-Furnace Energy Orchestrator (PuLP MILP / greedy fallback)
   │              → Schedules load within ±5–8% thermal band + Vartsikhe HPP + hourly tariffs
   └── What-If Crisis Simulator (before/after kWh, USD, CO₂ @ 0.18 kg/kWh)
           │
           ▼
[Frontend — Next.js 15 + TypeScript + Recharts (port 3001)]
   └── Bilingual EN | ქარ Industrial Control Room (5 enumerated furnaces covering Optimal,
       Watch, Alert & Reserve; multi-furnace simultaneous open; Dispatch & Simulator tabs)
```

### Quick Start

```bash
cd mvp
chmod +x start_demo.sh
./start_demo.sh
```

- Dashboard: `http://127.0.0.1:3001`
- Backend API docs: `http://127.0.0.1:8001/docs`

```bash
make data      # Generate frozen 90-day synthetic dataset (51,744 rows, 2–4h lab delay)
make train     # Train SEC & Mn-recovery soft-sensors (chronological 80/20 split)
make test      # Run full FastAPI pytest suite (15 tests)
make build-fe  # Production Next.js TypeScript build
make demo      # Launch both backend (8001) and frontend (3001)
```

Frontend i18n unit tests:

```bash
cd mvp/frontend
node --test src/lib/i18n.test.ts
```

### API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service status, ML backend, PuLP solver, furnace counts |
| `GET` | `/api/furnaces` | Live fleet snapshot (MW, SEC, score, status, alerts) |
| `GET` | `/api/furnaces/{id}/series?minutes=180` | Live 1-min 3-phase telemetry + pre-lab SEC vs delayed LIMS dots |
| `GET` | `/api/furnaces/{id}/recommendation` | SciPy SLSQP SiMn65 burden recipe + EN/KA copilot, drivers & action checklists |
| `GET` | `/api/energy/dispatch` | 24h PuLP MILP schedule (baseline vs optimized, tariffs, Vartsikhe HPP) |
| `POST` | `/api/whatif` | Interactive crisis simulation (before/after kWh, USD, CO₂, EN/KA brief) |
| `GET` | `/api/roi` | Annualized Zestafoni-scale ROI & commercial summary |
| `GET` | `/api/model/metrics` | Chronological test MAE/RMSE/R² and top feature importances |

### Verified vs Synthetic / `[Assumption]`

- **Plant facts used for calibration:** `12` electric arc furnaces listed (`[Verified]`), `11` operating (`[Contact]`), Furnace No. 26 rated `22.5 MW` (`[Verified]`), Vartsikhe HPP `184 MW` run-of-river (`[Verified]`), Zestafoni actual SEC `4.5–4.9 MWh/t` (`[Contact]`) vs `3,800–4,500+ kWh/t` benchmark (`[Industry]`), `808 mln kWh` in 11M 2023 (`[Verified]`).
- **Synthetic / `[Assumption]`:** All 1-min waveforms, ore drifts, and hourly tariff/hydro curves are synthetically generated and calibrated to the figures above. What-If applies the same crisis to both sides and caps savings inside the `3–5%` (`USD 1.4–2.7M/yr`) programme band.

### Transitioning to Real Plant Data (6-Week Pilot)

1. Replace `app/sim/generate.py` with a read-only OT connector (OPC UA / Modbus TCP / mirrored SCADA SQL / CSV — zero PLC write-back).
2. Map LIMS lab schema (12–24 months historical ore, metal, slag assays & timestamps).
3. Lock plant-signed `SiMn65`, basicity `[0.65, 0.84]`, and `±5–8%` thermal band limits.
4. Connect daily Vartsikhe HPP forecasts and ESCO/GENEX hourly tariffs.
5. Deploy containerized backend + frontend on-premise inside the plant DMZ.

---

## ქართული

**FurnaceMind** არის მხოლოდ პროგრამული, წაკითხვის რეჟიმის (**read-only**) და ოპერატორის კონტროლზე აგებული **ღუმელებისა და ენერგიის დახურული ციკლის კოპილოტი** ფეროშენადნობთა ქარხნებისთვის.

`mvp/` საქაღალდე წარმოადგენს სრულად გაშვებად პროტოტიპს, რომელიც შეესაბამება [ბიზნეს გეგმას](../docs/business-plan.md) და [ტექნიკურ გზამკვლევს](../docs/how-the-furnace-works.md) და მუშაობს **100% ოფლაინ** — API გასაღებისა და ქარხნის ქსელის გარეშე.

### სწრაფი გაშვება

```bash
cd mvp
chmod +x start_demo.sh
./start_demo.sh
```

- სამართავი პანელი: `http://127.0.0.1:3001`
- Backend API დოკუმენტაცია: `http://127.0.0.1:8001/docs`

### ძირითადი კომპონენტები

- **Backend (Python 3.13 + FastAPI):** სოფტ-სენსორი (SEC და Mn ამოკრეფა ლაბორატორიამდე), `SciPy SLSQP` შიხტის ოპტიმიზატორი (`SiMn65` და წიდის ფუძიანობის დაცვით), ორენოვანი (`EN / KA`) ოპერატორის კოპილოტი და სტატუსზე მორგებული **„რა უნდა გაკეთდეს“** ინსტრუქციები, `PuLP MILP` 24-საათიანი ენერგიის დისპეტჩერი და What-If კრიზისის სიმულატორი (**15 pytest ტესტი**).
- **Frontend (Next.js 15 + TypeScript + Recharts):** ფიქსირებული სტრუქტურის ორენოვანი (`EN | ქარ`) სამართავი პანელი — 5 დანომრილი ღუმელის ლოგო ოთხივე სტატუსით (**ოპტიმალური**, **დაკვირვება**, **განგაში**, **რეზერვი**), რამდენიმე ღუმელის ერთდროულად გახსნა და ცალკე ჩანართები 24სთ განრიგისა და სიმულატორისთვის (**10 i18n ტესტი**).

### გამჭვირვალობა (დადასტურებული vs სინთეზური)

- **კალიბრაციისთვის გამოყენებული ფაქტები:** `12` დამონტაჟებული (`[Verified]`) / `11` მუშა (`[Contact]`) ღუმელი, №26 ღუმელი `22.5 მგვტ` (`[Verified]`), ვარციხის ჰესი `184 მგვტ` (`[Verified]`), ზესტაფონის რეალური SEC `4.5–4.9 მგვტ·სთ/ტ` (`[Contact]`), `808 მლნ კვტ·სთ` 2023 წლის 11 თვეში (`[Verified]`).
- **სინთეზური / `[Assumption]`:** 1-წუთიანი ტელემეტრია, მადნის ცვალებადობა და ტარიფის/ჰესის პროფილები სინთეზურად არის გენერირებული. What-If სიმულატორი ერთსა და იმავე კრიზისს ორივე მხარეს უყენებს და დაზოგვას ზღუდავს დოკუმენტირებული `3–5%` (`USD 1.4–2.7M/წ`) დიაპაზონით.

### გადასვლა რეალურ საწარმოო მონაცემებზე (6-კვირიანი პილოტი)

1. `app/sim/generate.py`-ის ჩანაცვლება მხოლოდ წაკითხვის OT კონექტორით (OPC UA / Modbus TCP / SCADA SQL / CSV — PLC-ზე ჩაწერის გარეშე).
2. LIMS ლაბორატორიული სქემის დაკავშირება (12–24 თვის ისტორიული ანალიზები).
3. ქარხნის ტექნოლოგების მიერ დამტკიცებული `SiMn65`, ფუძიანობის `[0.65, 0.84]` და `±5–8%` თერმული ზღვრების ჩაკეტვა.
4. ვარციხის ჰესისა და ESCO/GENEX საათობრივი ტარიფების მიერთება.
5. კონტეინერიზებული განთავსება ქარხნის შიდა DMZ სერვერზე.
