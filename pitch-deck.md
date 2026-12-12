# FurnaceMind — 4-Minute Hackathon Pitch Deck & Demo Kit

Aligned strictly with [FurnaceMind — Business Plan (2).md](file:///Users/lukacho/Downloads/FurnaceMind%20%E2%80%94%20Business%20Plan%20%282%29.md) and [FurnaceMind — How the Furnace Works and Where We Come In (1).md](file:///Users/lukacho/Downloads/FurnaceMind%20%E2%80%94%20How%20the%20Furnace%20Works%20and%20Where%20We%20Come%20In%20%281%29.md).

**Labels:** `\[Verified\]` published source · `\[Contact\]` Zestafoni smelter interview · `\[Industry\]` standard SAF metallurgy · `\[Assumption\]` model/commercial estimate · `\[To validate in pilot\]` plant-specific verification item.

---

## Part 1: 12-Slide Pitch Deck (4:00 Total)

### Slide 1 — Hook: Cutting Smelter Power Waste With Zero Hardware
**Timing:** 15 seconds (`0:00–0:15`)

**On-Screen Text (EN):**
- Zestafoni burns 700 mln–1 bln kWh/yr at 4.5–4.9 MWh/t \[Contact\].
- Industry SiMn benchmark is 3,800–4,500+ kWh/t—leaving a 9% spread \[Industry\].
- Giants like Kazchrome and Eramet build AI furnace tools in-house \[Verified\].
- FurnaceMind brings closed-loop furnace and energy AI to mid-size smelters.
- Software-only, read-only, advisory—zero new hardware required.

**Visual / Diagram Recommendation:**
Split hero visual: left side shows a glowing submerged arc furnace silhouette with a bold metric callout (`4.5–4.9 MWh/t` vs `3.8–4.5 MWh/t`); right side shows the FurnaceMind logo and two clean badges: `Zero Hardware` + `Advisory AI`.

**Speaker Notes (KA):**
გამარჯობა, ჩვენ ვართ FurnaceMind. ზესტაფონის ფეროშენადნობთა ქარხანა საქართველოს უდიდესი ელექტროენერგიის მომხმარებელია — წელიწადში 700 მილიონიდან 1 მილიარდ კილოვატ-საათამდე ხარჯავს. ჩვენი ქარხნის კონტაქტის დადასტურებით, ერთსა და იმავე ღუმელებზე ენერგიის ხარჯი ტონაზე 4.5-დან 4.9 მეგავატ-საათამდე მერყეობს, მაშინ როცა ინდუსტრიული ნორმა 3,800-დან 4,500 კილოვატ-საათია. გიგანტებმა — Kazchrome-მა და Eramet-მა — უკვე დაიწყეს AI ოპტიმიზაცია საკუთარი R&D გუნდებით, მაგრამ საშუალო ქარხნებს ამის რესურსი არ აქვთ. FurnaceMind არის 100%-ით სოფტვეარ, read-only კოპილოტი, რომელიც არსებულ მონაცემებზე მუშაობს, ყოველგვარი ახალი აპარატურის გარეშე.

---

### Slide 2 — Problem: Why Regional Ferroalloy Plants Are Shutting Down
**Timing:** 20 seconds (`0:15–0:35`)

**On-Screen Text (EN):**
- Global SiMn prices leave cost per ton as the survival margin \[Verified\].
- Over half of Georgia's ~20 producers halted; Zestafoni paused 4 months \[Verified\].
- Electricity reaches 15–20% (cheap), 53% (Ukraine), 40–70% (India) \[Verified\].
- 2–4h lab lag forces reactive burden fixes one full melt late \[Assumption\].
- 12 installed furnaces run uncoordinated against peak tariffs and Vartsikhe hydro \[Assumption\].

**Visual / Diagram Recommendation:**
Horizontal bar chart comparing electricity share of SiMn cost across regions (`15–20%` cheap power, `53%` Zaporizhzhia, `40–70%` India), paired with a simple 2-step timeline icon showing the `2–4h LIMS delay` causing late reactive corrections.

**Speaker Notes (KA):**
ფეროშენადნობების ფასს მსოფლიო ბაზარი ადგენს — ქარხანა ფასს ვერ ზრდის, ამიტომ გადარჩენას მხოლოდ თვითღირებულება წყვეტს. შედეგი საქართველოშიც ჩანს: დაახლოებით 20 მწარმოებლიდან ნახევარზე მეტი გაჩერდა, თავად ზესტაფონმა კი 2024 წელს წარმოება 60%-ით შეამცირა და 4 თვით სრულად გაჩერდა. პრობლემას ორი სტრუქტურული დანაკარგი ქმნის: პირველი — ლაბორატორიული ანალიზის 2–4-საათიანი დაგვიანების გამო შიხტის კორექცია რეაქტიულად, მომდევნო დნობაზე ხდება და არა ენერგიის მინიმიზაციაზე. მეორე — 12 დამონტაჟებული და 11 მოქმედი ღუმელი ცალ-ცალკე მუშაობს, საათობრივი პიკური ტარიფებისა და ვარციხის ჰესის გამომუშავების პროგნოზთან კოორდინაციის გარეშე.

---

### Slide 3 — Insight: Closing the Loop Between Metallurgy and Power
**Timing:** 15 seconds (`0:35–0:50`)

**On-Screen Text (EN):**
- Zestafoni already logs melt weights, power, and lab results digitally \[Contact\].
- Plant formulas target grade, not minimum kWh/t or slag MnO \[Assumption\].
- Generic energy software ignores submerged arc furnace chemistry and thermal limits.
- OEM retrofits (Tenova, ABB, Siemens) demand heavy CAPEX and downtime \[Verified\].
- Coupling metallurgical soft-sensing with fleet power dispatch unlocks compounding savings.

**Visual / Diagram Recommendation:**
Two overlapping circles (Venn diagram): left circle = `Furnace Metallurgy (Grade + Slag MnO + SEC)`, right circle = `Plant Energy Dispatch (Vartsikhe HPP + Peak Tariffs)`, intersection highlighted as `FurnaceMind Closed-Loop Copilot`.

**Speaker Notes (KA):**
მთავარი აღმოჩენა ის არის, რომ ქარხანას ახალი სენსორები არ სჭირდება. ჩვენმა კონტაქტმა ზესტაფონში დაადასტურა, რომ თითოეული დნობის ენერგია, წონები და ლაბორატორიული ანალიზები უკვე კომპიუტერში ინახება, უბრალოდ გადაწყვეტილებების ოპტიმიზაციისთვის არ გამოიყენება. დღეს ტექნოლოგების ფორმულები ფიქსირებული კოეფიციენტებით მუშაობს და მხოლოდ მარკის დაცვას უმიზნებს, ხოლო ზოგადი ენერგო-პლატფორმები ღუმელის ქიმიასა და თერმულ შეზღუდვებს ვერ ითვალისწინებენ. Tenova-ს, ABB-სა და Siemens-ის აპარატურული მოდერნიზაცია კი მილიონები ღირს. ჩვენი ინსაითია მეტალურგიის და ენერგო-დისპეტჩერიზაციის ერთ სოფტვეარ ციკლში გაერთიანება.

---

### Slide 4 — Solution: FurnaceMind's Two Software-Only Engines
**Timing:** 20 seconds (`0:50–1:10`)

**On-Screen Text (EN):**
- Engine 1: Physics-informed ML predicts Si, Mn, slag MnO, SEC pre-lab.
- 15–30 min setpoints: +18 kg coke, −12 kg quartzite, tap 14.
- Warns of phase imbalance or collapse 30–60 min ahead \[Assumption\].
- Engine 2: Schedules 12 furnaces within ±5–8% thermal band \[Assumption\].
- Aligns planned electrode pauses with peak tariffs and Vartsikhe hydro forecast.

**Visual / Diagram Recommendation:**
Clean 2-column architectural card: Left card (`Engine 1: Metallurgical Soft-Sensor & Burden Optimizer`) showing a concrete operator setpoint pill (`+18 kg coke · −12 kg quartzite · Tap 14`) + Georgian copilot icon; Right card (`Engine 2: Multi-Furnace Energy Orchestrator`) showing a 24h tariff curve with shifted furnace pauses.

**Speaker Notes (KA):**
FurnaceMind შედგება ორი დაკავშირებული ძრავისგან და მუშაობს მკაცრად advisory, human-in-the-loop რეჟიმში — ოპერატორი ყოველთვის თავად იღებს გადაწყვეტილებას. პირველი ძრავა — Metallurgical Soft-Sensor & Burden Optimizer — ფიზიკის ბალანსსა და LightGBM მოდელს აერთიანებს: ის ლაბორატორიული პასუხის მოსვლამდე პროგნოზირებს Si-ს, Mn-ს, წიდაში MnO დანაკარგსა და კუთრ ენერგომოხმარებას, ყოველ 15–30 წუთში აძლევს კონკრეტულ რეკომენდაციას, მაგალითად +18 კგ კოქსი, −12 კგ კვარციტი, ტრანსფორმატორის მე-14 საფეხური, და 30–60 წუთით ადრე აფრთხილებს ფაზურ დისბალანსზე. მეორე ძრავა — Multi-Furnace Energy Orchestrator — 12 ღუმელის დატვირთვას უსაფრთხო ±5–8% თერმულ დიაპაზონში ანაწილებს და გეგმიურ პაუზებს პიკურ ტარიფიან საათებს ამთხვევს.

---

### Slide 5 — Live Demo: 48-Hour MVP on Calibrated 12-Furnace Plant
**Timing:** 60 seconds (`1:10–2:10`)

**On-Screen Text (EN):**
- Disclosure: 12-furnace physics simulator calibrated to Zestafoni actuals \[Contact\].
- Control Tower: 12 furnaces, live SEC, efficiency score, 30–60 min alerts.
- Deep-Dive: gradient-boosted soft-sensor, SciPy SiMn65/basicity optimizer, Georgian offline copilot.
- 24h Dispatcher: PuLP shifts ±5–8% load and pauses off peak tariffs.
- What-If Crisis Simulator: live before/after kWh, USD, and CO₂ impact.

**Visual / Diagram Recommendation:**
Live switch to browser (`Next.js` web app running locally) — fallback backup slide shows a 2×2 grid of high-res screenshots of all 4 screens (Control Tower, Furnace Deep-Dive with Georgian Copilot, 24h Load Dispatcher, What-If Crisis Simulator).

**Speaker Notes (KA):**
გადავიდეთ ცოცხალ დემოზე. წინასწარ გულწრფელად აღვნიშნავთ: რადგან ღუმელების დნობის საჯარო მონაცემები არ არსებობს, ეს არის ფიზიკაზე დაფუძნებული 12-ღუმელიანი სიმულატორი, დაკალიბრებული ზესტაფონის რეალურ მაჩვენებლებზე — 4.5–4.9 მეგავატ-საათი ტონაზე და 8–9 ტონა ლითონი გამოშვებაზე. პირველ ეკრანზე ხედავთ Control Tower-ს: 12-ვე ღუმელის SEC-ს და F-04-ზე ფაზური დისბალანსის 30–60-წუთით წინასწარ გაფრთხილებას. F-04-ის ბარათზე დაჭერით გრადიენტული ბუსტინგის სოფტ-სენსორი ლაბორატორიამდე აჩვენებს MnO დანაკარგს, SciPy ითვლის ოპტიმალურ შიხტას SiMn65 მარკისა და წიდის ფუძიანობის დაცვით, ხოლო ქართული კოპილოტი ოპერატორს გასაგებად უხსნის მიზეზს. 24-საათიან დისპეტჩერში PuLP პიკური ტარიფებიდან გადააქვს დატვირთვა და პაუზები, ხოლო What-If სიმულატორში ვარციხის წყლის ვარდნისას მყისიერად ჩანს დაზოგილი kWh, დოლარი და CO₂.

---

### Slide 6 — Architecture, Data Flow & OT Security
**Timing:** 15 seconds (`2:10–2:25`)

**On-Screen Text (EN):**
- Inputs: PLC/SCADA 1-min telemetry, 2–4h LIMS, hourly tariffs, Vartsikhe forecast.
- Read-only OT boundary (OPC UA, Modbus, SQL/CSV); zero PLC write-back.
- Graceful fallback to per-melt digital logs on older furnaces \[Contact\].
- On-premise DMZ deployment keeps raw recipes inside the factory perimeter.
- Stack: Python/FastAPI, LightGBM (sklearn fallback), SciPy, PuLP, Next.js, SQLite; optional Gemini.

**Visual / Diagram Recommendation:**
Left-to-right system block diagram with a bold red vertical dashed line labeled `Unidirectional Read-Only OT Boundary (Zero PLC Write-Back)` between Plant OT (`PLC/SCADA + LIMS + Tariffs`) and FurnaceMind On-Prem Appliance (`FastAPI + Engine 1 + Engine 2 + SQLite → Next.js Operator UI`).

**Speaker Notes (KA):**
ინდუსტრიულ ქარხნებში უსაფრთხოება პირველი კითხვაა, ამიტომ არქიტექტურა თავიდანვე მკაცრად read-only პრინციპით ავაწყვეთ. FurnaceMind არსებული PLC/SCADA, LIMS და საათობრივი ტარიფების მონაცემებს იღებს ცალმხრივი OPC UA, Modbus ან SQL/CSV არხით — PLC-ზე უკუჩაწერის არანაირი ფუნქცია არ არსებობს, სოფტვეარი ღუმელს ავტონომიურად არასდროს მართავს. ძველ ღუმელებზე, სადაც 1-წუთიანი ტელემეტრია არ არის, სისტემა უპრობლემოდ მუშაობს უკვე დადასტურებულ დნობის კომპიუტერულ ჟურნალებზე. მთელი ბექენდი Docker-ით ქარხნის შიდა DMZ სერვერზე განთავსდება, რათა საიდუმლო რეცეპტებმა ქარხნის პერიმეტრი არ დატოვოს.

---

### Slide 7 — ROI Math: Zestafoni-Scale Value \[Assumption\]
**Timing:** 20 seconds (`2:25–2:45`)

**On-Screen Text (EN):**
- Baseline: 700 mln–1 bln kWh/yr (850 mln mid-point) \[Verified\]/\[Assumption\].
- 3–5% energy cut saves 25.5–42.5 mln kWh/yr \[Assumption\].
- At USD 0.055–0.065/kWh weighted tariff: USD 1.4–2.7M/yr \[Assumption\].
- +1–1.5% Mn recovery adds USD 1M+/yr \[To validate in pilot\].
- Value via avoided winter peak imports, freed hydro, or direct cash.

**Visual / Diagram Recommendation:**
Waterfall chart from `850 mln kWh/yr Baseline` → `Engine 1 + Engine 2 Energy Cut (3–5% = USD 1.4–2.7M/yr)` + `Engine 1 Mn Recovery (+1–1.5% = USD 1M+/yr)` = `USD 2.4–3.7M+/yr Total Potential [Assumption]`.

**Speaker Notes (KA):**
ეკონომიკური მათემატიკა გამჭვირვალეა და ყველა დაშვება მკაფიოდ გვაქვს მონიშნული. ზესტაფონის წლიური ენერგომოხმარება 700 მილიონიდან 1 მილიარდ კილოვატ-საათამდეა — 2023 წლის 11 თვეში ოფიციალურად 808 მილიონი დაფიქსირდა. 850 მილიონის საშუალო ბაზაზე 3-დან 5%-მდე დაზოგვა წელიწადში 25.5-დან 42.5 მილიონ კილოვატ-საათს უდრის, რაც 0.055–0.065 დოლარიან შეწონილ ტარიფზე წელიწადში 1.4-დან 2.7 მილიონ დოლარამდეა. ამას ემატება წიდაში დაკარგული მანგანუმის 1–1.5%-ით შემცირება — დამატებით 1 მილიონ დოლარზე მეტი, რასაც პილოტში გადავამოწმებთ. ზესტაფონისთვის ეს ზამთრის ძვირი იმპორტის შემცირება და ვარციხის ჰესის ენერგიის გასაყიდად გამოთავისუფლებაა, ხოლო ბაზარზე დენის მყიდველი ქარხნებისთვის — პირდაპირი ქეში.

---

### Slide 8 — Market & TAM: 500+ Ferroalloy Plants Globally
**Timing:** 15 seconds (`2:45–3:00`)

**On-Screen Text (EN):**
- Global TAM: 500+ ferroalloy plants (SiMn, FeMn, FeCr, FeSi) \[Assumption\].
- Recurring SaaS potential: USD 30–60M/yr ARR, excluding Year-1 gain-share \[Assumption\].
- Beachhead: Georgia's ~20 producers; Zestafoni makes ~80% of output \[Verified\].
- Expansion: Kazakhstan (2 Mt/yr target) and India (5.1 Mt/yr) \[Verified\].
- Same SAF platform across alloys; only the chemistry module swaps.

**Visual / Diagram Recommendation:**
Concentric regional expansion map highlighting `Georgia (~20 plants)` → `Kazakhstan (FeCr/SiMn)` & `India (5.1 Mt/yr, 40–70% power cost)` → `Global 500+ Plants (SiMn, FeMn, FeCr, FeSi)`, with `USD 30–60M/yr SaaS ARR` callout.

**Speaker Notes (KA):**
ჩვენი სასტარტო ბაზარი საქართველოა — დაახლოებით 20 ფეროშენადნობების მწარმოებელი, სადაც ზესტაფონი წარმოების 80%-ს იკავებს, ხოლო მცირე ქარხნები დენს მთლიანად ბაზარზე ყიდულობენ. მაგრამ იგივე მადან-თერმული ღუმელების პლატფორმა მხოლოდ ქიმიის მოდულის შეცვლით მუშაობს SiMn, FeMn, FeCr და FeSi ქარხნებზე. მეორე ეტაპზე ვფართოვდებით ყაზახეთში, სადაც რუსულენოვანი კოპილოტი და პოსტსაბჭოთა პრაქტიკა გვეხმარება, და ინდოეთში, სადაც 5.1 მილიონი ტონა სიმძლავრე და 40–70%-იანი ელექტროენერგიის წილია. გლობალურად 500-ზე მეტი ქარხანა მხოლოდ საბაზისო SaaS-ით წელიწადში 30–60 მილიონი დოლარის განმეორებად ბაზარს ქმნის.

---

### Slide 9 — Business Model: Risk-Reversed Hybrid Pricing \[Assumption\]
**Timing:** 15 seconds (`3:00–3:15`)

**On-Screen Text (EN):**
- Step 1: 6-week read-only pilot on 1–2 furnaces (no upfront CAPEX).
- Step 2: USD 5–10k/month SaaS (USD 60–120k/yr) across full plant.
- Step 3: 10–15% gain-share on verified Year-1 savings (M&V baseline).
- Year 2+: Pure SaaS (<5% of annual savings, zero attribution disputes).
- Conservative case: plant keeps 76–86% Year-1 savings; payback under 2.5 months.

**Visual / Diagram Recommendation:**
3-stage horizontal commercial funnel (`6-Week Pilot: 1–2 Furnaces` → `Year 1: USD 5–10k/mo + 10–15% Gain-Share` → `Year 2+: Pure SaaS USD 5–10k/mo`) with a visual split bar showing `Plant Keeps 76–86% in Yr 1 / >91% in Yr 2+`.

**Speaker Notes (KA):**
კომერციული მოდელი აგებულია ქარხნის რისკის მოსახსნელად და მარტივი ბიუჯეტირებისთვის. ვიწყებთ 6-კვირიანი read-only პილოტით 1–2 ღუმელზე, წინასწარ შეთანხმებული მონაცემთა გაზიარების ხელშეკრულებითა და შიდა სპონსორით. წარმატებული პილოტის შემდეგ ქარხანა გადადის ჰიბრიდულ მოდელზე: 5–10 ათასი დოლარი თვეში SaaS ლიცენზია პლუს პირველი წლის დადასტურებული დაზოგვის 10–15% gain-share, რაც ინტერესებს სრულად ათანხმებს. მეორე წლიდან რჩება მხოლოდ ფიქსირებული SaaS, რათა აღარ იყოს წლიდან წლამდე დაზოგვის ატრიბუციაზე დავა. კონსერვატიული 1.4 მილიონიანი დაზოგვის პირობებშიც ქარხანას პირველ წელს 76–86% რჩება და ინვესტიციას 2.5 თვეზე ნაკლებში იღებს.

---

### Slide 10 — Competition & Defensible Moat
**Timing:** 15 seconds (`3:15–3:30`)

**On-Screen Text (EN):**
- In-house R&D (Kazchrome) and integrators (Probayes) exclude mid-size plants \[Verified\].
- Hardware OEMs (Tenova AutoFurn, ABB, Siemens): high CAPEX, furnace downtime \[Verified\].
- ExtractMet (India): single-alloy FeCr focus, no multi-furnace tariff dispatch \[Verified\].
- Moat 1: Coupled metallurgical soft-sensor + 12-furnace peak-tariff orchestrator.
- Moat 2: Embedded SAF physics, Georgian/Russian LLM copilot, cross-plant benchmarks.

**Visual / Diagram Recommendation:**
2×2 positioning matrix: X-axis = `Deployment Speed & Cost (Heavy CAPEX/Months → Software-Only/6 Weeks)`, Y-axis = `Scope (Single-Layer → Closed-Loop Metallurgy + Power Dispatch)`. FurnaceMind sits alone in top-right; Tenova/ABB bottom-left; Probayes/Kazchrome top-left; Excel bottom-right.

**Speaker Notes (KA):**
დღეს ბაზარზე ოთხი ალტერნატივაა და არც ერთი არ ფარავს საშუალო ქარხნებს. Kazchrome-ის მსგავსად შიდა AI გუნდის აწყობა ან Probayes-ისა და Rubius-ის შეკვეთა ძალიან ძვირი და ხანგრძლივია. Tenova AutoFurn, ABB და Siemens აპარატურულ მოდერნიზაციასა და ღუმელის გაჩერებას ითხოვენ. ინდური ExtractMet კი ფეროქრომზე ფოკუსირდება და არ აქვს 12-ღუმელიანი ტარიფული დისპეტჩერი. ჩვენი მთავარი ბარიერი სამი რამეა: მეტალურგიისა და ენერგო-ორკესტრაციის დახურული წყვილი, ჩაშენებული SAF ფიზიკა ქართული და რუსული ოპერატორის კოპილოტით, და მრავალქარხნიანი ბენჩმარკინგის მონაცემები.

---

### Slide 11 — Validation & 6-Week Pilot Plan
**Timing:** 15 seconds (`3:30–3:45`)

**On-Screen Text (EN):**
- Confirmed: 11 active furnaces, 4.5–4.9 MWh/t, digital per-melt logs \[Contact\].
- Kazchrome Aksu #64 and Eramet Dunkerque confirm industry AI demand \[Verified\].
- Pilot Weeks 1–2: Read-only audit of SCADA/LIMS data and spread causes.
- Pilot Weeks 3–6: Shadow mode validation → controlled advisory trial (1–2 furnaces).
- Gate KPIs: SEC MAE ≤2%, ≥98% in-spec, ≥2–3% saving \[Assumption\].

**Visual / Diagram Recommendation:**
Horizontal 6-week Gantt bar split into 3 blocks (`Wks 1–2: Ingest & Energy Audit` → `Wks 3–4: Live Shadow Mode` → `Wks 5–6: Advisory Trial on 1–2 Furnaces`) with a green `Conversion Gate KPIs` checklist underneath.

**Speaker Notes (KA):**
რა დავადასტურეთ დღემდე? ზესტაფონის მდნობელთან ინტერვიუთი დადასტურდა 11 მოქმედი ღუმელი, 4.5–4.9 მეგავატ-საათიანი გაფანტვა და ციფრული დნობის ჟურნალები; საერთაშორისო ბაზარზე კი Kazchrome-ის და Eramet-ის პროექტები ადასტურებს რეალურ მოთხოვნას. შემდეგი ნაბიჯი მკაფიოდ გაზომვადი 6-კვირიანი პილოტია 1–2 ღუმელზე: პირველ ორ კვირაში ვაკეთებთ read-only აუდიტს და ვაზუსტებთ PLC/LIMS სქემას, მე-3–4 კვირას ვუშვებთ shadow რეჟიმს ღუმელში ჩარევის გარეშე, მე-5–6 კვირას კი — ოპერატორის რეკომენდაციებს. კომერციულ კონტრაქტზე გადასვლის კრიტერიუმებია: SEC შეცდომა ≤2%, ≥98% მარკაში სიზუსტე და ≥2–3% დადასტურებული ეფექტი.

---

### Slide 12 — Team & The Ask
**Timing:** 15 seconds (`3:45–4:00`)

**On-Screen Text (EN):**
- Team: ML/optimization engineers, full-stack builders, Zestafoni shop-floor access \[Insert names\].
- Pre-pilot priority: onboard named Metallurgy Advisor (GTU or former chief technologist).
- Ask: ₾10,000 hackathon grant to execute the 6-week pilot \[Assumption\].
- Allocation: 40% read-only connectors/on-prem, 40% pilot delivery, 20% advisor/travel.
- 6-month goal: verified case study and first USD 5–10k/mo SaaS contract.

**Visual / Diagram Recommendation:**
Team profile cards (with photo/role slots + dedicated `Metallurgy Advisor [In Progress]` slot) on the left; clean donut chart of `₾10,000` grant split (`40% / 40% / 20%`) and `6-Month Milestone` banner on the right.

**Speaker Notes (KA):**
ჩვენი გუნდი აერთიანებს ML და ოპტიმიზაციის ინჟინერიას, სრულფასოვან სოფტვეარ დეველოპმენტს, GITA-სა და სტარტაპ აკადემიის გამოცდილებას და პირდაპირ წვდომას ზესტაფონის ქარხნის პერსონალთან. პილოტის დაწყებამდე ჩვენი პრიორიტეტია ოფიციალური მეტალურგიის მრჩევლის — სტუ-ს პროფესორის ან ყოფილი მთავარი ტექნოლოგის — დამატება. დღეს ვითხოვთ 10,000 ლარის გრანტს, რომლის 40% მოხმარდება read-only კონექტორებსა და on-premise შეფუთვას, 40% — 6-კვირიანი პილოტის ჩატარებას, 20% კი — მეტალურგიის ადვაიზერსა და ქარხანაში ვიზიტებს. 6 თვის მიზანია დადასტურებული ქეის-სტადი და პირველი 5–10 ათასდოლარიანი ყოველთვიური SaaS კონტრაქტი. მადლობა!

---

## Part 2: Judge Q&A Bank (12 High-Probability Questions)

| # | Question | Short Fact-Based Answer |
| --- | --- | --- |
| **1** | **Why isn't this just Excel? (რატომ არაა ეს უბრალოდ Excel?)** | Plant Excel charge sheets use fixed textbook recovery coefficients, optimize only for alloy grade (`SiMn65`), react **2–4 hours late** after LIMS assays arrive, and treat each furnace in isolation. FurnaceMind learns nonlinear, furnace-specific residuals (real Mn recovery, real SEC, electrode/heel dynamics) every **15–30 minutes** before lab arrival, warns of phase imbalance **30–60 min ahead**, and solves a 12-furnace MILP tariff schedule (`PuLP`) across 24 hours—impossible in static spreadsheets. |
| **2** | **How do you verify savings without disputes? (როგორ ამოწმებთ დაზოგვას?)** | Before pilot kickoff, we lock a Measurement & Verification (M&V) baseline normalized for incoming ore Mn grade, target alloy spec (`SiMn65`), and seasonal hydro/tariff mix. During Weeks 5–6 we compare 1–2 pilot furnaces against both their own historical normalized baseline and control furnaces running the same ore batches. Gain-share (`10–15%`) applies **only in Year 1**; Year 2+ converts to flat SaaS (`USD 5–10k/mo`), eliminating perpetual attribution disputes. |
| **3** | **What if 1-min PLC/SCADA data isn't available on older furnaces? (რა ხდება თუ მონაცემები არ არის ხელმისაწვდომი?)** | Our Zestafoni contact already confirmed that per-melt electricity consumption, metal weights, and chemical analyses exist digitally in a plant computer (`[Contact]`). While 1-min PLC telemetry unlocks 30–60 min phase-imbalance warnings (`[To validate in pilot]`, especially on upgraded No. 26 & No. 28 `[Verified]`), FurnaceMind degrades gracefully to per-melt/per-shift digital logs + hourly furnace meters—still delivering SEC/MnO audit, burden optimization, and peak-tariff pause scheduling with zero new hardware. |
| **4** | **Who are your competitors and why won't they crush you? (კონკურენტები?)** | In-house R&D teams (Kazchrome) and custom integrators (Probayes, Rubius) require enterprise budgets and 12–18 month projects (`[Verified]`). Hardware OEMs (Tenova AutoFurn, ABB, Siemens) sell CAPEX-heavy retrofits requiring sensors and downtime (`[Verified]`). ExtractMet (IIT Madras) focuses on Indian FeCr without multi-furnace hydro/tariff dispatch or Georgian/Russian operator copilots (`[Verified]`). FurnaceMind serves the 500+ mid-size plants they ignore with a 6-week software-only dual-engine rollout. |
| **5** | **What about OT cybersecurity and recipe confidentiality? (უსაფრთხოება?)** | Strictly **unidirectional read-only** ingestion (OPC UA/Modbus read-only client, SQL historian replica, or scheduled SFTP/CSV drop)—**zero PLC write-back** exists, so software can never move an electrode or tap autonomously. The entire Python/FastAPI + LightGBM/SciPy/PuLP + SQLite/DuckDB stack deploys **on-premise inside the plant's DMZ** so raw recipes never leave the factory. The optional Gemini copilot receives only anonymized metric deltas under zero-retention settings, with an offline deterministic fallback for air-gapped sites. |
| **6** | **Why will Zestafoni pay if it owns Vartsikhe HPP and is under state special management? (რატომ გადაიხდის ქარხანა?)** | Two reasons: (1) Vartsikhe is run-of-river (`[Verified]`)—output drops in winter, forcing expensive grid imports, while saved summer MWh can be sold onto the market; plus **+1–1.5% Mn recovery (USD 1M+/yr)** saves ore regardless of electricity price (`[Assumption]`). (2) The hybrid model keeps fixed OPEX low (`USD 5–10k/mo`) after a zero-CAPEX 6-week pilot, fitting state-managed budgeting. Simultaneously, we target Georgia's private grid-buying producers where power savings are 100% direct cash. |
| **7** | **Isn't the 4.5–4.9 MWh/t spread just furnace size or age?** | Possibly in part—and that is the **exact first question** Pilot Weeks 1–2 answer by decomposing furnace-fixed vs controllable variance on real historical logs. Even if structural differences explain half the spread, Engine 1 still optimizes within-furnace drift and slag MnO recovery, maintenance teams get data-backed relining priorities, and Engine 2's 24h peak-tariff load/pause shifting delivers independent savings. |
| **8** | **Why use simulated data—aren't you simulating your own success?** | No public melt-by-melt silicomanganese dataset exists anywhere. To prevent circularity, we calibrate our 12-furnace physics simulator to Zestafoni's real parameters (`4.5–4.9 MWh/t`, `8–9 t metal`, `6–7 t slag`, `~2.5h taps` `[Contact]`), **freeze the SQLite dataset before training**, enforce strict time-splits with 2–4h LIMS delay, and never expose hidden simulator recovery parameters to the gradient-boosted model. Real plant accuracy is proved strictly in the 6-week pilot. |
| **9** | **Ore is 55–65% of cost, not electricity—why lead with energy?** | Agreed (`[Verified]`): ore is the biggest cost line, which is why Engine 1 explicitly predicts and minimizes **slag MnO loss** (`+1–1.5% Mn recovery = USD 1M+/yr` `[Assumption / To validate in pilot]`). We lead with electricity as the wedge because Zestafoni already meters SEC per furnace with a visible `4.5–4.9 MWh/t` spread (`[Contact]`), and across India (`40–70%`) and Ukraine (`53%`) power is the acute survival trigger (`[Verified]`). |
| **10** | **Won't ±5–8% power shifting freeze the furnace or push SiMn off-spec?** | Submerged arc furnaces have significant thermal inertia (including the ~20 cm liquid metal heel `[Contact]`), and ±5–8% modulation plus shifting planned electrode-burning pauses is bounded strictly by **plant technologists' hard limits** (`[To validate in pilot]`). Engine 1 monitors hearth thermal state continuously, `PuLP` preserves daily tonnage and ramp-rate limits, and human shift foremen approve every dispatch schedule. |
| **11** | **Why would veteran shop-floor operators trust an AI recommendation?** | Because FurnaceMind never acts as a black box or overrides them. Every 15–30 min card shows concrete physical deltas (`+16 kg coke, −50 kg quartzite, tap 16→14`), **Top Detected Drivers**, and a plain **Georgian explanation** from the offline copilot. Operators click Accept or Reject with one tap; their feedback is logged for retraining. |
| **12** | **You don't have a senior metallurgist on the founding team—how do we trust the chemistry?** | Fair critique, and we flag it openly. Our physics baseline uses established textbook SiMn mass/energy balances and slag basicity `(CaO+MgO)/SiO2` constraints (`[Industry]`), calibrated to real Zestafoni smelter input (`[Contact]`). Before signing the 6-week pilot, 20% of our `₾10,000` grant is explicitly allocated to onboarding a named **Metallurgy Advisor** (GTU professor or former ferroalloy chief technologist) to audit all constraints. |

---

## Part 3: 3-Minute Live Demo Script (`3:00` / `180 s`)

Use this extended step-by-step script for the booth demo, mentor sessions, or Q&A deep-dive (during the 4-minute stage pitch, run the compressed 60-second highlight on Slide 5). All figures come from the frozen physics-based synthetic **SQLite** dataset calibrated to Zestafoni actuals (`[Simulated / Calibrated to Zestafoni]`). The MVP is a **single-page Next.js dashboard** — walk it top to bottom; there are no separate `/furnace`, `/dispatch` or `/simulator` routes.

| Time | Section | Step-by-Step Action & Spoken Script (KA/EN cues) | What Is Actually on Screen |
| --- | --- | --- | --- |
| **0:00–0:35** *(35 s)* | **Control Tower** (single-page app `/`, top section) | Open the dashboard. State the disclosure: *"12-furnace physics simulator calibrated to Zestafoni's real 4.5–4.9 MWh/t spread."* Point to the 12 tiles (11 active + F-12 standby), the fleet SEC, and the **F-04** alert. Explain that Engine 1 flags rising 3-phase asymmetry and cosφ drift **30–60 minutes before** an impending burden collapse. | • 12 tiles: **11 active / 1 standby**<br>• Live fleet ≈ **210–215 MW**, ≈ **4,650–4,700 kWh/t**<br>• **F-04: `⚠ Phase Imbalance Risk`, ≈ 11.7%**<br>• ROI strip: **34.0 mln kWh/yr** modeled, **USD 1.4–2.7M/yr** range `[Assumption]` |
| **0:35–1:25** *(50 s)* | **Furnace Deep-Dive & Georgian Copilot** (same page, click the F-04 tile) | Click **F-04**. Show the 3-phase current chart, then the SEC chart: LIMS dots stop **2–4 hours ago**, while the gradient-boosted soft-sensor keeps predicting. Show the SLSQP burden card (`SiMn65` + slag basicity), the **Top Detected Drivers** list, and read the Georgian copilot aloud. Click **Accept Recommendation** to show human-in-the-loop logging with zero PLC write-back. | • Soft-sensor now: **SEC ≈ 5,100 kWh/t**<br>• Recommendation: **coke +15.8 kg · quartzite −50 kg · dolomite +13.3 kg · ore +29.3 kg · tap 16→14**<br>• Expected: **−253.7 kWh/t**, **USD 85/h**, **Mn recovery +0.9 pp**<br>• **SiMn65: In Spec**, basicity **0.69**<br>• Accept/Reject logged locally (no PLC write) |
| **1:25–2:10** *(45 s)* | **24h Multi-Furnace Dispatch** (same page, scroll down) | Scroll to Engine 2. The MILP runs automatically — there is no "Run" button. Show the Vartsikhe HPP area, the tariff bars peaking at **17:00–21:00**, and baseline vs optimized MW. Explain that planned pauses move into the peak window inside the ±7% thermal band while total tonnage is preserved. | • Thermal band: **±7%**<br>• Planned pauses in peak: **4 furnace-hours**<br>• Peak grid import: **−136.7 MWh/day**<br>• Daily cost: **≈ USD 194.3k → 188.0k (−3.24%, ≈ USD 6.3k/day)**<br>• Annualized dispatch lever: **≈ USD 1.0M/yr** (one lever of the 3–5% programme, not additive) |
| **2:10–2:50** *(40 s)* | **What-If Crisis Simulator** (same page, bottom section) | Use the presets **`Winter Hydro −35 MW`**, **`Wet Ore +4.5%`**, **`F-04 Imbalance 16%`**, or drag the sliders, then click **Run**. Show the before/after tiles and the Georgian summary. If asked, explain that the same crisis is applied to both sides, so the delta is the optimization value, and the programme saving is capped at 3–5%. | • Annualized energy: **25.5–42.5 mln kWh/yr**<br>• Annualized USD: **USD 1.4–2.7M/yr** `[Assumption]`<br>• CO₂: **0.18 kg/kWh** grid factor `[Assumption]`<br>• Mn recovery upside: **USD 1M+/yr** `[To validate in pilot]` |
| **2:50–3:00** *(10 s)* | **Close & pilot bridge** | Conclude: *"Everything you saw runs on Python/FastAPI, gradient boosting, SciPy, PuLP, and Next.js on a local SQLite store — fully offline. In the 6-week pilot we swap the simulator for read-only SCADA/LIMS exports: zero hardware, zero PLC control, validated on real melts."* | • Next step: **6-week read-only pilot (1–2 furnaces) → USD 5–10k/mo SaaS + 10–15% Yr-1 gain-share** |

---

## Part 4: Visual Asset Checklist (Prepare Before Demo Day)

- [ ] **Slide 1 Hero Visual:** Clean SAF schematic/silhouette with `4.5–4.9 MWh/t [Contact]` vs `3,800–4,500+ kWh/t [Industry]` comparison callout and `Zero Hardware / Advisory AI` badges.
- [ ] **Slide 2 Regional Cost Chart:** Horizontal bar chart of electricity share of SiMn cost (`15–20%` cheap power, `53%` Ukraine, `40–70%` India `[Verified]`) + `2–4h LIMS Delay` timeline graphic.
- [ ] **Slide 3 Venn Diagram:** `Metallurgical Soft-Sensing` ∩ `Multi-Furnace Energy Dispatch` = `FurnaceMind Closed-Loop Copilot`.
- [ ] **Slide 4 Two-Engine Graphic:** Side-by-side cards showing Engine 1 setpoint card (`+18 kg coke, −12 kg quartzite, tap 14`) and Engine 2 24h tariff/pause shift graphic.
- [ ] **Slide 5 Backup Demo Screenshots (4× high-res PNGs):**
  - [ ] 12-Furnace Control Tower with Furnace #4 `45 min` phase-imbalance alert visible.
  - [ ] Furnace Deep-Dive showing pre-lab soft-sensor curve, delayed LIMS dots, Top Detected Drivers, SciPy setpoint card, and Georgian offline copilot box.
  - [ ] 24h Load Dispatcher before/after `PuLP` optimization overlay on Vartsikhe HPP + tariff curve.
  - [ ] What-If Crisis Simulator showing before/after `kWh`, `USD`, and `CO₂` comparison cards.
- [ ] **Offline Backup Video (2–3 min MP4):** Full screen recording of the live demo (with fixed random seed and cached Georgian copilot responses) in case venue Wi-Fi or laptop projector glitches.
- [ ] **Slide 6 IT/OT Security Architecture Diagram:** Left-to-right data flow with explicit `Unidirectional Read-Only OT Boundary (Zero PLC Write-Back)` wall and `On-Premise DMZ Appliance` box.
- [ ] **Slide 7 ROI Waterfall Chart:** `850 mln kWh/yr` mid-point → `USD 1.4–2.7M/yr` energy (`3–5%` at `USD 0.055–0.065/kWh`) + `USD 1M+/yr` Mn recovery (`+1–1.5%`) = `USD 2.4–3.7M+/yr [Assumption]`.
- [ ] **Slide 8 Regional Expansion Map:** Georgia (`~20 plants`) → Kazakhstan (`2 Mt/yr target`) → India (`5.1 Mt/yr`) → Global `500+ Plants` (`SiMn, FeMn, FeCr, FeSi`).
- [ ] **Slide 9 Commercial Funnel & Split Bar:** `6-Week Pilot` → `USD 5–10k/mo SaaS + 10–15% Yr-1 Gain-Share` → `Year 2+ Pure SaaS` with `76–86% kept by plant in Yr 1`.
- [ ] **Slide 10 2×2 Competitive Matrix:** FurnaceMind vs In-house R&D (Kazchrome), Integrators (Probayes/Rubius), OEMs (Tenova/ABB/Siemens), ExtractMet, and Excel.
- [ ] **Slide 11 6-Week Pilot Timeline & Gate KPI Card:** Weeks 1–2 Audit → Weeks 3–4 Shadow Mode → Weeks 5–6 Advisory Trial + measurable conversion KPIs.
- [ ] **Slide 12 Team Photos & ₾10,000 Grant Donut Chart:** Real founder photos/names filled in, `Metallurgy Advisor` slot updated, and `40% / 40% / 20%` grant split chart.

---

## Part 5: Slide Count and Timing Check

| Slide # | Section | Timing (Seconds) | Cumulative Time |
| --- | --- | --- | --- |
| 1 | Hook | 15 s | 0:15 |
| 2 | Problem | 20 s | 0:35 |
| 3 | Insight | 15 s | 0:50 |
| 4 | Solution (2 Engines) | 20 s | 1:10 |
| 5 | Live Demo | 60 s | 2:10 |
| 6 | Architecture / Data Flow | 15 s | 2:25 |
| 7 | ROI Math | 20 s | 2:45 |
| 8 | Market / TAM | 15 s | 3:00 |
| 9 | Business Model | 15 s | 3:15 |
| 10 | Competition / Moat | 15 s | 3:30 |
| 11 | Validation & 6-Week Pilot | 15 s | 3:45 |
| 12 | Team & Ask | 15 s | 4:00 |
| **Total** | **12 Slides** | **240 s** | **4:00** |
