# FurnaceMind — 3-Minute Live Demo Guide (`EN / KA`)

**Language / ენა:** [English](#english) · [ქართული](#ქართული)

---

## English

### One-Command Startup

```bash
cd mvp
./start_demo.sh
```

Wait ~3 seconds for both services to come up:
- **Dashboard:** `http://127.0.0.1:3000`
- **API Swagger Docs:** `http://127.0.0.1:8000/docs`

> Works **100% offline** — no `GEMINI_API_KEY`, no internet, and no plant network connection required during the demo.

### 3-Minute Live Demo Walkthrough (`3:00`)

#### Step 1 — 5-Furnace Selector & Instant `EN | ქარ` Switch (`0:00–0:35`)
1. Open `http://127.0.0.1:3000`. Clearly state this is a **physics-based synthetic simulator calibrated to Zestafoni actuals** (`4.5–4.9 MWh/t [Contact]`, `12 installed [Verified] / 11 operating [Contact]`).
2. Point to the **5 numbered furnace logos (`01`–`05`)** displaying all 4 operational states cleanly at a glance:
   - `01` & `02` — **Optimal** (emerald)
   - `03` — **Watch** (amber — Elevated SEC / Drift)
   - `04` — **Alert** (pulsing crimson — Phase Imbalance Risk)
   - `05` — **Reserve** (dashed slate — scheduled standby / relining)
3. Click **`EN | ქარ`** in the top-right header to demonstrate full English/Georgian switching with **zero layout shift**.

#### Step 2 — Multi-Furnace Inspection & "What To Do" Checklists (`0:35–1:30`)
1. Click **`04` (Alert)** and **`03` (Watch)** together to show that **several furnaces can be opened simultaneously** for comparison.
2. On **`04`**, point to the **3-Phase Current chart** diverging and the **SEC chart** where blue LIMS lab dots stop 2+ hours ago while the amber **Soft-Sensor** predicts continuously.
3. Highlight the **Burden Optimizer** (`coke`, `quartzite`, `dolomite`, `tap`, `SiMn65 OK`), read the crimson **"What To Do"** checklist and Operator Copilot aloud, and click **Accept** (logged locally, zero PLC write-back).
4. Briefly open **`05` (Reserve)** to show standby safety guidance (`0.0 MW` — no burden/tap adjustments until restart).

#### Step 3 — 24h Energy Dispatch (`1:30–2:15`)
1. Switch to the **Dispatch** tab.
2. Point out the blue **Vartsikhe HPP** area, amber **hourly tariff** bars peaking at `17:00–21:00`, dashed **Baseline (MW)** line, and green **Optimized (MW)** line.
3. Highlight daily cost saved (`$/day`), **Peak Import Reduction (`MWh`)**, and **Peak Pause Hours** shifted inside the safe `±7%` thermal band.

#### Step 4 — Interactive What-If Crisis Simulator (`2:15–2:50`)
1. Switch to the **Simulator** tab and click **`Hydro −35 MW`** (or drag sliders live).
2. Show Before vs After `MWh`, `USD`, `CO₂` (`0.18 kg/kWh [Assumption]`), bar chart, and bilingual scenario brief.
3. Note: **the same crisis is applied to both sides**, so the delta is the optimization value, capped inside `3–5%` (`USD 1.4–2.7M/yr`).

#### Step 5 — Pilot Close (`2:50–3:00`)
- Close cleanly: *"Zero hardware, read-only OT boundary, runs on-prem in the plant DMZ. Next step is a 6-week pilot on 1–2 furnaces → USD 5–10k/mo SaaS + 10–15% Year-1 gain-share."*

### Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Address already in use` on port `8000` or `3000` | Previous server running | Run `lsof -ti:8000,3000 \| xargs kill -9` then re-run `./start_demo.sh` |
| Red `Connection error` banner | Backend stopped or slow boot | Check `curl http://127.0.0.1:8000/api/health`; restart `./start_demo.sh` |
| Need to regenerate data or retrain ML | After physics edits | Run `make data && make train && make test` |

---

## ქართული

### ერთბრძანებიანი გაშვება

```bash
cd mvp
./start_demo.sh
```

დაელოდეთ ~3 წამს:
- **სამართავი პანელი:** `http://127.0.0.1:3000`
- **API დოკუმენტაცია:** `http://127.0.0.1:8000/docs`

> მუშაობს **100% ოფლაინ** — დემოს დროს არ სჭირდება ინტერნეტი, API გასაღები ან ქარხნის ქსელი.

### 3-წუთიანი ცოცხალი დემოს სცენარი (`3:00`)

#### ნაბიჯი 1 — 5 ღუმელის პანელი და `EN | ქარ` გადართვა (`0:00–0:35`)
1. გახსენით `http://127.0.0.1:3000` და აღნიშნეთ, რომ სიმულატორი კალიბრირებულია ზესტაფონის რეალურ მაჩვენებლებზე (`4.5–4.9 მგვტ·სთ/ტ [Contact]`).
2. აჩვენეთ **5 დანომრილი ღუმელის ლოგო (`01`–`05`)** ოთხივე მდგომარეობით:
   - `01` და `02` — **ოპტიმალური** (მწვანე)
   - `03` — **დაკვირვება** (ქარვისფერი — მომატებული SEC / გადახრა)
   - `04` — **განგაში** (მოციმციმე წითელი — ფაზური დისბალანსის რისკი)
   - `05` — **რეზერვი** (ნაცრისფერი — გეგმური რეზერვი / ფუტეროვკა)
3. გადართეთ **`EN | ქარ`** ზედა მარჯვენა კუთხეში — ინტერფეისი სრულად ითარგმნება განლაგების შეცვლის გარეშე.

#### ნაბიჯი 2 — რამდენიმე ღუმელის ერთდროულად გახსნა და „რა უნდა გაკეთდეს“ (`0:35–1:30`)
1. დააწკაპუნეთ **`04` (განგაში)** და **`03` (დაკვირვება)** ერთდროულად შესადარებლად.
2. აჩვენეთ **3-ფაზა დენების** გრაფიკი და **SEC გრაფიკი**, სადაც ლურჯი LIMS წერტილები 2+ საათით ჩამორჩება, ხოლო **სოფტ-სენსორი** უწყვეტად აკეთებს პროგნოზს.
3. აჩვენეთ შიხტის ოპტიმიზატორი (`SiMn65 OK`), წაიკითხეთ **„რა უნდა გაკეთდეს“** ნაბიჯები და კოპილოტის ახსნა, შემდეგ დააჭირეთ **მიღებას** (ინახება ლოკალურად, PLC-ზე ჩაწერის გარეშე).
4. მოკლედ გახსენით **`05` (რეზერვი)** სარეზერვო ინსტრუქციების საჩვენებლად.

#### ნაბიჯი 3 — 24სთ ენერგიის განრიგი (`1:30–2:15`)
1. გადადით **განრიგის** ჩანართზე.
2. აჩვენეთ ვარციხის ჰესის ზონა, `17:00–21:00` პიკური ტარიფები, საბაზისო vs ოპტიმალური MW და პიკში გადატანილი გეგმური პაუზები `±7%` უსაფრთხო ზღვარში.

#### ნაბიჯი 4 — ინტერაქტიული What-If სიმულატორი (`2:15–2:50`)
1. გადადით **სიმულატორის** ჩანართზე და დააჭირეთ **`ჰესი −35 მგვტ`**.
2. აჩვენეთ დაზოგილი `მგვტ·სთ`, `USD` და `CO₂` (`0.18 კგ/კვტ·სთ [Assumption]`) და სცენარის შეჯამება.

#### ნაბიჯი 5 — დასკვნა (`2:50–3:00`)
- *„ახალი აპარატურის გარეშე, მხოლოდ წაკითხვის OT საზღვარი, ქარხნის შიდა DMZ სერვერზე. შემდეგი ნაბიჯია 6-კვირიანი პილოტი 1–2 ღუმელზე → USD 5–10k/თვე SaaS + 10–15% 1-ლი წლის წილი.“*
