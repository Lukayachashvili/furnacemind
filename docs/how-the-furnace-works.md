# FurnaceMind — How the Furnace Works and Where We Come In (`EN / KA`)

**Language / ენა:** [English](#english) · [ქართული](#ქართული)

Dec 12, 2026 · FurnaceMind Team

---

## English

### How to read this doc

This is the technical, metallurgical, and engineering companion to the [Business Plan](business-plan.md). It explains how a submerged arc silicomanganese (SiMn) furnace works, how Zestafoni operates today, how FurnaceMind's two software engines close the loop between metallurgy and power dispatch with zero new hardware, and how we build and demo the 48-hour hackathon MVP.

Every claim carries a label so verified plant facts are never mixed with assumptions:

- **\[Verified\]**: from a published source, listed under Sources at the end.
- **\[Contact\]**: confirmed by a smelter working at Zestafoni (December 2026).
- **\[Industry\]**: standard submerged arc furnace (SAF) silicomanganese metallurgy and industrial practice, not yet confirmed for Zestafoni specifically.
- **\[Assumption\]**: our engineering model assumption, ROI estimate, or commercial plan.
- **\[To validate in pilot\]**: plant-specific technical or operational detail to verify during the 6-week pilot.

Rule for the pitch: only \[Verified\] facts and \[Contact\] observations are presented as facts about Zestafoni. Everything else is stated transparently as an engineering hypothesis or target to validate in the pilot.

## 1. The plant

Zestafoni is Georgia's largest ferroalloy plant and its single largest electricity consumer, and it has faced severe margin and market pressure since 2024.

| Fact | Detail | Label |
| --- | --- | --- |
| Founded | Construction from 1931; first metal cast on 30 October 1933 | \[Verified\] |
| Furnaces | 12 electric arc furnaces listed on the company site \[Verified\]; 11 currently in active operation \[Contact\]. Also a sintering plant and a briquette workshop | \[Verified\] / \[Contact\] |
| Output per furnace | A tap every ~2.5 h, 4 taps per 12 h shift, 8–9 t metal + 6–7 t slag per tap (~68 t metal/day per active furnace) | \[Contact\] |
| Energy per ton (SEC) | 4.5–4.9 MWh/t (4,500–4,900 kWh/t) on average, measured per furnace (~9% spread) vs 3,800–4,500+ kWh/t industry range | \[Contact\] / \[Industry\] |
| Recent upgrades | Furnace No. 26 rebuilt (22.5 MW, >$2M, refractory work with Elkem); No. 28 newly built (up to 75 t/day); Hyper-Press briquetting (>500 t/month fines reused); Allmineral slag processing (2013) | \[Verified\] |
| Share of Georgian ferroalloys | About 80% | \[Verified\] |
| Electricity consumption | 700 mln–1 bln kWh/yr operating range (8.3–9.3% of Georgia's national consumption in 2020–2021; 808 mln kWh in 11M 2023 ≈ 880 mln kWh/yr annualized) | \[Verified\] |
| Power source | Primarily its own Vartsikhe hydro cascade: 184 MW (four 46 MW run-of-river units), ~1.0 bln kWh/yr projected; supplemented by market purchases during low-water/peak periods | \[Verified\] + \[Contact\] |
| Workforce | ~1,800 at Zestafoni; up to 3,600 at Chiatura mines | \[Verified\] |
| Recent downturn | 60% output cut in Oct 2024, full halt Nov 2024–Mar 2025 due to weak demand and low global SiMn prices | \[Verified\] + \[Contact\] |
| Management | Under state special management since 2017, extended to April 2029 | \[Verified\] |
| Plant director | Gocha Kurdadze, Doctor of Metallurgy (company site) | \[Verified\] |

The broader Georgian sector is under similar pressure: out of ~20 ferroalloy producers, more than half halted and the rest cut output \[Verified\]. Smaller grid-buying producers (e.g., AMB Alloys in Rustavi) halted specifically because low alloy prices combined with high market electricity tariffs made smelting unprofitable \[Verified\].

## 2. What they make and who buys it

Zestafoni's main product is **silicomanganese (SiMn)**, exported 100% to steelmakers \[Verified\].

- **Grade specification:** Typically **SiMn65** — ~65–68% Mn, 14–20% Si (commercial minimum commonly ≥16–17% Si depending on contract), and <2% C \[Industry\]. Exact chemistry depends on buyer orders.
- **Role in steelmaking:** Silicon and manganese deoxidize and desulfurize molten steel, while manganese adds strength and toughness \[Industry\].
- **Production volumes:** ~289,800 t (2017) and ~217,500 t (2020), all exported \[Verified\].
- **Export destinations:** Europe (e.g., Germany, the Netherlands) and Turkey (main destination for Georgian manganese exports in 2024) \[Verified\].
- **Pricing:** Set globally; plants cannot raise prices, so cost per ton (electricity + manganese ore yield) determines survival \[Verified\].

## 3. Raw materials (the charge / burden, შიხტა)

The furnace burden is a mix of four to five ingredients whose balance governs reduction chemistry, slag volume, electrical resistivity, and specific energy consumption (SEC) \[Industry\].

| Ingredient | Georgian | Chemical role | Function in the furnace | Label |
| --- | --- | --- | --- | --- |
| Manganese ore, concentrate, sinter, briquettes | მადანი, აგლომერატი, ბრიკეტი | MnO, MnO₂ + gangue (SiO₂, Al₂O₃, FeO, CaO) | Primary Mn source. Chiatura deposits average ~26% Mn and are beneficiated before smelting | \[Verified\] grade, \[Industry\] rest |
| Coke / reductant | კოქსი | Fixed carbon (C) | Strips oxygen from MnO and SiO₂ (reduction); also sets electrical conductivity of the coke bed | \[Industry\] |
| Quartzite | კვარციტი | Silica (SiO₂) | Source of silicon in the alloy and silica balance in slag | \[Industry\] |
| Dolomite / limestone (fluxes) | დოლომიტი, კირქვა | CaO, MgO | Tunes slag basicity $(\text{CaO}+\text{MgO})/\text{SiO}_2$ so slag melts cleanly, flows well, and traps less MnO | \[Industry\] |
| Recycled slag / briquetted fines | წიდა, ბრიკეტი | Residual MnO | Recovers leftover manganese; Zestafoni operates Hyper-Press briquetting for fines | \[Verified\] Hyper-Press, \[Industry\] rest |

Consumables that wear continuously \[Industry\]:

- **Søderberg carbon electrodes (ელექტროდი):** Three massive carbon columns baked in situ, slipped downward as tips consume, and requiring periodic planned pauses/reduced-load windows for casing welding and baking.
- **Refractory lining:** High-temperature furnace lining that wears over a multi-year campaign (e.g., Furnace No. 26 refractory rebuilt with Elkem \[Verified\]).

Why burden control drives energy: ore chemistry drifts from batch to batch. Even small mismatches in carbon balance or flux ratio change coke-bed electrical resistance, increase slag volume, trap more MnO in slag, and push SEC upward \[Industry\].

## 4. The furnace itself

A silicomanganese furnace is a circular refractory-lined steel shell with three vertical carbon electrodes buried inside the charge bed — a **submerged arc furnace (SAF)** (მადან-თერმული ღუმელი) \[Industry\].

Key subsystems, top to bottom \[Industry\]:

1. **Furnace transformer:** Steps grid voltage down to low voltage and very high current across discrete **transformer tap positions** (setting secondary voltage). Furnace No. 26 is rated 22.5 MW \[Verified\].
2. **Three electrode columns & hydraulic hoists:** One electrode per electrical phase (A, B, C). Raising or lowering each electrode adjusts electrical resistance and power distribution across phases.
3. **Weighing feeders & charge chutes:** Dosing bins weigh ore, coke, quartzite, and flux and drop the burden continuously into the top of the furnace.
4. **Charge bed (burden):** Porous raw-material column slowly descending, preheating, and pre-reducing as hot CO gas rises from below.
5. **Reaction craters & coke bed:** Hottest zones (~1,600–1,700 °C) beneath electrode tips where final SiO₂ and MnO reduction takes place.
6. **Liquid hearth:** Dense liquid SiMn metal at the bottom, lighter liquid slag floating above it.
7. **Tap hole (სადნობი ხვრელი):** Opened every ~2.5 h (~20 cm above the hearth floor \[Contact\]) to drain metal (~20 min flow \[Contact\]) and slag, then plugged with clay.
8. **Gas hood & off-gas filtration:** Captures hot CO-rich off-gas and dust; Zestafoni operates high-level air filtration and semi-closed No. 26 \[Verified\].

How heating works: AC current flows down each electrode through the resistive coke bed and slag, generating Joule heat plus micro-arcs at the electrode tips \[Industry\]. Electrical behavior and metallurgy are tightly coupled: **more coke lowers bed resistance**, causing electrodes to ride higher (shallow tips → top-heat loss), while **too little coke raises resistance** and starves reduction.

What operators actually control \[Industry\]:

- **Transformer tap** (secondary voltage) and active power target (MW)
- **Electrode depth / resistance setpoint** (automatic controller, or manual override during breaks/imbalance \[Contact\])
- **Burden recipe** (kg of ore, coke, quartzite, flux per charge batch)
- **Tapping timing and planned technological pauses** (electrode slipping/baking, minor repairs)

There is no direct internal temperature sensor in the reaction zone — temperature is the emergent outcome of electrical input, electrode immersion, and burden chemistry.

## 5. The process, step by step

The furnace runs continuously 24/7, tapping about every **2.5 hours** (4 taps per 12-hour shift, ~8 taps/day) \[Contact\].

1. **Ore arrival & prep:** Chiatura ore arrives by rail and is beneficiated, sintered, or briquetted \[Verified\].
2. **Ore batch lab analysis:** Each incoming ore batch is assayed by the plant lab \[Contact\].
3. **Charge recipe calculation:** Technologists recalculate burden percentages for the target alloy grade (`მარკა`) from the ore assay; smelters receive fixed recipe ratios \[Contact\].
4. **Continuous dosing:** Feeders weigh and drop burden into the furnace top \[Industry\].
5. **Smelting & electrode regulation:** Three-phase AC power heats the burden. Electrodes run on automatic control and switch to manual when an electrode breaks or runs short \[Contact\].
6. **Chemical reduction:** Carbon reduces MnO and SiO₂ to liquid metal while releasing CO gas \[Industry\].
7. **Tapping:** Metal (~8–9 t) and slag (~6–7 t) are tapped every ~2.5 h \[Contact\]. A liquid metal heel (~20 cm deep) remains below the tap hole \[Contact\], creating thermal and chemical inertia across consecutive taps \[Industry\].
8. **LIMS / lab turnaround (2–4h delay):** Tapped metal and slag samples go to the lab. At Zestafoni, lab results return before the next tap's charge adjustment \[Contact\] — corresponding to a **~2–4 hour lag** between when burden was dosed and when its resulting metal/slag chemistry is known \[Industry / Contact\].
9. **Reactive Si correction:** If lab Si is low, technologists add reductant on the *next* charge; if high, they cut it. Off-spec metal is rare \[Contact\].
10. **Slag recovery & export:** Slag goes to the Allmineral separator \[Verified\]; SiMn is cast, crushed, sized, and exported \[Industry\].
11. **Digital logging:** Energy consumption, metal weights, and chemical analyses per melt are stored in a plant computer \[Contact\].

### The operational gap FurnaceMind closes

The plant already controls alloy grade well, **but two structural inefficiencies remain**:

1. **2–4h reactive lag & grade-only optimization:** Waiting for LIMS results means burden corrections happen *after* 2–4 hours of suboptimal smelting, and recipes optimize for hitting the SiMn spec with a conservative safety margin rather than minimizing kWh/t and slag MnO loss \[Assumption / To validate in pilot\].
2. **Uncoordinated furnace power dispatch:** Furnaces operate independently without scheduling flexible ±5–8% thermal load or planned technological pauses (electrode burning/lowering, minor repairs) against hourly market tariffs and Vartsikhe HPP generation forecasts \[Assumption / To validate in pilot\].

## 6. The chemistry in plain words

Producing silicomanganese strips oxygen from manganese and silicon oxides using carbon at ~1,600 °C; unreduced oxides form liquid slag \[Industry\].

Primary reduction reactions \[Industry\]:

```latex
\mathrm{MnO + C \rightarrow Mn + CO}
```

```latex
\mathrm{SiO_2 + 2C \rightarrow Si + 2CO}
```

Higher manganese oxides ($\text{MnO}_2, \text{Mn}_2\text{O}_3, \text{Mn}_3\text{O}_4$) pre-reduce in the upper shaft via ascending CO gas, while final $\text{MnO}$ and $\text{SiO}_2$ reduction requires the high-temperature crater around the electrode tips \[Industry\]. Reducing $\text{SiO}_2$ is significantly more endothermic than reducing $\text{MnO}$, so every excess percentage point of Si above spec burns substantial extra electricity \[Industry\].

**Slag (წიდა)** consists of $\text{SiO}_2, \text{CaO}, \text{MgO}, \text{Al}_2\text{O}_3$, and unreduced $\text{MnO}$. Three slag parameters directly control cost \[Industry\]:

- **Slag-to-metal ratio:** At Zestafoni, 6–7 t slag per 8–9 t metal ≈ **0.75 t slag/t alloy** \[Contact\]. Every unnecessary ton of slag consumes ~500 kWh to heat and melt \[Assumption\].
- **Slag basicity:** Defined as:

```latex
B = \frac{\mathrm{CaO} + \mathrm{MgO}}{\mathrm{SiO}_2}
```

  Basicity governs slag melting point, viscosity, electrical resistivity, and the thermodynamic equilibrium between $\text{MnO}$ in slag and $\text{Si}$ in metal \[Industry\].
- **Manganese recovery:** Some Mn always remains trapped as $\text{MnO}$ in slag (typically 8–15% MnO in SiMn slag \[Industry\]). Because ore represents 55–65% of SiMn production cost \[Verified\], improving Mn recovery by **+1.0–1.5 percentage points** is worth **USD 1M+/yr** at Zestafoni scale \[Assumption / To validate in pilot\].

Standard technologist charge spreadsheets assume fixed recovery and reduction coefficients. In operation, real recoveries drift continuously with electrode immersion, phase balance, coke reactivity, furnace aging, and ore moisture — exactly the nonlinear residual that a physics-informed ML soft-sensor learns.

## 7. Where the electricity goes, and where value is recovered

Industry SiMn production requires **3,800–4,500+ kWh/t** \[Industry\]. Zestafoni reports **4,500–4,900 kWh/t** (4.5–4.9 MWh/t) across furnaces \[Contact\] — indicating both high average SEC and ~9% internal variance.

### Energy breakdown \[Industry\]

| Energy sink | Controllable via software? |
| --- | --- |
| Endothermic reduction reactions ($\text{MnO}$, $\text{SiO}_2$) | Fixed by target alloy grade; avoid unnecessary Si overshoot above SiMn65 min |
| Sensible heat in liquid metal | Minimize overheating above tapping temperature |
| Melting and heating liquid slag (~0.75 t/t at Zestafoni \[Contact\]) | **Yes** — optimize flux/quartzite/coke ratio to cut excess slag mass |
| Top, wall, cooling-water, and off-gas heat losses | **Yes** — stabilize electrode depth, power factor ($\cos\varphi$), and phase balance; prevent burden collapses |
| Electrical losses (transformer/busbars) & unstable operation | **Partially** — optimize transformer tap & prevent manual-mode/electrode-break spikes |
| Tariff timing (peak vs off-peak & hydro availability) | **Yes (cost/kWh)** — Engine 2 shifts ±5–8% thermal load and planned pauses out of peak-tariff hours |

### Zestafoni-scale financial impact \[Assumption\]

These figures are aligned directly with the [Business Plan](business-plan.md):

- **Annual electricity baseline:** **700 mln–1 bln kWh/yr** (verified 808 mln kWh in 11M 2023 ≈ 880 mln kWh/yr annualized \[Verified\]; **850 mln kWh/yr** mid-point baseline \[Assumption\]).
- **Engine 1 + Engine 2 energy reduction (3–5%):** **25.5–42.5 mln kWh/yr** saved/optimized \[Assumption\].
- **Weighted tariff value (USD 0.055–0.065/kWh \[Assumption\]):**
  - Low case: $25.5\text{ mln kWh} \times \$0.055 = \mathbf{USD\ 1.40M/yr}$
  - High case: $42.5\text{ mln kWh} \times \$0.065 = \mathbf{USD\ 2.76M/yr}$
  - Range: **USD 1.4–2.7M/yr** from electricity optimization alone.
- **Engine 1 manganese recovery (+1.0–1.5 pp):** **USD 1M+/yr** additional raw-material value (~2,000–3,000 t contained Mn saved \[Assumption\]; exact baseline slag MnO \[To validate in pilot\]).
- **Vartsikhe HPP nuance:** Because Zestafoni owns the 184 MW run-of-river Vartsikhe hydro cascade (~1.0 bln kWh/yr projected \[Verified\]), energy value comes from avoiding expensive peak/winter grid imports and freeing hydro MWh for market sale. For grid-buying smelters (small Georgian producers, India, Ukraine), energy savings are 100% immediate cash.

## 8. Who does what on the plant floor

FurnaceMind is strictly **advisory (human-in-the-loop)** — built to augment existing roles, never override them.

| Role | Georgian | Decisions they own | How FurnaceMind supports them |
| --- | --- | --- | --- |
| Smelter / furnace operator | მდნობელი / ოპერატორი | Transformer tap, electrode mode/depth, reacting to phase imbalance or burden collapse | 15–30 min setpoint cards + 30–60 min anomaly alerts + **Georgian LLM Copilot** |
| Shift foreman | ცვლის უფროსი | Shift execution, approving setpoint changes, coordinating electrode pauses | 12-furnace Control Tower + shift efficiency score + logged accept/reject workflow |
| Process technologist | ტექნოლოგი | Burden recipe, SiMn65 spec, slag basicity limits | Pre-lab Soft-Sensor (Si, Mn, slag MnO) + `scipy.optimize` burden recipe advisor |
| Laboratory (LIMS) | ლაბორატორია | Ore, metal, and slag assays (2–4h cycle) | Feeds ground-truth labels that continuously recalibrate the Soft-Sensor |
| Energy / electrical engineer | ენერგეტიკოსი | Plant power envelope, transformer limits, Vartsikhe & grid dispatch | **24h Multi-Furnace Energy Orchestrator** (`PuLP`) minimizing peak-market purchases |
| Plant management | მენეჯმენტი | Cost/t targets, pilot KPIs, capital/OPEX budgets | Verified USD, kWh, Mn-recovery, and CO₂ reporting |

## 9. Plant data and IT/OT integration

Digital melt records are confirmed to exist at Zestafoni \[Contact\]; real-time PLC/SCADA tag frequency and Vartsikhe forecast interfaces are scoped for verification in pilot Weeks 1–2.

### Data inputs and readiness

| Data stream | Fields | Frequency | Status | Used by |
| --- | --- | --- | --- | --- |
| **PLC / SCADA telemetry** | Phase currents ($I_A, I_B, I_C$), phase voltages ($V_A, V_B, V_C$), active power (MW), transformer tap, electrode positions, $\cos\varphi$, feeder weights | 1-min telemetry target (or per-melt/shift fallback) | Per-furnace power & electrode mode confirmed \[Contact\]; 1-min tag export \[To validate in pilot\] | Engine 1 (Soft-Sensor, 30–60 min anomaly warning) & Engine 2 |
| **LIMS / Lab & Melt Logs** | Ore batch assay ($\text{MnO}, \text{SiO}_2, \text{FeO}, \text{CaO}, \text{MgO}, \text{Al}_2\text{O}_3$, moisture), metal weights & Mn/Si/C, slag weights & MnO/basicity | Per tap (~2.5 h; 2–4 h lab delay) & per ore batch | Digital per-melt computer storage confirmed \[Contact\]; exact export schema \[To validate in pilot\] | Engine 1 (training labels & burden optimizer) |
| **Energy & Hydro Feeds** | Hourly electricity market tariffs (day-ahead / balancing), Vartsikhe HPP run-of-river generation forecast, planned electrode/repair schedules | Hourly (24h rolling horizon) | Public market prices \[Verified\]; Vartsikhe internal forecast feed \[To validate in pilot\] | Engine 2 (24h Load Dispatcher) |

### Graceful degradation for older furnaces

Not all 12 furnaces have identical instrumentation (e.g., rebuilt No. 26 and new No. 28 \[Verified\] vs older units). FurnaceMind supports two ingestion tiers:
- **Full tier (1-min PLC/SCADA + LIMS + hourly tariffs):** Enables full 15–30 min soft-sensing, 30–60 min phase-imbalance/burden-collapse early warnings, and 24h fleet dispatch.
- **Historian / batch fallback (per-melt or per-shift computer logs + hourly meters):** Still delivers historical SEC/MnO audit, batch-level burden optimization, and hourly peak-tariff pause scheduling with zero hardware additions.

### IT/OT security architecture

- **Unidirectional read-only boundary:** Connects via read-only OPC UA / Modbus TCP client, mirrored SQL/historian replica, or scheduled SFTP/CSV drop. **Zero PLC write-back path** exists in software or network architecture.
- **On-premise deployment option:** Entire backend (`Python 3.11 + FastAPI + LightGBM/SciPy/PuLP + DuckDB/SQLite`) deploys as a containerized appliance inside the plant's OT/DMZ server room so proprietary recipes and production data never leave the site.
- **LLM data minimization:** The Georgian LLM Copilot (Gemini API) receives only structured metric summaries and anonymized setpoint deltas (enterprise zero-retention mode), with a local open-weight LLM option for strictly air-gapped networks.
- **Auditability:** Role-based access control (RBAC) and immutable logs of all recommendations and human accept/reject actions.

## 10. Where we come in: FurnaceMind's two-engine architecture

FurnaceMind closes the loop between **submerged arc furnace metallurgy** and **plant-wide power economics** through two coupled software engines wrapped in a human-in-the-loop operator interface.

```
[PLC/SCADA 1-min] + [LIMS 2–4h delay] + [Hourly Tariffs + Vartsikhe HPP Forecast]
                           │ (Read-only ingestion → DuckDB/SQLite)
         ┌─────────────────┴──────────────────┐
         ▼                                    ▼
┌─────────────────────────────────┐  ┌────────────────────────────────────────┐
│ ENGINE 1: Metallurgical         │  │ ENGINE 2: Multi-Furnace Energy         │
│ Soft-Sensor & Burden Optimizer  │  │ Orchestrator (12 Furnaces, 24h)        │
│ • Physics mass/energy baseline  │  │ • PuLP / OR-Tools MILP scheduler       │
│ • LightGBM/XGBoost residual ML  │◄─┤ • ±5–8% safe thermal power band        │
│ • Pre-lab Si, Mn, slag MnO, SEC │  │ • Aligns electrode/repair pauses       │
│ • scipy.optimize (SiMn65 & B)   │  │   with expensive peak tariff hours     │
│ • 30–60m phase/collapse alerts  │  │ • Minimizes peak grid purchases        │
└────────────────┬────────────────┘  └───────────────────┬────────────────────┘
                 └───────────────────┬───────────────────┘
                                     ▼
        ┌────────────────────────────────────────────────────────┐
        │ OPERATOR COPILOT UI (Next.js + Georgian LLM Copilot)   │
        │ • 15–30 min concrete setpoints (+kg coke, tap #)       │
        │ • Human-in-the-loop Accept / Reject → Feedback loop    │
        └────────────────────────────────────────────────────────┘
```

### Engine 1: Metallurgical Soft-Sensor & Burden Optimizer

1. **Physics Baseline (no AI):** Computes stoichiometric mass balance (metal Mn/Si/Fe/C, slag volume, slag basicity $B = (\text{CaO}+\text{MgO})/\text{SiO}_2$) and theoretical energy demand from burden weights and ore assay. Anchors predictions in physical laws.
2. **Physics-Informed ML Residual (`LightGBM / XGBoost`):** Trained on historical telemetry + LIMS labels to predict what fixed textbook formulas miss — real Mn recovery, real slag MnO %, real metal Si %, and real SEC (kWh/t) — using physics-engineered features (coke ratio, predicted slag/metal ratio, phase current asymmetry, $\cos\varphi$, electrode depth variance, rolling previous-tap metal-heel state) with monotonic constraints (e.g., higher slag volume cannot lower SEC).
3. **Pre-Lab Soft-Sensing & 15–30 Min Burden Optimization (`scipy.optimize`):** Every 15–30 minutes — hours before the 2–4h LIMS assay returns — optimizes `kg_coke`, `kg_quartzite`, `kg_flux`, and discrete `transformer_tap` to minimize predicted SEC subject to:
   - SiMn65 alloy spec (Mn and Si inside bounds with model-uncertainty safety margin)
   - Slag basicity $B = (\text{CaO}+\text{MgO})/\text{SiO}_2$ within workable fluidity window
   - Furnace electrical/thermal operating limits
   - Concrete output example: *"+18 kg coke, −12 kg quartzite, transformer tap 14 → expected −110 kWh/t, slag MnO −0.8 pp."*
4. **30–60 Min Advance Anomaly Detection:** Tracks 3-phase current/voltage imbalance, resistance drift, $\cos\varphi$ drops, and electrode-hoist oscillations to warn operators 30–60 minutes before severe **phase imbalance** or **burden collapse** (cave-in / crust slip) \[Assumption / To validate in pilot\].
5. **Georgian LLM Copilot (`Gemini API`):** Translates SHAP feature attributions, physics constraints, and optimization deltas into concise Georgian guidance for shift smelters (*why* the change is suggested and *what risk* it prevents).

### Engine 2: Multi-Furnace Energy Orchestrator

1. **Inputs:** 24-hour hourly Vartsikhe HPP generation forecast, hourly day-ahead/balancing electricity tariffs, per-furnace rated MW and current thermal state from Engine 1, and scheduled technological pauses (electrode casing welding/burning, slipping, minor repairs).
2. **Mathematical Formulation (`PuLP / OR-Tools`):** Mixed-Integer Linear Program (MILP) minimizing total 24-hour net electricity cost (grid peak purchases minus surplus hydro value) across all **12 furnaces**, subject to:
   - Each active furnace stays within its safe **±5–8% thermal power band** (hard-locked by plant technologists to prevent hearth cooling or crusting \[To validate in pilot\]).
   - Daily plant production tonnage target is preserved (energy shaved in peak hours is compensated in cheap off-peak / high-hydro hours).
   - Planned technological pauses are shifted into the highest-tariff hours without exceeding maintenance crew concurrency limits.
   - Ramp-rate and transformer tap-change frequency constraints protect electrical equipment.

### What FurnaceMind adds over current plant practice

| Current plant operation \[Contact\] / \[Industry\] | With FurnaceMind (Advisory Copilot) |
| --- | --- |
| Burden recalculated per ore batch for grade only | Burden optimized every 15–30 min for **minimum SEC & minimum slag MnO** within SiMn65 spec |
| Reactive Si correction after 2–4h lab delay (one melt late) | **Proactive pre-lab soft-sensor** predicts Si, MnO, and SEC during the heat |
| 4.5–4.9 MWh/t spread unattributed across furnaces | Real-time SHAP attribution & fleet efficiency benchmarking across all 12 furnaces |
| Electrode/phase instability caught manually after onset | **30–60 min advance warning** of phase imbalance and burden collapse |
| Furnaces run independently of hourly tariffs & hydro flow | **24h 12-furnace MILP orchestrator** shifts ±5–8% load & planned pauses off peak tariffs |
| Tribal operator knowledge stays undocumented | Captured in software and explained in plain Georgian via LLM Copilot |

## 11. 48-hour hackathon MVP and live demo

Because no public melt-by-melt silicomanganese dataset exists, our 48-hour MVP implements the complete production software architecture backed by a **physics-based synthetic 12-furnace plant simulator** calibrated to Zestafoni's real operating parameters (\[Contact\] and \[Verified\]). In the 6-week pilot, the simulator is swapped for read-only plant feeds while both engines and the UI stay identical.

### Five MVP deliverables

| Module | What it does | Key tech |
| --- | --- | --- |
| **(a) Physics-Based Synthetic Data Generator** | Generates realistic 12-furnace data: 1-min PLC/SCADA telemetry (phase $I/V$, active MW, tap, electrode position, $\cos\varphi$, feeder weights), 2–4h delayed LIMS lab records, ore drift, planted phase-imbalance/collapse precursors, and hourly Vartsikhe HPP + tariff profiles. Calibrated to 4.5–4.9 MWh/t, 8–9 t metal, 6–7 t slag, ~2.5h taps \[Contact\]. **Frozen before ML training** so models never see hidden truth parameters. | Python 3.11, NumPy, DuckDB/SQLite |
| **(b) 12-Furnace Control Tower Dashboard** | Fleet-wide live overview: per-furnace active MW vs ±5–8% band, predicted SEC (kWh/t), efficiency score (0–100), and real-time 30–60 min anomaly alert badges (phase imbalance / burden collapse). | Next.js, TypeScript, Tailwind CSS, Recharts, FastAPI |
| **(c) Furnace Deep-Dive & Georgian LLM Copilot** | Drill into any furnace: live LightGBM/XGBoost soft-sensor curves (predicted vs delayed lab Si, Mn, slag MnO, SEC), SHAP root-cause breakdown, `scipy.optimize` SiMn65 & basicity-constrained setpoint card (`+18 kg coke, −12 kg quartzite, tap 14`), Accept/Reject button, and **Georgian LLM Copilot** chat/explainer. | LightGBM/XGBoost, SciPy, Gemini API, Next.js |
| **(d) 24h Multi-Furnace Load Dispatcher** | Live `PuLP / OR-Tools` MILP schedule showing hourly Vartsikhe HPP forecast vs market tariffs, 12-furnace power allocation within ±5–8% thermal bands, and shifted planned technological pauses minimizing peak-market purchases. | PuLP / OR-Tools, FastAPI, Recharts |
| **(e) Interactive What-If Crisis Simulator** | Interactive sliders/presets (e.g., *Winter Vartsikhe Hydro Drop −30%*, *Peak Tariff Spike +40%*, *Chiatura Ore MnO Drop*, *Electrode Break on Furnace #4*) comparing baseline vs FurnaceMind in **kWh, USD, and CO₂**. | FastAPI simulation endpoint, Next.js + Recharts |

### Production-ready tech stack

| Layer | Technology |
| --- | --- |
| Backend API | **Python 3.11 + FastAPI** |
| Predictive ML & Explainability | **LightGBM / XGBoost** + SHAP |
| Burden Optimization (Engine 1) | **SciPy** (`scipy.optimize` constrained nonlinear/SLSQP solver) |
| Fleet Energy Dispatch (Engine 2) | **PuLP** (or Google OR-Tools) MILP solver |
| Operator Language Layer | **Gemini API** (Georgian LLM Copilot) |
| Frontend UI | **Next.js + TypeScript + Tailwind CSS + Recharts** |
| Analytical & Operational Store | **DuckDB / SQLite** |

### Repository layout

```
furnacemind/
  backend/
    simulator/
      config.py          # Zestafoni-calibrated 12-furnace constants
      physics.py         # Mass/energy balance, slag basicity, hidden recovery truth
      telemetry.py       # 1-min PLC/SCADA generator + phase imbalance/collapse events
      lims.py            # 2–4h delayed lab assay generator + ore drift
      energy_profile.py  # Hourly Vartsikhe HPP hydro + market tariff curves
      generate.py        # Freeze synthetic DuckDB/SQLite dataset
    engine1_metallurgy/
      textbook.py        # Public mass/energy balance (no hidden simulator params)
      soft_sensor.py     # LightGBM/XGBoost SEC, Si, Mn, slag MnO + anomaly classifier
      burden_opt.py      # scipy.optimize SiMn65 + basicity burden & tap optimizer
      copilot_llm.py     # Gemini API Georgian operator explanation layer
    engine2_dispatch/
      orchestrator.py    # PuLP / OR-Tools 24h 12-furnace MILP load & pause scheduler
    simulation/
      what_if.py         # Crisis scenario evaluator (before/after kWh, USD, CO2)
    api/
      main.py            # FastAPI endpoints for Control Tower, Deep-Dive, Dispatch, What-If
  frontend/              # Next.js + TypeScript + Tailwind + Recharts
    src/app/
      page.tsx           # 12-Furnace Control Tower
      furnace/[id]/      # Furnace Deep-Dive + Burden Advisor + Georgian LLM Copilot
      dispatch/          # 24h Load Dispatcher (Vartsikhe + Tariffs)
      simulator/         # Interactive What-If Crisis Simulator
  data/                  # Frozen DuckDB/SQLite database + serialized models
```

### Core data schema (DuckDB / SQLite)

| Table | Key columns | Granularity |
| --- | --- | --- |
| `scada_telemetry` | `ts`, `furnace_id` (1–12), `i_a`, `i_b`, `i_c`, `v_a`, `v_b`, `v_c`, `active_mw`, `tap_pos`, `elec_pos_a/b/c`, `cos_phi`, `kg_ore`, `kg_coke`, `kg_quartzite`, `kg_flux`, `elec_mode` | 1-minute |
| `lims_melts` | `tap_ts`, `lab_available_ts` (+2–4h), `furnace_id`, `ore_MnO/SiO2/FeO/CaO/MgO/Al2O3/moisture`, `metal_t`, `slag_t`, `metal_Mn/Si/C`, `slag_MnO`, `slag_basicity`, `mwh`, `sec_kwh_t`, `in_spec` | Per tap (~2.5h) |
| `energy_market` | `hour_ts`, `vartsikhe_mw_forecast`, `grid_tariff_usd_kwh`, `co2_factor_kg_kwh`, `planned_pause_furnace_id` | Hourly (24h) |
| `advisory_log` | `ts`, `furnace_id`, `delta_coke_kg`, `delta_quartzite_kg`, `delta_flux_kg`, `rec_tap`, `pred_sec_saving`, `georgian_explanation`, `operator_action` | Per 15–30 min |

### Honesty & anti-leakage rules (synthetic validation)

- **Freeze the simulator first:** Generate and lock the synthetic DuckDB dataset before training LightGBM/XGBoost; never tune simulator equations to inflate ML metrics.
- **Strict separation of physics:** `textbook.py` uses only public metallurgical balance equations; ML models never read hidden ground-truth furnace efficiencies or true recovery parameters.
- **Time-split validation:** Train on earlier historical windows and evaluate strictly forward in time (with 2–4h LIMS delay enforced so no future lab values leak into pre-lab predictions).

### 48-hour hackathon execution plan

| Window | Milestone | Done when |
| --- | --- | --- |
| **Hours 0–10** | Build & calibrate synthetic generator (`12 furnaces`, 1-min telemetry, 2–4h LIMS delay, Vartsikhe/tariff curves); **freeze DuckDB** | Calibration checks pass (4.5–4.9 MWh/t, 8–9 t metal, 6–7 t slag, realistic anomalies) |
| **Hours 10–22** | Train LightGBM Soft-Sensor + anomaly detector; build `scipy.optimize` burden optimizer (SiMn65 + basicity); build `PuLP` 24h dispatcher; expose FastAPI endpoints | API returns live predictions, setpoints, 24h dispatch schedule, and What-If kWh/USD/CO₂ deltas |
| **Hours 22–36** | Build Next.js + Tailwind + Recharts frontend (Control Tower, Furnace Deep-Dive + Gemini Georgian Copilot, 24h Dispatcher, What-If Simulator) | End-to-end interactive demo works locally with fixed seed |
| **Hours 36–44** | Integrate What-If crisis presets, polish charts/Georgian UX, add offline fallback cache for Gemini API | Full live demo runs smoothly in <2 minutes |
| **Hours 44–48** | Rehearse 3-minute pitch, record backup video, drill Q&A (Vartsikhe hydro, PLC availability, ROI math, IT/OT security) | Demo frozen & pitch ready |

### Live demo & 3-minute pitch flow (`3:00` / `180 s`)

1. **Hook & Problem (30 s):** SiMn uses 3,800–4,500+ kWh/t; Zestafoni burns 700 mln–1 bln kWh/yr at 4.5–4.9 MWh/t with 2–4h lab lag and uncoordinated dispatch, while giants like Kazchrome and Eramet build AI in-house.
2. **Insight & Solution (20 s):** Software-only, read-only Closed-Loop Copilot with two engines: Metallurgical Soft-Sensor + Multi-Furnace Energy Orchestrator.
3. **Live Demo (45 s):**
   - **5-Furnace Bilingual View (`01`–`05`):** Show all 4 states (Optimal, Watch, Alert, Reserve) and instant `EN | ქარ` switch with zero layout shift.
   - **Multi-Furnace Open (`04` Alert + `03` Watch):** Show 3-phase currents, Soft-Sensor SEC ahead of 2–4h delayed LIMS dots, SLSQP burden setpoints, and status-specific **"What To Do"** checklist + Copilot.
   - **Dispatch & Simulator Tabs:** Show `PuLP` 24h peak-tariff pause shifting and instant What-If before/after **kWh, USD, and CO₂**.
4. **Architecture, ROI, Market, Model, Moat, Pilot & Ask (85 s):** Read-only on-prem DMZ; USD 1.4–2.7M/yr energy + USD 1M+/yr Mn recovery at Zestafoni scale; 500+ ferroalloy plants global TAM; 6-week pilot on 1–2 furnaces → USD 5–10k/mo SaaS + 10–15% Year-1 gain-share; ₾10,000 grant to launch the 6-week pilot.

*Mandatory disclosure slide/line:* "Live demo runs on a 12-furnace physics simulator calibrated to Zestafoni's real operating figures; our 6-week read-only pilot validates accuracy and savings on actual plant data before touching operations."

## 12. Business model, ROI, and market alignment

*(Full commercial strategy, competitive matrix, and GTM sequence are maintained in the [Business Plan](business-plan.md). Key aligned figures summarized here for engineering consistency.)*

| Parameter | Aligned Value | Label |
| --- | --- | --- |
| **Target SEC & Savings** | 3–5% electricity cut on 700 mln–1 bln kWh/yr (850 mln mid-point) = **25.5–42.5 mln kWh/yr** | \[Assumption\] |
| **Energy Financial Value** | **USD 1.4–2.7M/yr** at USD 0.055–0.065/kWh weighted tariff | \[Assumption\] |
| **Mn Recovery Value** | **+1.0–1.5% Mn recovery** = **USD 1M+/yr** (ore is 55–65% of SiMn cost \[Verified\]) | \[Assumption / To validate in pilot\] |
| **Pilot Structure** | **6-week pilot on 1–2 furnaces** (Weeks 1–2 audit → Weeks 3–4 shadow mode → Weeks 5–6 advisory trial) | \[Assumption\] |
| **Commercial Pricing** | **USD 5–10k/month SaaS** + **10–15% gain-share on verified Year-1 savings** (Year 2+: pure SaaS) | \[Assumption\] |
| **Global TAM** | **500+ ferroalloy plants globally** (SiMn, FeMn, FeCr, FeSi) → **USD 30–60M/yr recurring SaaS ARR** (excl. Year-1 gain-share) | \[Assumption / Industry\] |
| **Hackathon Grant Ask** | **₾10,000** for read-only pilot connectors, on-prem packaging, metallurgy advisor, and 6-week pilot execution | \[Assumption\] |

### Alloy extensibility (same platform, swappable chemistry module)

| Alloy | Shared SAF physics | What changes | Primary geographies |
| --- | --- | --- | --- |
| **SiMn / FeMn** | Submerged arc, 3-electrode AC, slag/metal tap, 24h tariff dispatch | MnO/SiO₂ reduction & basicity module (launch product) | Georgia, India, Ukraine, Europe |
| **FeCr** | Identical SAF & fleet dispatch engine | $\text{Cr}_2\text{O}_3$ reduction & Cr/Fe slag thermodynamics | Kazakhstan (Kazchrome), India, South Africa |
| **FeSi / Si metal** | Identical SAF & fleet dispatch engine | High-Si silica reduction (slagless / low-slag balance) | Europe, Kazakhstan, Americas |

## 13. Technical and pilot risks

| Risk | Status | Engineering / Operational Mitigation |
| --- | --- | --- |
| **1-min PLC/SCADA telemetry unavailable on older furnaces** | \[To validate in pilot\] | Dual-mode architecture: falls back gracefully to per-melt/shift digital logs (\[Contact\]) + hourly furnace power meters without requiring hardware sensors. |
| **4.5–4.9 MWh/t spread is driven mainly by furnace age/size** | \[To validate in pilot\] | Weeks 1–2 audit decomposes furnace-fixed vs controllable variance first; Engine 2 (peak-tariff dispatch) and maintenance prioritization remain valuable even if structural variance is high. |
| **±5–8% thermal band shifting disturbs slag chemistry or crust** | \[To validate in pilot\] | Power bands and ramp rates are strictly bounded by plant technologists per furnace; Engine 1 monitors thermal health continuously; human approval required on every shift. |
| **30–60 min anomaly lead time degrades under noisy sensors** | \[To validate in pilot\] | Validated in Weeks 3–4 shadow mode before enabling operator alerts; alert thresholds tuned to minimize false alarms (precision ≥70% gate). |
| **Own hydro (Vartsikhe) reduces direct cash urgency in wet seasons** | Confirmed \[Verified\] + \[Contact\] | Model winter peak grid-purchase avoidance + summer hydro export opportunity value; quantify Mn recovery (USD 1M+/yr); pilot grid-buying Georgian plants in parallel. |
| **OT security / recipe confidentiality objections** | Standard industrial concern | Strict read-only OT boundary (zero PLC write-back), containerized on-premise deployment in plant DMZ, anonymized/zero-retention LLM calls or local LLM fallback. |
| **Circular synthetic demo skepticism ("simulated success")** | Expected judge question | Frozen simulator calibrated to real Zestafoni figures, strict hidden-truth separation, transparent disclosure on slides, and 6-week read-only pilot on real plant data as immediate next step. |

## 14. Field validation and open pilot questions

### Confirmed by Zestafoni plant contact \[Contact\]

Interviews with a Zestafoni smelter established five operational facts that directly anchor FurnaceMind's design:

| Area | Confirmed Observation \[Contact\] | Design Implication |
| --- | --- | --- |
| **Fleet & Output** | 11 furnaces currently active (12 installed \[Verified\]); ~2.5h tap cycle (4 taps/12h); 8–9 t metal + 6–7 t slag per tap (~68 t/day/furnace) | High tap volume (~80–90 taps/day fleet-wide, ~30,000+ melts/yr) provides abundant ML training data; slag-to-metal ratio (~0.75) confirms major slag energy & MnO headroom. |
| **Energy Spread** | Power measured per furnace; **4.5–4.9 MWh/t** average (~9% spread) | Confirms measurable furnace/melt variance above the 3,800–4,500+ kWh/t industry benchmark. |
| **Data Digitization** | Consumption, metal weights, and lab analyses per melt are stored digitally in a computer | Removes "paper-only plant" risk; read-only digital ingestion is immediately feasible. |
| **Recipe & Lab Loop** | Burden recalculated per new ore batch; lab returns before the next charge; off-spec metal is rare (mostly Si, corrected via reductant) | Plant controls grade reactively on the ~2.5h tap / 2–4h lab cycle; FurnaceMind shifts focus from *catching off-spec* to **proactive pre-lab 15–30 min SEC & MnO optimization**. |
| **Electrodes & Power** | Electrodes run automatic, switched to manual when broken/short; Vartsikhe hydro supplies most power | Electrode instability directly drives energy spikes (target for 30–60 min warnings); Vartsikhe hydro forecast is core to Engine 2 dispatch. |

### Open technical & commercial items \[To validate in pilot\]

These specific questions are resolved during **Pilot Weeks 1–2** with the Chief Technologist, Energy Manager, and Automation/IT Lead:

1. **PLC / SCADA telemetry granularity:** Which of the 12 furnaces (especially rebuilt No. 26 and new No. 28 vs older units) log 1-min electrical tags (phase $I/V$, active MW, transformer tap, electrode position, $\cos\varphi$, feeder weights) in a historian, and via what protocol (OPC UA, Modbus, SQL)?
2. **Exact LIMS turnaround & slag MnO baseline:** What is the exact minute-level delay from tap to LIMS entry, and what is the historical distribution of slag MnO % and Mn recovery across furnaces?
3. **Thermal band & pause flexibility:** What safe active-power band (e.g., ±5% vs ±8%) and ramp rate do technologists approve per furnace, and how many hours of planned electrode burning/maintenance pauses per week can be shifted into peak-tariff windows?
4. **Vartsikhe HPP dispatch & seasonal tariffs:** How does Zestafoni forecast daily Vartsikhe run-of-river output, what is the seasonal split between internal hydro and market peak purchases, and what exact weighted tariff applies?
5. **Decision authority & M&V sign-off:** Who signs the read-only data agreement, owns the 6-week pilot KPIs, and approves post-pilot SaaS + Year-1 gain-share procurement?

## 15. Glossary / ლექსიკონი (`EN / KA`)

Plant engineers use Georgian and English metallurgical terms interchangeably across operations.

| English | ქართული | Meaning / მნიშვნელობა |
| --- | --- | --- |
| Submerged arc furnace (SAF) | მადან-თერმული ღუმელი | Electric furnace with electrodes buried in the charge bed / ელექტროღუმელი, რომელშიც ელექტროდები შიხტაშია ჩაძირული |
| Specific energy consumption (SEC) | კუთრი ენერგომოხმარება | Electricity used per ton of alloy produced (kWh/t or MWh/t) / 1 ტონა შენადნობზე დახარჯული ენერგია |
| Electrode | ელექტროდი | Søderberg carbon column carrying AC current into the charge / ნახშირბადის სვეტი, რომელსაც დენი შიხტაში შეაქვს |
| Charge / Burden | შიხტა | Mix of ore, coke, quartzite, and flux fed into the furnace / მადნის, კოქსის, კვარციტისა და ფლუსის ნარევი |
| Ore | მადანი | Manganese-bearing rock (e.g., Chiatura concentrate/sinter) / მანგანუმის შემცველი ქანი (ჭიათურის კონცენტრატი/აგლომერატი) |
| Coke | კოქსი | Carbon reductant that strips oxygen and conducts current / ნახშირბადის აღმდგენი და დენის გამტარი |
| Quartzite | კვარციტი | Silica rock ($\text{SiO}_2$), primary silicon source / სილიციუმის წყარო ($\text{SiO}_2$) |
| Flux (dolomite, limestone) | ფლუსი (დოლომიტი, კირქვა) | CaO/MgO additives tuning slag basicity and fluidity / წიდის ფუძიანობისა და დენადობის მარეგულირებელი დანამატები |
| Slag | წიდა | Molten waste oxide layer floating on liquid metal / თხევად ლითონზე მცურავი გამდნარი ოქსიდების ფენა |
| Silicomanganese (SiMn) | სილიკომანგანუმი | Mn–Si–Fe alloy for steelmaking (e.g., SiMn65) / ფოლადის წარმოებისთვის განკუთვნილი Mn–Si–Fe შენადნობი |
| Tapping | ლითონის გამოშვება | Draining liquid metal and slag from the tap hole / თხევადი ლითონისა და წიდის გამოშვება |
| Tap hole | სადნობი ხვრელი | Refractory opening near hearth bottom for tapping / ღუმელის ქვედა ნაწილში მდებარე გამოშვების ხვრელი |
| Transformer tap | ტრანსფორმატორის საფეხური | Discrete voltage step controlling furnace electrical power / ძაბვის საფეხური ღუმელის სიმძლავრის სამართავად |
| Power factor ($\cos\varphi$) | სიმძლავრის კოეფიციენტი | Ratio of active to apparent AC power; signals arc/bed health / აქტიური და სრული სიმძლავრის ფარდობა |
| Basicity | ფუძიანობა | $(\text{CaO}+\text{MgO})/\text{SiO}_2$ ratio governing slag chemistry / წიდის ქიმიური ბალანსის მაჩვენებელი |
| Recovery (Mn) | ამოკრეფა / გამოსავლიანობა | Share of input manganese recovered into saleable metal / მადნიდან ლითონში გადასული მანგანუმის წილი |
| Soft sensor | სოფტ-სენსორი | Physics + ML model predicting delayed chemistry in real time / ფიზიკა + ML მოდელი რეალურ დროში ქიმიის პროგნოზისთვის |
| Burden collapse / cave-in | შიხტის ჩამოშლა | Sudden charge slump causing phase imbalance and SEC jumps / შიხტის უეცარი ჩამოშლა, რომელიც იწვევს დისბალანსს და SEC-ის ზრდას |

---

## ქართული

### 1. ქარხანა და პროდუქტი

ზესტაფონის ფეროშენადნობთა ქარხანა (დაარსდა 1933 წელს `[Verified]`) საქართველოს უდიდესი ფეროშენადნობთა მწარმოებელი (~80% წილი) და ელექტროენერგიის უმსხვილესი მომხმარებელია (`700 მლნ–1 მლრდ კვტ·სთ/წ`, 2023 წლის 11 თვეში `808 მლნ კვტ·სთ` `[Verified]`):
- **ღუმელები:** `12` დამონტაჟებული (`[Verified]`) / `11` მუშა (`[Contact]`), თითოეული გამოშვება ~2.5 საათში (4 გამოშვება 12სთ ცვლაში, `8–9 ტ` ლითონი + `6–7 ტ` წიდა `[Contact]`).
- **კუთრი ენერგომოხმარება (SEC):** საშუალოდ `4.5–4.9 მგვტ·სთ/ტ` (`[Contact]`) — ~9%-იანი გაფანტვა ინდუსტრიული `3,800–4,500+ კვტ·სთ/ტ` ნორმის ფონზე (`[Industry]`).
- **მთავარი პროდუქტი:** სილიკომანგანუმი (`SiMn65`: ~65–68% Mn, 14–20% Si, <2% C), 100% ექსპორტზე (ევროპა და თურქეთი `[Verified]`).
- **კვების წყარო:** ძირითადად საკუთარი ვარციხის ჰესის კასკადი (`184 მგვტ`, მოდინებაზე მომუშავე `[Verified]`), ხოლო დაბალწყლიან/პიკურ პერიოდებში — ბაზარზე შეძენილი ელექტროენერგია.

### 2. ნედლეული, ღუმელის აგებულება და ქიმია

მადან-თერმული ღუმელი (SAF) შედგება ტრანსფორმატორისგან (საფეხურებით), სამი ვერტიკალური ნახშირბადის ელექტროდისგან (ფაზები A, B, C), დოზატორებისგან, შიხტის ფენისგან, ~1,600–1,700 °C სარეაქციო ზონისა და სადნობი ხვრელისგან.
- **შიხტა (ნედლეული):** მანგანუმის მადანი/აგლომერატი (`MnO/MnO₂`), კოქსი (`C` აღმდგენი და გამტარი), კვარციტი (`SiO₂`) და დოლომიტი/კირქვა (`CaO/MgO` ფლუსი).
- **ძირითადი რეაქციები:** $\mathrm{MnO + C \rightarrow Mn + CO}$ და $\mathrm{SiO_2 + 2C \rightarrow Si + 2CO}$. ზედმეტი Si-ს აღდგენა დიდ ელექტროენერგიას მოიხმარს, ხოლო წიდის ფუძიანობა $B = (\mathrm{CaO}+\mathrm{MgO})/\mathrm{SiO}_2$ მართავს წიდაში დაკარგულ `MnO`-ს (`+1.0–1.5 pp` Mn ამოკრეფა ≈ `USD 1M+/წ` ზესტაფონის მასშტაბზე `[Assumption]`).
- **ელექტრული და ქიმიური კავშირი:** ზედმეტი კოქსი ამცირებს წინაღობას და ელექტროდები ზევით იწევს (სითბოს დანაკარგი ზედა ზონიდან); კოქსის ნაკლებობა ზრდის წინაღობას და აფერხებს აღდგენას.

### 3. საოპერაციო ხარვეზი და FurnaceMind-ის ორი ძრავი

ქარხანა უკვე აკონტროლებს მარკას და ინახავს დნობის მონაცემებს კომპიუტერში (`[Contact]`), მაგრამ რჩება ორი სტრუქტურული დანაკარგი: (1) 2–4-საათიანი LIMS ლაბორატორიული დაყოვნება და (2) ღუმელების არაკოორდინირებული მუშაობა პიკური ტარიფების დროს.

FurnaceMind ამ ხარვეზებს ხურავს მხოლოდ წაკითხვის (`read-only`) OT საზღვრით, PLC-ზე ჩაწერის გარეშე, ორი დაკავშირებული ძრავით:
1. **ძრავი 1 (სოფტ-სენსორი და შიხტის ოპტიმიზატორი):** ფიზიკური ბალანსი + გრადიენტული ბუსტინგი პროგნოზირებს SEC-ს, Si/Mn-ს და წიდის MnO-ს ლაბორატორიამდე; `SciPy SLSQP` ითვლის კოქსის/კვარციტის/დოლომიტისა და საფეხურის კორექციებს `SiMn65` სტანდარტის დაცვით; 30–60 წთ ადრე აფრთხილებს ფაზურ დისბალანსზე და ოპერატორს აძლევს ორენოვან (`EN / KA`) ახსნასა და **„რა უნდა გაკეთდეს“** ნაბიჯებს.
2. **ძრავი 2 (24სთ ენერგიის დისპეტჩერი):** `PuLP MILP` ანაწილებს დატვირთვას უსაფრთხო `±5–8%` თერმულ დიაპაზონში და გადააქვს გეგმური ტექნოლოგიური პაუზები პიკური საათებიდან ვარციხის ჰესის პროგნოზის გათვალისწინებით.

### 4. IT/OT უსაფრთხოება, 3-წუთიანი დემო და პილოტი

- **უსაფრთხოება:** ცალმხრივი `read-only` კავშირი (OPC UA, Modbus, SQL/CSV), PLC-ზე ჩაწერის სრული აკრძალვა, ქარხნის შიდა DMZ სერვერზე განთავსება და 100% ოფლაინ მუშაობა.
- **3-წუთიანი პიჩი და დემო:** ჰუკი და პრობლემა (`30 წმ`) → ინსაითი და ორი ძრავი (`20 წმ`) → ცოცხალი ორენოვანი 5-ღუმელიანი პანელის დემო (`45 წმ`) → უსაფრთხოება, ROI, ბაზარი, ბიზნეს მოდელი, პილოტი და `₾10,000` გრანტის მოთხოვნა (`85 წმ`).
- **6-კვირიან პილოტში გადასამოწმებელი საკითხები (`[To validate in pilot]`):** 1-წუთიანი PLC ტეგების ხელმისაწვდომობა თითოეულ ღუმელზე, LIMS დაყოვნების ზუსტი წუთები და წიდის MnO საბაზისო დონე, ტექნოლოგების მიერ დამტკიცებული თერმული დიაპაზონი (`±5–8%`) და პაუზების მოქნილობა, ვარციხის ჰესის დღიური პროგნოზის ფორმატი.

## Sources

- [History of Zestafoni Ferroalloy Plant (gm.ge)](https://www.gm.ge/en/?p=5668): founding date, 12 furnaces, sintering, briquettes
- [Georgian Manganese management (gm.ge)](https://www.gm.ge/en/?p=23): plant director
- [Furnace No. 28 and Metallurgist Day (gm.ge)](https://www.gm.ge/en/%e1%83%af%e1%83%9d%e1%83%a0%e1%83%af%e1%83%98%e1%83%90%e1%83%9c-%e1%83%9b%e1%83%90%e1%83%9c%e1%83%92%e1%83%90%e1%83%9c%e1%83%94%e1%83%96%e1%83%9b%e1%83%90-%e1%83%9b%e1%83%94%e1%83%a2%e1%83%90%e1%83%9a/)
- [Hyper-Press zero-waste technology (gm.ge)](https://www.gm.ge/en/?p=6499)
- [Furnace No. 26 overhaul (cbw.ge)](https://cbw.ge/business/georgian-manganese-invested-2-million-in-expanding-its-production)
- [Slag hydro-separator, Allmineral (finchannel)](https://finchannel.com/?p=39275)
- [Largest electricity consumers in Georgia (bm.ge)](https://bm.ge/en/news/which-companies-consume-the-most-electricity-in-georgia/95928)
- [Electricity consumption rating 11M2023 (bm.ge)](https://bm.ge/en/news/which-companies-consume-the-most-electricity-rating)
- [Zestafoni production cut 60% (Georgia Today)](https://georgiatoday.ge/georgian-manganese-ferroalloy-plant-reduces-silicomanganese-production-by-60)
- [Plant resumes after four-month halt (Interfax)](https://interfax.com/newsroom/top-stories/110516/)
- [Special management extended to 2029 (bm.ge)](https://bm.ge/en/news/georgian-manganese-to-remain-under-the-special-management-regime-for-another-4-years)
- [Workforce numbers (JAMnews)](https://jam-news.net/?p=199046)
- [Most Georgian ferroalloy plants at a standstill (Commersant)](https://old.commersant.ge/en/post/most-georgian-ferroalloys-plants-at-a-standstill)
- [Ferroalloy producers halt amid high power costs (bm.ge)](https://bm.ge/en/news/ferroalloy-producers-halt-operations-amid-high-power-costs)
- [Vartsikhe hydro powers the plant (AIST)](https://aist.org/georgian-american-alloys-acquires-georgian-manganese)
- [Vartsikhe hydro cascade (gm.ge)](https://www.gm.ge/en/?p=5679): 184 MW, ~1.0 billion kWh/year
- [Vartsikhe Complex (GEM wiki)](https://www.gem.wiki/Vartsikhe_Complex): four 46 MW run-of-river plants
- [USGS Minerals Yearbook, Georgia 2017–18](https://pubs.usgs.gov/myb/vol3/2017-18/myb3-2017-18-georgia.pdf) and [2020–21](https://pubs.usgs.gov/myb/vol3/2020-21/myb3-2020-21-georgia.pdf): production volumes
- [Chiatura manganese deposit (Wikipedia)](https://en.wikipedia.org/wiki/Chiatura_manganese_deposit): ore grade
- [Export destinations (civil.ge)](https://civil.ge/?p=633133)
- [Balancing electricity, January 2026 (ESCO)](https://esco.ge/en/chvens-shesakheb/esco-news?page=6)
- [Georgian Energy Exchange 2025 prices (Georgia Today)](https://georgiatoday.ge/electricity-trading-on-georgian-energy-exchange-delivers-gel-2-2-million-in-consumer-savings/)
- [Silicomanganese production cost breakdown (KXG Alloy)](https://www.kxgalloy.com/info/the-production-costs-of-ferro-silicon-and-sili-102943079.html)
- [Zaporizhzhia Ferroalloy Plant conditions (GMK Center)](https://gmk.center/en/opinion/under-what-conditions-is-the-zaporizhzhia-ferroalloy-plant-currently-operating/)
- [Ukrainian ferroalloy plants at 10% in 2025 (GMK Center)](https://gmk.center/en/opinion/ferroalloy-plants-operated-at-minimum-capacity-in-2025-at-10/)
- [Winter shutdown of Ukrainian ferroalloy plants (Dnipropetrovsk RMA)](https://dia.dp.gov.ua/en/winter-shutdown-of-ferroalloy-plants-in-ukraine-threatens-the-future-of-the-industry/)
- [USGS Minerals Yearbook 2023, Manganese](https://pubs.usgs.gov/myb/vol1/2023/myb1-2023-manganese.pdf)
- [World silicomanganese production (Statista, USGS data)](https://www.statista.com/statistics/1536843/silicomanganese-production-worldwide-volume)
- [Aktobe Ferroalloy Plant (ERG)](https://www.erg.kz/en/enterprises/aktiubinskii-zavod-ferrosplavov)
- [Donskoy Ore Mining and Processing Plant (ERG)](https://erg.kz/en/enterprises/donskoi-gorno-obogatitelnyi-kombinat)
- [Indian Minerals Yearbook, Ferro Alloys 2021 (IBM)](https://ibm.gov.in/writereaddata/files/16821603416443bad57364cFerro_Alloys_2021.pdf) and [2018](https://ibm.gov.in/writereaddata/files/06242019131353Ferro_alloys_2018.pdf)
- [Comprehensive silicomanganese furnace model (JOM, 2021)](https://link.springer.com/article/10.1007/s11837-021-04791-y)
- [Mintek ferromanganese pilot furnace (Minerals, MDPI)](https://www.mdpi.com/2075-163X/15/9/968)
- [Data-driven EAF energy optimization, SIJ Acroni (Metals)](https://doaj.org/article/46d5f7f74bd84e6eadc1574fe7dde8ef)
- [Energy demand models for five industrial EAFs (Metals 2021)](https://doaj.org/article/a727b53e07c0409a9339081bb549261c)
- [AI-driven EAF optimization (EMSTEEL, worldsteel)](https://worldsteel.org/wp-content/uploads/4.-Narottam-BEHERA.pdf)
- [Modelling AC effects in a submerged arc furnace (IMA J. Appl. Math. 2022)](https://academic.oup.com/imamat/article/87/3/492/6644717)
- [Tenova Pyromet AutoFurn](https://tenova.com/node/1458)
- [Power supply of Zestafoni furnaces (Metallurgist, 2008)](https://link.springer.com/article/10.1007/s11015-008-9035-x)
