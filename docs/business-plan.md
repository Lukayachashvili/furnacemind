# FurnaceMind — Business Plan (`EN / KA`)

**Language / ენა:** [English](#english) · [ქართული](#ქართული)

Dec 12, 2026 · FurnaceMind Team

---

## English

### One-liner

**FurnaceMind is a software-only Closed-Loop Furnace & Energy Copilot for ferroalloy smelters — combining physics-informed metallurgical soft-sensing with multi-furnace energy orchestration on existing plant data, with zero new hardware.**

30-second version: Submerged arc ferroalloy furnaces are among the most electricity-intensive assets in heavy industry. Silicomanganese (SiMn) requires 3,800–4,500+ kWh/t \[Industry\], and at Zestafoni — Georgia's largest ferroalloy plant consuming 700 mln–1 bln kWh/yr — the same furnaces range from 4.5 to 4.9 MWh/t \[Contact\] without systematic energy optimization or peak-tariff scheduling. Industry giants like Kazchrome and Eramet are building AI furnace systems in-house \[Verified\], leaving 500+ mid-size and regional ferroalloy plants globally behind. FurnaceMind connects read-only to existing PLC/SCADA telemetry, LIMS lab records, and hourly power tariffs/hydro forecasts to run two engines: (1) a **Metallurgical Soft-Sensor & Burden Optimizer** that predicts chemistry, slag MnO loss, and SEC before lab results arrive and gives operators concrete 15–30 min advisory setpoints, and (2) a **Multi-Furnace Energy Orchestrator** that schedules a 12-furnace fleet within a safe ±5–8% thermal band to avoid peak-tariff purchases. At Zestafoni scale, a 3–5% energy cut saves **USD 1.4–2.7M/yr**, with an additional **USD 1M+/yr** from +1–1.5% manganese recovery \[Assumption\]. We start with a 6-week pilot on 1–2 furnaces, then monetize via **USD 5–10k/month SaaS + 10–15% gain-share on verified first-year savings**.

Labels used in this doc: **\[Verified\]** published source; **\[Contact\]** confirmed by a smelter at Zestafoni; **\[Industry\]** standard ferroalloy practice; **\[Assumption\]** our calculation, model target, or commercial plan; **\[To validate in pilot\]** plant-specific detail to confirm during the 6-week pilot.

## Problem

Ferroalloy producers are price-takers on world markets; cost per ton — driven by ore recovery and electricity — determines who survives.

- **Electricity is a massive, volatile cost.** Silicomanganese smelting requires 3,800–4,500+ kWh/t \[Industry\]. Electricity is 15–20% of cost where power is cheap \[Verified\], 53% at Ukraine's Zaporizhzhia plant \[Verified\], and 40–70% across India's ferroalloy sector \[Verified\].
- **Margin pressure is shutting plants down.** Georgia has ~20 ferroalloy producers; more than half halted and the rest cut output \[Verified\], with smaller grid-buying plants stopping specifically over power costs \[Verified\]. Zestafoni cut output 60% in October 2024 and stopped from November 2024 to March 2025 \[Verified\].
- **High energy spread and hidden manganese loss.** At Zestafoni (12 electric arc furnaces installed \[Verified\], 11 currently operating \[Contact\], consuming 700 mln–1 bln kWh/yr; 808M kWh in 11M 2023 \[Verified\]), specific energy consumption (SEC) ranges from 4.5 to 4.9 MWh/t \[Contact\] — a ~9% spread. Quality is well controlled \[Contact\], but recipes are not optimized for minimum kWh/t or minimum MnO loss to slag \[Assumption\].
- **Reactive 2–4h lab lag.** Lab analyses arrive on the tap cycle (~2.5 h per tap \[Contact\], typically 2–4 h LIMS delay \[Industry\]), so operators correct silicon and burden deviations *one full melt late* — burning excess energy and reductant in the meantime \[Assumption / To validate in pilot\].
- **Uncoordinated power dispatch.** Furnaces run independently rather than as a coordinated fleet, missing the chance to shift planned technological pauses (electrode lowering/burning, minor repairs) and flexible ±5–8% thermal load away from expensive peak tariff hours and low-water Vartsikhe HPP periods \[Assumption / To validate in pilot\].
- **Existing data is underused.** Consumption, metal weights, and lab analyses per melt are already stored digitally \[Contact\], yet used for retrospective reporting rather than live 15–30 min operational guidance.

## Insight and why now

The breakthrough is not new hardware — it is closing the loop between **furnace metallurgy** and **plant-wide power dispatch** using software on data plants already generate.

**Insight**

- **AI furnace optimization is proven, but locked inside giants.** Kazchrome is piloting an AI recommendation model on Aksu Furnace No. 64 with its own R&D center \[Verified\], and Eramet runs AI furnace optimization with custom integrators and research grants \[Verified\]. Mid-size plants lack data science teams and multi-year R&D budgets.
- **Hardware OEMs price mid-size plants out.** Tenova, ABB, and Siemens sell capital-intensive automation retrofits requiring new sensors, PLC upgrades, and downtime.
- **Single-engine tools leave half the money on the table.** Fixed textbook charge formulas optimize for alloy grade, not energy or slag MnO; conversely, generic energy-management tools ignore submerged arc furnace (SAF) thermal and metallurgical constraints. Combining both engines in one advisory copilot unlocks compounding savings.

**Why now**

- **Rising regional electricity costs and hydro volatility:** Georgia's electricity import bill jumped sharply in 2025 \[Verified\], Vartsikhe HPP is run-of-river with seasonal winter drops \[Verified\], and Ukrainian ferroalloy plants operated at ~10% capacity in 2025 due to power costs and war \[Verified\].
- **Depressed global SiMn prices** compress margins so that 3–5% energy savings and +1–1.5% Mn recovery can determine whether a plant stays cash-positive \[Verified\] / \[Assumption\].
- **Software-only maturity:** Physics-informed gradient boosting (LightGBM/XGBoost), fast mathematical solvers (SciPy, PuLP/OR-Tools), and localized LLMs (Georgian operator copilot via Gemini API) make deployment possible in weeks without new hardware.

## Market pull: plants are already looking

Across every target region, ferroalloy producers publicly identify electricity cost as their primary bottleneck and AI optimization as the next lever.

| Where | Evidence \[Verified\] | What it shows |
| --- | --- | --- |
| Kazakhstan | Kazchrome's Aksu plant piloted AI recommendations on Furnace No. 64, analyzing historical furnace data to cut energy and stabilize operations, backed by national industrial AI directives. | Regional buyers are actively validating AI furnace copilots |
| Europe | Eramet lists AI-based furnace process optimization on its open-innovation portal; the ANR ControlEAF project targets a 34 MW SiMn furnace in Dunkerque (~300 GWh/yr). | Leading manganese alloy producers seek scalable software optimization |
| India | Industry association (IFAPA) cites ~5.1–5.5 Mt/yr bulk ferroalloy capacity vs ≤1.5 Mt domestic demand, with electricity at 40–70% of cost; producers note even 2–3% efficiency gains materially shift profitability. | Acute cost pressure across hundreds of mid-size grid-buying furnaces |
| Industrial analogy | An Indian aluminium smelter cut energy cost 1.5% with AI by reducing line-to-line and temporal variation; steel EAF ML studies (SIJ Acroni, EMSTEEL) prove real-heat energy cuts. | Cross-furnace variance reduction works in heavy electrometallurgy |

What this does not prove: that a specific plant will sign before seeing proof on its own data. That is the purpose of our 6-week pilot.

## Solution: FurnaceMind's two-engine architecture

FurnaceMind is a **software-only, advisory (human-in-the-loop)** Closed-Loop Furnace & Energy Copilot. It ingests existing **PLC/SCADA telemetry** (phase current/voltage, active power, transformer tap, electrode position, $\cos\varphi$, feeder weights), **LIMS/lab results** (2–4h delay), and **hourly electricity tariffs + Vartsikhe HPP generation forecasts** (\[Contact\] for digital melt/power logs; exact PLC tag granularity and forecast feeds \[To validate in pilot\]).

### Engine 1: Metallurgical Soft-Sensor & Burden Optimizer

- **Predicts before the lab arrives:** A hybrid physics-informed ML model (textbook mass/energy balance + LightGBM/XGBoost residual learner) predicts metal chemistry (Mn, Si), MnO loss in slag, and specific energy consumption (SEC, kWh/t) continuously — closing the 2–4h LIMS delay \[Assumption / To validate in pilot\].
- **Concrete 15–30 min operator setpoints:** `scipy.optimize` solves for minimum predicted SEC subject to SiMn65 alloy spec and slag basicity $(\text{CaO}+\text{MgO})/\text{SiO}_2$ bounds, issuing actionable advice (e.g., *"+18 kg coke, −12 kg quartzite, transformer tap 14 → expected −110 kWh/t, slag MnO −0.8 pp"*). Operators accept or reject; every decision feeds back into model learning.
- **30–60 min advance anomaly warnings:** Electrical and thermal patterns flag emerging **phase imbalance** or **burden collapse** 30–60 minutes ahead, giving smelters time to stabilize the furnace before energy spikes or electrode breaks occur \[Assumption / To validate in pilot\].
- **Georgian LLM Operator Copilot:** Powered by Gemini API, translates technical diagnostics and setpoint recommendations into concise, plain Georgian for shift smelters and foremen.

### Engine 2: Multi-Furnace Energy Orchestrator

- **Fleet-wide 12-furnace load scheduling:** A mixed-integer linear optimizer (`PuLP / OR-Tools`) schedules active power across all 12 furnaces within a metallurgically safe **±5–8% thermal band** \[Assumption / To validate with plant technologists\].
- **Peak-tariff avoidance & hydro alignment:** Aligns planned technological pauses — electrode lowering/burning, minor repairs, and scheduled maintenance windows — with expensive peak market tariff hours, optimizing jointly against **Vartsikhe HPP run-of-river generation forecasts** and **hourly electricity market tariffs** to minimize peak-market purchases.

### Operating principles

- **Zero new hardware:** Connects read-only to existing historian/SCADA/LIMS systems (or starts from CSV/SQL exports in pilot).
- **Advisory, never autonomous control:** Operators retain 100% authority; FurnaceMind never writes back to furnace PLCs.
- **Physics-grounded & explainable:** Mass/energy balance constraints and feature attributions (SHAP) ensure recommendations remain metallurgically sound and auditable by plant technologists.

## Value proposition and ROI math

FurnaceMind attacks the two largest controllable cost drivers in SiMn production simultaneously: **electricity (Engine 1 + Engine 2)** and **manganese recovery in slag (Engine 1)**.

### Zestafoni-scale value calculation \[Assumption\]

| Value Lever | Baseline | Target Improvement | Annual Physical Impact | Annual Financial Value | Notes |
| --- | --- | --- | --- | --- | --- |
| **Electricity (SEC + Peak Dispatch)** | 700 mln–1 bln kWh/yr (850 mln kWh/yr mid-point; 808M kWh in 11M 2023 \[Verified\]) | **3–5% reduction** (from 4.5–4.9 MWh/t toward 3.8–4.5 MWh/t benchmark) | **25.5–42.5 mln kWh/yr** | **USD 1.4–2.7M/yr** | Priced at **USD 0.055–0.065/kWh** weighted tariff (`25.5M × $0.055 = $1.40M`; `42.5M × $0.065 = $2.76M`) \[Assumption\] |
| **Manganese Recovery** | Ore is 55–65% of SiMn cost \[Verified\]; plant recovery \[To validate in pilot\] | **+1.0–1.5 pp Mn recovery** (less MnO trapped in slag) | ~2,000–3,000 t contained Mn saved (less ore/t) \[Assumption\] | **USD 1M+/yr** | Secondary value driver; baseline slag MnO verified in pilot Weeks 1–2 |
| **Combined Potential** | ~USD 200M+ annual operating cost scale \[Assumption\] | Energy + Mn recovery (accounting for slag/energy overlap) | 25.5–42.5 mln kWh + Mn yield + CO₂ cut | **USD 2.4–3.7M+/yr** | Plus reduced unplanned electrode/collapse downtime |

**Nuance on Zestafoni's own hydro (Vartsikhe HPP):** Zestafoni generates much of its power from the 184 MW run-of-river Vartsikhe cascade (~1.0 bln kWh/yr projected \[Verified\]), where internal generation cost is below grid tariff. Even so, every saved or peak-shifted kWh captures direct economic value in two ways: (1) avoiding expensive winter/peak market power imports when river flow drops, and (2) freeing surplus Vartsikhe generation for sale onto the Georgian grid/exchange. For grid-buying ferroalloy plants (most of Georgia's ~20 producers, India, and Ukraine), 100% of energy savings translate directly into cash margin.

## Commercial model

**6-week pilot on 1–2 furnaces → USD 5–10k/month SaaS + 10–15% gain-share on verified first-year savings** \[Assumption\].

| Phase | Scope | Pricing \[Assumption\] | Purpose |
| --- | --- | --- | --- |
| **1. 6-Week Pilot** | 1–2 furnaces, read-only shadow mode (Weeks 1–3) → operator advisory trial (Weeks 4–6) | **No / nominal pilot fee** in exchange for signed NDA & data agreement, named internal sponsor, agreed M&V baseline, and pre-agreed commercial conversion terms | Eliminates upfront CAPEX risk while ensuring real management commitment |
| **2. Production SaaS** | Full plant rollout (both engines: Soft-Sensor + 12-Furnace Orchestrator + Georgian Copilot) | **USD 5–10k/month** (USD 60–120k/year), scaled by furnace count & modules | Predictable recurring revenue; easy OPEX budget approval for industrial & state-managed plants |
| **3. Year-1 Gain-Share** | Performance kicker on verified first-year energy & Mn recovery savings | **10–15% of verified Year-1 savings** (governed by pre-agreed M&V baseline adjusted for ore grade, alloy spec, and tariff mix; optional cap) | Aligns incentives during ramp-up without creating perpetual multi-year attribution disputes |
| **4. Year 2+ Renewal** | Ongoing full-plant subscription | **Pure SaaS (USD 5–10k/month)** | Software costs <5% of sustained annual savings; high retention and clean ARR |

### Customer economics at Zestafoni scale \[Assumption\]

- **Conservative case (USD 1.4M/yr energy savings only):** Year-1 fee = USD 60–120k SaaS + USD 140–210k gain-share (10–15%) = **USD 200–330k**. The plant keeps **USD 1.07–1.20M (76–86% of savings)** in Year 1 (**payback < 2.5 months**) and **>91%** from Year 2 onward.
- **Target case (USD 2.4–3.7M/yr combined energy + Mn recovery):** Year-1 net ROI exceeds **5–8×**, and Year-2+ net ROI exceeds **20×**.
- **Smaller producers (1–4 furnaces):** Onboard at the lower end of the SaaS band (**USD 5k/month**, or single-engine starter tier) using standardized historian/CSV connectors with zero custom site engineering, or via Georgian Ferroalloy Association multi-plant agreements.

### Why hybrid SaaS + Year-1 gain-share beats pure models

- **Why not pure pay-from-savings?** Perpetually auditing savings year after year creates disputes whenever ore grade, river hydro levels, or global SiMn grades shift — and state-managed plants (Georgian Manganese has been under state special management since 2017, extended to April 2029 \[Verified\]) require predictable, budgetable contract terms.
- **Why not pure low-ticket fixed license alone?** Early industrial buyers want performance alignment before scaling across 12 furnaces; a time-boxed Year-1 gain-share (10–15%) shares risk fairly while capturing value proportionate to multi-million-dollar savings, then cleanly converts to pure SaaS in Year 2.

## Market and TAM

**Global TAM: 500+ ferroalloy plants globally** producing **SiMn, FeMn, FeCr, and FeSi** in submerged arc furnaces \[Assumption / Industry\].

Because all bulk ferroalloys use the same submerged arc furnace architecture (electrodes, charge burden, slag/metal separation, transformer tap dispatch), FurnaceMind's core platform stays identical — only the alloy chemistry/thermodynamic module changes.

| Layer | Geography / Scope | Verified Facts & Opportunity |
| --- | --- | --- |
| **Beachhead** | Georgia | ~20 ferroalloy producers \[Verified\]; Zestafoni produces ~80% of national output (12 furnaces installed \[Verified\], 11 operating \[Contact\], 700 mln–1 bln kWh/yr). Small grid-buying plants face acute tariff pain \[Verified\]. |
| **Near-term region** | Kazakhstan | Aktobe Ferroalloy Plant >700 kt/yr; Kazchrome targets up to 2 Mt/yr \[Verified\] (FeCr & Mn alloys); regional submerged arc operational practices align closely with Georgian plants. |
| **High-volume expansion** | India | ~5.1 Mt/yr bulk ferroalloy capacity across dozens of mid-size SiMn/FeMn/FeCr smelters where electricity is 40–70% of production cost \[Verified\]. |
| **Medium-term recovery** | Ukraine | Nikopol (1.2 Mt/yr capacity) and Zaporizhzhia (400 kt/yr, 31 furnaces, 53% power share); currently at ~10% output due to war \[Verified\] — major post-war modernization market. |
| **Global TAM** | **500+ ferroalloy plants** (SiMn, FeMn, FeCr, FeSi) | Global FeMn + SiMn output was 19.6 Mt in 2023 (69% China \[Verified\]). Excluding China (access barriers) and Russia (sanctions), hundreds of addressable smelters operate across India, Central Asia, Europe, Africa, and the Americas. |

**Revenue potential \[Assumption\]:**
- **Recurring SaaS ARR at TAM:** 500 plants × USD 60–120k/yr SaaS base = **USD 30–60M/yr recurring SaaS ARR**.
- **Year-1 Gain-Share upside:** At USD 140–350k average Year-1 gain-share per mid-to-large plant, initial deployments add substantial non-dilutive cash flow alongside SaaS ARR.
- **Regional SAM (Georgia, Kazakhstan, India — ~120–150 addressable mid-size plants \[Assumption\]):** **USD 7.2–18M/yr recurring SaaS ARR** before gain-share.

## Go-to-market

Land one flagship Georgian case study, expand across Georgia's ~20 producers, then scale into Kazakhstan and India.

1. **Pre-pilot (Weeks 1–4):** Engage plant decision-makers beyond shop-floor smelters — Chief Technologist, Energy Manager, Plant Director, and Georgian Manganese special management — alongside 2–3 grid-buying Georgian producers in parallel (reducing single-plant concentration risk). Secure a Letter of Interest via the Georgian Ferroalloy Association.
2. **Months 1–3 (Flagship 6-Week Pilot):** Execute the 6-week pilot on 1–2 furnaces (Zestafoni or a mid-size Georgian producer) with signed NDA, read-only data export, named sponsor, and agreed M&V protocol.
3. **Months 3–6 (First Commercial Conversion):** Convert pilot into the first **USD 5–10k/mo SaaS + 10–15% Year-1 gain-share** contract; publish an anonymized/approved ROI case study (*"X% SEC cut, USD Y/yr verified"*).
4. **Months 6–12 (Georgia Rollout):** Deploy across 3–5 additional Georgian ferroalloy producers (where 100% grid-purchased electricity makes ROI immediate cash) via direct sales and association workshops.
5. **Year 2 (Kazakhstan & India):** Enter Kazakhstan (FeCr/SiMn, leveraging regional SAF practices and multilingual operator support) and India (high power-cost SiMn clusters) via industry conferences (INFACON, Indian Ferro Alloys Conference) and regional metallurgical consulting partners.

## Competition and moat

| Alternative | Who uses it | Why FurnaceMind wins for mid-size plants |
| --- | --- | --- |
| **In-house AI teams** (Kazchrome / ERG R&D) \[Verified\] | Global giants with R&D centers | Mid-size plants cannot hire ML + metallurgy + optimization teams or fund 12–18 month R&D builds. |
| **Custom AI integrators** (Probayes for Eramet, Rubius) \[Verified\] | Large enterprises | Bespoke, expensive consulting projects taking months per plant; rarely combine metallurgical soft-sensing with multi-furnace tariff dispatch. |
| **Hardware automation OEMs** (Tenova AutoFurn, ABB, Siemens) \[Verified\] | Capital-rich modern smelters | Multi-million-dollar CAPEX, hardware sensors, PLC retrofits, and furnace downtime. FurnaceMind is software-only, read-only, live in 6 weeks. |
| **Physics + data platforms** (ExtractMet / IIT Madras, FeCr) \[Verified\] | Indian FeCr / steel plants | Closest conceptual peer; currently single-alloy/regional focus without integrated multi-furnace hydro/tariff load orchestration or bilingual English/Georgian operator copilot. |
| **Excel + operator intuition** | Most mid-size smelters today | **Primary status-quo competitor:** fixed textbook coefficients, 2–4h reactive lab lag, no SEC optimization, and zero fleet-wide tariff scheduling. |

### Defensible moat

1. **Dual-engine closed-loop coupling:** Competitors optimize either furnace chemistry *or* plant energy tariffs in isolation. Coupling **15–30 min metallurgical soft-sensing** with **24h multi-furnace thermal-band load dispatch** captures savings neither engine can achieve alone.
2. **Physics-informed domain core:** Embedded SAF mass/energy balances, slag basicity constraints, and SiMn/FeCr/FeSi thermodynamics keep predictions physically valid and auditable — not a generic "AI wrapper."
3. **Localized operator UX (English & Georgian Operator Copilot):** Shop-floor adoption fails when ML dashboards look like academic software. Plain-language operator guidance and step-by-step action checklists in Georgian and English drive real shift-level acceptance.
4. **Cross-plant proprietary dataset & benchmarks:** No public melt-by-melt ferroalloy dataset exists. Every piloted plant strengthens anonymized cross-furnace efficiency benchmarks and failure-signature detection (phase imbalance / burden collapse).
5. **Zero-hardware speed & risk reversal:** 6-week read-only pilot + hybrid SaaS/Year-1 gain-share undercuts OEM CAPEX by >90%.

## 48-hour hackathon MVP and validation status

### Validation so far

- **Plant field confirmation:** Interviews with a Zestafoni smelter confirmed 11 active furnaces (12 listed on company site \[Verified\]), ~2.5h tap cycle (8–9 t metal, 6–7 t slag), **4.5–4.9 MWh/t** energy spread, digital computer logging of weights/analyses/consumption, per-batch ore recipes, and automatic/manual electrode switching \[Contact\].
- **Market pull verified:** Kazchrome (Aksu No. 64), Eramet (Dunkerque 34 MW SiMn), and Indian ferroalloy associations publicly confirm urgent demand for AI energy optimization \[Verified\].
- **Honest status of unknowns:** Buyer/payer decision authority, exact PLC/SCADA tag sampling rates, LIMS turnaround minutes, baseline Mn recovery %, and real-plant achievable savings are explicitly marked \[To validate in pilot\].

### 48-hour hackathon MVP (live demo architecture)

Because no public melt-level SiMn dataset exists, our 48-hour MVP demonstrates the complete production pipeline on a **physics-based synthetic 12-furnace plant calibrated to Zestafoni's real parameters** (clearly disclosed as simulated; swapped for real plant feeds in pilot):

1. **Physics-Based Synthetic Data Generator:** Simulates 12 furnaces with 1-min PLC/SCADA telemetry, 2–4h delayed LIMS lab results, ore drift, electrode events, and hourly Vartsikhe HPP + market tariff curves (frozen prior to ML training to avoid data leakage).
2. **12-Furnace Control Tower Dashboard:** Real-time fleet view of predicted SEC (kWh/t), furnace efficiency scores, and 30–60 min advance alerts for phase imbalance / burden collapse.
3. **Furnace Deep-Dive & Georgian LLM Copilot:** LightGBM/XGBoost soft-sensor (SEC & Mn recovery before lab arrival) + `scipy.optimize` burden recipe optimizer (enforcing SiMn65 spec and slag basicity $(\text{CaO}+\text{MgO})/\text{SiO}_2$) + Gemini-powered **Georgian operator copilot**.
4. **24h Load Dispatcher (`PuLP / OR-Tools`):** Schedules all 12 furnaces within ±5–8% thermal bands and shifts planned technological pauses into peak tariff hours to minimize grid purchases.
5. **Interactive What-If Crisis Simulator:** Toggle scenarios (low Vartsikhe hydro inflow, peak tariff spike, ore grade drop) to compare live **before/after kWh, USD, and CO₂**.

**Stack:** Python 3.11 + FastAPI, LightGBM/XGBoost, SciPy, PuLP, Gemini API, Next.js + TypeScript + Tailwind CSS + Recharts, DuckDB/SQLite.

## 6-week pilot plan and KPIs

A structured, read-only **6-week pilot on 1–2 furnaces** proves real savings before any plant-wide commitment.

| Phase | Weeks | Activities | Deliverable |
| --- | --- | --- | --- |
| **1. Data Ingest & Energy Audit** | Weeks 1–2 | Read-only export/connection to PLC/SCADA historian, LIMS records (12–24 months historical), and tariff/Vartsikhe logs; data quality check; offline backtest (train old heats → test recent heats). | Root-cause report quantifying the 4.5–4.9 MWh/t spread & slag MnO loss in USD/yr. |
| **2. Shadow-Mode Validation** | Weeks 3–4 | Run Engine 1 (Soft-Sensor & anomaly alerts) and Engine 2 (24h dispatch schedule) live in shadow mode alongside operators without changing furnace operation. | Verified prediction accuracy *before* LIMS arrival and simulated peak-tariff savings. |
| **3. Controlled Advisory Trial** | Weeks 5–6 | Enable 15–30 min operator setpoint cards + Georgian Copilot on 1–2 pilot furnaces; align planned electrode/maintenance pauses with peak tariff hours; log all accept/reject actions. | M&V performance report comparing pilot furnaces vs normalized baseline & control furnaces. |

### Pilot success KPIs (conversion gates) \[Assumption\]

- **Soft-sensor accuracy:** Predicted SEC MAE **≤ 1.5–2.0%**; pre-lab metal Si/Mn prediction accurate enough to maintain **≥98% in-spec heats** (SiMn65).
- **Anomaly early warning:** **≥70% detection precision/recall** on phase imbalance or burden collapse events 30–60 min ahead (contingent on 1-min PLC telemetry availability \[To validate in pilot\]).
- **Economic impact:** **≥2–3% normalized SEC reduction** and/or **measurable peak-tariff load shift** on pilot furnaces (plus quantified slag MnO reduction signal).
- **Operator adoption:** **≥70% shift engagement** (recommendations reviewed/acted on with structured feedback via Georgian Copilot).

## Data security and IT/OT integration

Industrial buyers reject cloud tools that threaten OT safety or leak proprietary smelting recipes. FurnaceMind is architected for industrial IT/OT compliance from day one:

- **Strict read-only OT boundary:** Ingestion runs through a unidirectional read-only interface (OPC UA / Modbus TCP read-only client, SCADA historian replica, or scheduled SFTP/CSV/SQL exports during pilot). **Zero write-back capability to PLCs** — software cannot alter electrode positions, transformer taps, or feeders autonomously.
- **On-premise or private VPC deployment:** The full Python/FastAPI + LightGBM/SciPy/PuLP + DuckDB stack can run **entirely on an on-premise server inside the plant's DMZ**, so raw recipes, ore assays, and production volumes never leave the factory perimeter.
- **Privacy-preserving LLM Copilot:** Gemini API calls transmit only structured, anonymized deltas/alerts under zero-data-retention enterprise settings — with an optional local open-weight LLM fallback if a plant mandates full air-gapping.
- **Governance & auditability:** Role-based access control (Operator, Technologist, Energy Manager, Admin), encrypted transport/storage, and immutable audit trails of every recommendation and operator decision.

## Risks and mitigation

| Risk | Severity | Mitigation |
| --- | --- | --- |
| **High-frequency PLC/SCADA telemetry unavailable on older furnaces** | High | Graceful degradation: Engine 1 runs on per-melt/per-shift digital computer logs (\[Contact\]) for recipe & SEC optimization, while Engine 2 schedules hourly load/pauses using furnace-level power meters. Pilot Weeks 1–2 audit exact tag availability. |
| **4.5–4.9 MWh/t spread is mostly structural (furnace age/size), not controllable** | High | Weeks 1–2 historical audit isolates structural vs controllable variance first. Even if structural variance dominates, fleet benchmarking, maintenance prioritization, and Engine 2 peak-tariff orchestration still deliver standalone value. |
| **Own hydro (Vartsikhe) lowers Zestafoni's marginal power cost** | Medium | Quantify savings via winter peak import avoidance and freed hydro MWh for market sale; emphasize **Engine 1 Mn recovery (USD 1M+/yr)**; pursue grid-buying Georgian producers in parallel where energy savings are 100% direct cash. |
| **Gain-share attribution disputes (ore/season/grade drift)** | Medium | Lock a transparent, ore-grade- and alloy-spec-normalized M&V baseline in the pilot agreement; limit gain-share strictly to Year 1 (10–15%) and convert to clean flat SaaS (USD 5–10k/mo) from Year 2 onward. |
| **Buyer vs user gap & slow state-managed procurement** | High | Contact so far is a shop-floor smelter (\[Contact\]). Engage Chief Technologist, Energy Manager, and Plant Director immediately, and run parallel outreach to private Georgian producers (not under state special management). |
| **Thermal band (±5–8%) load shifting risks furnace freezing or slag issues** | Medium | Thermal bands and ramp-rate constraints are co-defined and hard-locked by plant technologists before any schedule is suggested; advisory-only human approval required on every shift. |
| **Operator skepticism / "black box" rejection** | Medium | Physics-informed constraints, SHAP explanations, concrete physical deltas (+kg coke, tap #), and plain-language Georgian Copilot build shift-floor trust; never force automation. |
| **Team lacks senior metallurgical authority** | High | Onboard a named metallurgy advisor (Georgian Technical University metallurgy professor or former ferroalloy chief technologist) prior to pilot contracting and investor pitches. |

## Team and the ask

**Team:** *(Insert founder names and roles before submission.)* Core strengths combine full-stack & ML engineering (Python/FastAPI, LightGBM/XGBoost, optimization solvers, Next.js), industrial physics/data modeling, prior startup/GITA execution experience, and direct shop-floor access at Zestafoni. **Action item prior to pilot/pitch:** confirm and list a named **Metallurgy Advisor** (GTU professor or former ferroalloy chief technologist).

**Hackathon / Pre-Seed Grant Ask: ₾10,000** (to fund 6-week pilot readiness and execution \[Assumption\])

| Allocation | Share \[Assumption\] | Purpose |
| --- | --- | --- |
| **Pilot connectors & on-prem packaging** | 40% | Read-only SCADA/historian/LIMS ingestion adapters, data-quality validation pipeline, Dockerized on-prem deployment |
| **6-week pilot execution (1–2 furnaces)** | 40% | Shadow-mode & advisory trial engineering, M&V reporting, operator onboarding in Georgian |
| **Metallurgy advisor & plant travel** | 20% | Domain review of thermodynamic constraints, Zestafoni & regional producer site visits |

**6-Month Milestone:** Complete the 6-week pilot on 1–2 furnaces, validate ≥2–3% SEC / peak-tariff / Mn-recovery impact on real plant data, publish a verified case study, and sign the first **USD 5–10k/month + 10–15% Year-1 gain-share** commercial contract.

## Sources

- [Largest electricity consumers in Georgia (bm.ge)](https://bm.ge/en/news/which-companies-consume-the-most-electricity-in-georgia/95928)
- [Electricity consumption rating 11M2023 (bm.ge)](https://bm.ge/en/news/which-companies-consume-the-most-electricity-rating)
- [Zestafoni production cut 60% (Georgia Today)](https://georgiatoday.ge/georgian-manganese-ferroalloy-plant-reduces-silicomanganese-production-by-60)
- [Plant resumes after four-month halt (Interfax)](https://interfax.com/newsroom/top-stories/110516/)
- [Special management extended to 2029 (bm.ge)](https://bm.ge/en/news/georgian-manganese-to-remain-under-the-special-management-regime-for-another-4-years)
- [Vartsikhe hydro cascade (gm.ge)](https://www.gm.ge/en/?p=5679)
- [Most Georgian ferroalloy plants at a standstill (Commersant)](https://old.commersant.ge/en/post/most-georgian-ferroalloys-plants-at-a-standstill)
- [Ferroalloy producers halt amid high power costs (bm.ge)](https://bm.ge/en/news/ferroalloy-producers-halt-operations-amid-high-power-costs)
- [Georgia electricity imports 2025 (bm.ge)](https://bm.ge/en/news/georgias-electricity-imports-jump-27-as-russia-remains-main-supplier)
- [Silicomanganese cost breakdown (KXG Alloy)](https://www.kxgalloy.com/info/the-production-costs-of-ferro-silicon-and-sili-102943079.html)
- [Zaporizhzhia Ferroalloy Plant conditions (GMK Center)](https://gmk.center/en/opinion/under-what-conditions-is-the-zaporizhzhia-ferroalloy-plant-currently-operating/)
- [Ukrainian ferroalloy plants at 10% in 2025 (GMK Center)](https://gmk.center/en/opinion/ferroalloy-plants-operated-at-minimum-capacity-in-2025-at-10/)
- [Winter shutdown of Ukrainian ferroalloy plants (Dnipropetrovsk RMA)](https://dia.dp.gov.ua/en/winter-shutdown-of-ferroalloy-plants-in-ukraine-threatens-the-future-of-the-industry/)
- [USGS Minerals Yearbook 2023, Manganese](https://pubs.usgs.gov/myb/vol1/2023/myb1-2023-manganese.pdf)
- [Aktobe Ferroalloy Plant (ERG)](https://www.erg.kz/en/enterprises/aktiubinskii-zavod-ferrosplavov)
- [Donskoy Ore Mining and Processing Plant (ERG)](https://erg.kz/en/enterprises/donskoi-gorno-obogatitelnyi-kombinat)
- [Indian Minerals Yearbook, Ferro Alloys 2021 (IBM)](https://ibm.gov.in/writereaddata/files/16821603416443bad57364cFerro_Alloys_2021.pdf) and [2018](https://ibm.gov.in/writereaddata/files/06242019131353Ferro_alloys_2018.pdf)
- [Data-driven EAF energy optimization, SIJ Acroni (Metals)](https://doaj.org/article/46d5f7f74bd84e6eadc1574fe7dde8ef)
- [AI-driven EAF optimization (EMSTEEL, worldsteel)](https://worldsteel.org/wp-content/uploads/4.-Narottam-BEHERA.pdf)
- [ExtractMet FeCr-SAF Digital Twin (IIT Madras)](https://home.iitm.ac.in/shukla/FeCr_Smelter_Operator_desk.html)
- [Tenova Pyromet AutoFurn](https://tenova.com/node/1458)
- [Kazakhstan AI in manufacturing, Aksu furnace No. 64 (Trend)](https://www.trend.az/business/4093779.html)
- [Kazchrome AI integration project at Aksu (MINEX)](https://2025.minexeurasia.com/?p=229258)
- [ERG rolls out AI at Aksu Ferroalloys Plant (Merkur)](https://merkur.lu/?p=8213)
- [Eramet open innovation: AI-based furnace process optimization](https://www.eramet.com/en/innovation/openmine-open-innovation/needs/digital-transformation-smart-operations/)
- [ControlEAF project, 34 MW SiMn furnace at Comilog Dunkerque (ANR)](https://anr.fr/Project-ANR-25-CE51-7211)
- [Probayes x Eramet, silicomanganese plant in Norway](https://www.probayes.com/en/?p=12676)
- [Rubius: AI ferroalloy production optimization](https://rubius.com/projects/ai-powered-ferroalloy-production-optimization-system)
- [India Mn alloy exports falter, surplus rises (Argus, IFAPA)](https://www.argusmedia.com/en/news-and-insights/latest-market-news/2831135-demand-for-india-mn-alloy-export-falters-surplus-rises)
- [How AI is reshaping the ferro alloys industry (BFCL Alloys)](https://bfclalloys.com/forging-the-future-how-ai-is-reshaping-the-ferro-alloys-industry/)
- [AI cut energy cost 1.5% at an Indian aluminium smelter (EY)](https://www.ey.com/en_in/mining-metals/how-artificial-intelligence-helped-an-indian-aluminum-major-reduce-energy-cost)

For full furnace physics, IT/OT data architecture, two-engine engineering specs, and the hackathon build guide, see [How the Furnace Works](how-the-furnace-works.md).

---

## ქართული

### მოკლე აღწერა

**FurnaceMind არის მხოლოდ პროგრამული, დახურული ციკლის ღუმელებისა და ენერგიის კოპილოტი ფეროშენადნობთა ქარხნებისთვის — რომელიც აერთიანებს ფიზიკაზე დაფუძნებულ მეტალურგიულ სოფტ-სენსორს და მრავალღუმელიან ენერგიის ორკესტრაციას არსებულ მონაცემებზე, ყოველგვარი ახალი აპარატურის გარეშე.**

30-წამიანი ვერსია: მადან-თერმული ფეროშენადნობთა ღუმელები მძიმე ინდუსტრიის ერთ-ერთი ყველაზე ენერგოტევადი აქტივია. სილიკომანგანუმის (SiMn) წარმოებას 3,800–4,500+ კვტ·სთ/ტ სჭირდება `[Industry]`, ხოლო ზესტაფონში — საქართველოს უდიდეს ელექტროენერგიის მომხმარებელში (700 მლნ–1 მლრდ კვტ·სთ/წ) — ერთსა და იმავე ღუმელებზე ხარჯი 4.5-დან 4.9 მგვტ·სთ/ტ-მდე მერყეობს `[Contact]`. გიგანტები (Kazchrome, Eramet) AI სისტემებს შიდა გუნდებით აშენებენ `[Verified]`, საშუალო ქარხნებს კი ამის რესურსი არ აქვთ. FurnaceMind მხოლოდ წაკითხვის (`read-only`) არხით უერთდება არსებულ PLC/SCADA ტელემეტრიას, LIMS ანალიზებს და ტარიფების/ჰესის პროგნოზებს და ამუშავებს ორ ძრავს: (1) **მეტალურგიული სოფტ-სენსორი და შიხტის ოპტიმიზატორი** და (2) **მრავალღუმელიანი ენერგიის დისპეტჩერი**. ზესტაფონის მასშტაბზე 3–5% ენერგიის დაზოგვა უდრის **USD 1.4–2.7M/წ**, პლუს **USD 1M+/წ** მანგანუმის ამოკრეფის ზრდით (`+1–1.5%`) `[Assumption]`. ვიწყებთ 6-კვირიანი პილოტით 1–2 ღუმელზე, რის შემდეგაც გადავდივართ **USD 5–10k/თვე SaaS + 10–15% პირველი წლის დაზოგვის წილზე**.

### პრობლემა

ფეროშენადნობთა მწარმოებლები მსოფლიო ბაზრის ფასზე არიან დამოკიდებულნი — გადარჩენას თვითღირებულება (ელექტროენერგია და მადნის გამოსავლიანობა) წყვეტს:
- **ელექტროენერგიის მაღალი და მერყევი წილი:** SiMn-ს სჭირდება 3,800–4,500+ კვტ·სთ/ტ `[Industry]`. დენი თვითღირებულების 15–20%-ია იაფი ენერგიის ბაზრებზე, 53% უკრაინაში (ზაპოროჟიე) და 40–70% ინდოეთში `[Verified]`.
- **მარჟის წნეხი ქარხნებს აჩერებს:** საქართველოს ~20 მწარმოებლიდან ნახევარზე მეტი გაჩერდა `[Verified]`; ზესტაფონმა 2024 წლის ოქტომბერში წარმოება 60%-ით შეამცირა და 2024 წლის ნოემბრიდან 2025 წლის მარტამდე სრულად გაჩერდა `[Verified]`.
- **მაღალი ენერგეტიკული გაფანტვა და Mn დანაკარგი:** ზესტაფონში (`12` დამონტაჟებული `[Verified]`, `11` მუშა `[Contact]`, `808 მლნ კვტ·სთ` 2023 წლის 11 თვეში `[Verified]`) SEC მერყეობს `4.5–4.9 მგვტ·სთ/ტ` დიაპაზონში (~9% გაფანტვა).
- **2–4-საათიანი ლაბორატორიული დაყოვნება:** ანალიზი ჩამოსხმის ციკლზე (~2.5 სთ) ბრუნდება `[Contact]`, რის გამოც შიხტის კორექცია ერთი სრული დნობით გვიანდება `[Assumption / To validate in pilot]`.
- **არაკოორდინირებული დისპეტჩერიზაცია:** ღუმელები ერთმანეთისგან დამოუკიდებლად მუშაობენ და ვერ გადააქვთ `±5–8%` თერმული დატვირთვა და გეგმური პაუზები პიკური ტარიფებიდან `[Assumption]`.
- **არსებული ციფრული მონაცემები არასრულად გამოიყენება:** დნობის ენერგია, წონები და ანალიზები უკვე კომპიუტერში ინახება `[Contact]`, მაგრამ არა ცოცხალი ოპტიმიზაციისთვის.

### ინსაითი და რატომ ახლა

გარღვევა ახალ აპარატურაში კი არა, **ღუმელის მეტალურგიისა** და **ქარხნის ენერგო-დისპეტჩერიზაციის** ერთ პროგრამულ ციკლში გაერთიანებაშია:
- **AI დამტკიცებულია, მაგრამ მხოლოდ გიგანტებთან:** Kazchrome (აქსუ №64) და Eramet უკვე იყენებენ AI ოპტიმიზაციას `[Verified]`, თუმცა საშუალო ქარხნებს არ აქვთ შიდა R&D გუნდები.
- **OEM მოდერნიზაცია (Tenova, ABB, Siemens) ძალიან ძვირია** და ღუმელის გაჩერებას ითხოვს `[Verified]`.
- **რატომ ახლა:** რეგიონში დენის იმპორტის ზრდა `[Verified]`, ვარციხის ჰესის სეზონური ვარდნა `[Verified]`, დაბალი SiMn ფასები და თანამედროვე ოფლაინ ML/MILP ინსტრუმენტების ხელმისაწვდომობა 6-კვირიან დანერგვას რეალურს ხდის.

### გადაწყვეტა: FurnaceMind-ის ორძრავიანი არქიტექტურა

FurnaceMind არის **მხოლოდ პროგრამული, სარეკომენდაციო (human-in-the-loop)** სისტემა:
1. **ძრავი 1 — მეტალურგიული სოფტ-სენსორი და შიხტის ოპტიმიზატორი:** ფიზიკური ბალანსი + LightGBM/XGBoost პროგნოზირებს Mn, Si, წიდის MnO და SEC მაჩვენებლებს 2–4სთ LIMS დაყოვნების გარეშე; `SciPy SLSQP` ითვლის კონკრეტულ კორექციებს (`SiMn65` და წიდის ფუძიანობის დაცვით); 30–60 წთ ადრე აფრთხილებს ფაზურ დისბალანსზე და ოპერატორს აძლევს **ქართულ და ინგლისურ** ნაბიჯ-ნაბიჯ ინსტრუქციებს.
2. **ძრავი 2 — მრავალღუმელიანი ენერგიის დისპეტჩერი:** `PuLP MILP` ანაწილებს დატვირთვას უსაფრთხო `±5–8%` თერმულ დიაპაზონში და გადააქვს გეგმური ტექნოლოგიური პაუზები პიკური ტარიფიანი საათებიდან ვარციხის ჰესის პროგნოზის გათვალისწინებით `[Assumption]`.

**პრინციპები:** ახალი აპარატურის გარეშე · PLC-ზე ჩაწერის გარეშე · ფიზიკაზე დაფუძნებული და გამჭვირვალე.

### ROI მათემატიკა (ზესტაფონის მასშტაბი) `[Assumption]`

| ბერკეტი | საბაზისო | სამიზნე გაუმჯობესება | წლიური ფიზიკური ეფექტი | წლიური ფინანსური ეფექტი |
| --- | --- | --- | --- | --- |
| **ელექტროენერგია (SEC + დისპეტჩერი)** | 700 მლნ–1 მლრდ კვტ·სთ/წ (850 მლნ საშუალო) | **3–5% შემცირება** | **25.5–42.5 მლნ კვტ·სთ/წ** | **USD 1.4–2.7M/წ** (`USD 0.055–0.065/კვტ·სთ`) |
| **მანგანუმის ამოკრეფა** | მადანი ხარჯის 55–65%-ია `[Verified]` | **+1.0–1.5 pp Mn ამოკრეფა** | ~2,000–3,000 ტ Mn დაზოგვა | **USD 1M+/წ** `[To validate in pilot]` |
| **ჯამური პოტენციალი** | ~USD 200M+ საოპერაციო ბაზა | ენერგია + Mn ამოკრეფა | 25.5–42.5 მლნ კვტ·სთ + Mn + CO₂ | **USD 2.4–3.7M+/წ** |

### კომერციული მოდელი `[Assumption]`

**6-კვირიანი პილოტი 1–2 ღუმელზე → USD 5–10k/თვე SaaS + 10–15% პირველი წლის დაზოგვის წილი** (მე-2 წლიდან მხოლოდ ფიქსირებული SaaS).
- **კონსერვატიული სცენარი (მხოლოდ USD 1.4M/წ ენერგიის დაზოგვა):** 1-ლი წლის საფასური = USD 200–330k; ქარხანას რჩება **76–86% (USD 1.07–1.20M)** და უკუგება **2.5 თვეზე ნაკლებია**. მე-2 წლიდან ქარხანას რჩება **>91%**.

### ბაზარი, TAM და GTM

- **სასტარტო ბაზარი (საქართველო):** ~20 ფეროშენადნობების ქარხანა (ზესტაფონი ~80% `[Verified]`); კერძო ქარხნები დენს მთლიანად ბაზარზე ყიდულობენ.
- **გაფართოება:** ყაზახეთი (2 მლნ ტ/წ მიზანი `[Verified]`), ინდოეთი (~5.1 მლნ ტ/წ, 40–70% დენის წილი `[Verified]`), შემდგომ უკრაინა.
- **გლობალური TAM:** **500+ SAF ქარხანა** (`SiMn, FeMn, FeCr, FeSi`) = **USD 30–60M/წ განმეორებადი SaaS ARR** (gain-share-ის გარეშე) `[Assumption]`.

### 6-კვირიანი პილოტის გეგმა და KPI-ები `[Assumption]`

1. **კვირა 1–2 (აუდიტი):** მხოლოდ წაკითხვის ექსპორტი PLC/SCADA-დან და LIMS-იდან, 4.5–4.9 მგვტ·სთ/ტ გაფანტვის მიზეზების კვანტიფიკაცია.
2. **კვირა 3–4 (Shadow რეჟიმი):** სოფტ-სენსორისა და დისპეტჩერის სიზუსტის შემოწმება ღუმელის რეჟიმში ჩარევის გარეშე.
3. **კვირა 5–6 (სარეკომენდაციო ცდა):** 1–2 ღუმელზე ორენოვანი კოპილოტისა და პიკური პაუზების ტესტირება.
- **კონვერსიის KPI-ები:** SEC MAE `≤ 1.5–2.0%`, `≥98%` სტანდარტში (`SiMn65`), `≥2–3%` დადასტურებული დაზოგვა, `≥70%` ცვლის ოპერატორების ჩართულობა.

### უსაფრთხოება, რისკები და გუნდი

- **IT/OT უსაფრთხოება:** ცალმხრივი `read-only` არხი, PLC-ზე ჩაწერის სრული არარსებობა, ქარხნის შიდა DMZ სერვერზე განთავსება და 100% ოფლაინ მუშაობა.
- **მთავარი რისკები და მართვა:** ძველ ღუმელებზე 1-წუთიანი PLC-ს არარსებობა → მუშაობა ციფრულ დნობის ჟურნალებზე; სტრუქტურული vs მართვადი გაფანტვა → პილოტის 1–2 კვირაში ზუსტი გამიჯვნა; მეტალურგიული ავტორიტეტი → სტუ-ს პროფესორის ან ყოფილი მთავარი ტექნოლოგის ჩართვა მრჩევლად.
- **გრანტის მოთხოვნა (`₾10,000`):** 40% read-only კონექტორები და on-prem შეფუთვა · 40% 6-კვირიანი პილოტი 1–2 ღუმელზე · 20% მეტალურგიის მრჩეველი და ვიზიტები → **6 თვეში პირველი SaaS კონტრაქტი**.

სრული ტექნიკური დეტალებისა და ღუმელის ფიზიკისთვის იხილეთ [ტექნიკური გზამკვლევი](how-the-furnace-works.md).
