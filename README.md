<p>
  <img src="mvp/frontend/public/furnacemind-logo.svg" alt="FurnaceMind — SiMn Closed-Loop AI" height="56" />
</p>

# FurnaceMind

**Live Demo / ცოცხალი დემო:** https://furnacemind.vercel.app · **API Docs:** https://furnacemind-api.vercel.app/docs  
**Language / ენა:** [English](#english) · [ქართული](#ქართული)

---

## English

Software-only, read-only **Closed-Loop Furnace & Energy Copilot** for ferroalloy smelters, built around Zestafoni Ferroalloys (Georgian Manganese).

FurnaceMind ingests existing PLC/SCADA telemetry, delayed LIMS assays, and hourly power tariffs plus Vartsikhe HPP forecasts, then runs two advisory engines:

1. **Metallurgical Soft-Sensor & Burden Optimizer** — predicts SEC, alloy chemistry, and slag MnO loss before the lab returns; recommends concrete burden and transformer-tap setpoints with bilingual (**English / Georgian**) operator advisories and step-by-step corrective actions.
2. **Multi-Furnace Energy Orchestrator** — schedules furnace load inside a safe thermal band to cut peak-tariff imports and aligns planned pauses with expensive hours.

**No new hardware. No PLC write-back. Human-in-the-loop. 100% offline-capable.**

### Dashboard Highlights

- **Bilingual `EN | ქარ` Control-Room UI:** Instant language switching with locked layout geometry (zero layout shift between English and Georgian) and persisted preference.
- **5-Furnace Selector Covering All 4 States:** Clean enumerated furnace logos (`01`–`05`) representing **Optimal**, **Watch**, **Alert**, and **Reserve** — click one or several furnaces at once to open and compare full telemetry, 3-phase currents, Soft-Sensor SEC vs delayed LIMS charts, and optimization panels.
- **Status-Tailored "What To Do" Checklists:** Each opened furnace shows concrete operator instructions matched to what is out of place (phase imbalance, SEC drift, shallow electrode immersion, wet ore, or scheduled reserve readiness).
- **Focused Tabbed Views:** Separate **Furnaces**, **24h Dispatch**, and **What-If Simulator** tabs keep the workspace uncluttered.

### Repository Layout

| Path | What it is |
| --- | --- |
| [`mvp/`](mvp/) | Runnable MVP: FastAPI backend + Next.js bilingual dashboard |
| [`pitch-deck.md`](pitch-deck.md) | 10-slide, 3-minute bilingual pitch + judge Q&A + live demo script |
| [`docs/business-plan.md`](docs/business-plan.md) | Business plan, ROI math, GTM, pilot KPIs |
| [`docs/how-the-furnace-works.md`](docs/how-the-furnace-works.md) | Process metallurgy, physics, IT/OT architecture, build guide |

### Quick Start

```bash
cd mvp
./start_demo.sh
```

- Dashboard: <http://127.0.0.1:3001>
- API docs: <http://127.0.0.1:8001/docs>

The first run bootstraps the Python venv, installs dependencies, generates the synthetic dataset, trains both soft-sensors, and builds the frontend. Everything runs offline — no API key or plant network required.

### What Is Verified vs Synthetic

The demo uses a physics-based synthetic dataset calibrated to public and contact figures for Zestafoni (`4.5–4.9 MWh/t` actual, `12 installed / 11 operating`, `700 mln–1 bln kWh/yr`). Every plant-specific or economic parameter is labelled `[Verified]`, `[Contact]`, `[Industry]`, `[Assumption]`, or `[To validate in pilot]` in the docs.

The demo does **not** use confidential plant data and makes no production-control claim.

### Headline Economics `[Assumption]`

- `3–5%` energy reduction on `850 mln kWh/yr` = `25.5–42.5 mln kWh/yr`
- At `USD 0.055–0.065/kWh` = **USD 1.4–2.7M/yr**
- Plus `+1–1.5%` Mn recovery = **USD 1M+/yr**
- Commercial model: 6-week pilot on 1–2 furnaces → `USD 5–10k/mo` SaaS + `10–15%` Year-1 gain-share

### Verification

- Backend `pytest`: **15 passed**
- Frontend i18n `node --test`: **10 passed**
- Frontend `tsc --noEmit` & `npm run build`: **passes cleanly**
- ML: SEC **R² 0.939 / MAE 36.1 kWh/t**; Mn recovery **R² 0.893**
- Dispatch: **−3.24%** daily cost, **−136.7 MWh** peak import on the modeled peak day

### Status

Hackathon prototype. Not for production control. A pilot requires plant-signed constraints, read-only OT integration, and an agreed M&V protocol.

---

## ქართული

მხოლოდ პროგრამული, წაკითხვის რეჟიმის (**read-only**) **ღუმელებისა და ენერგიის დახურული ციკლის კოპილოტი** ფეროშენადნობთა ქარხნებისთვის, შექმნილი ზესტაფონის ფეროშენადნობთა ქარხნის (Georgian Manganese) მაგალითზე.

FurnaceMind აერთიანებს არსებულ PLC/SCADA ტელემეტრიას, დაყოვნებულ LIMS ლაბორატორიულ ანალიზებს, საათობრივ ელექტროენერგიის ტარიფებსა და ვარციხის ჰესის პროგნოზებს, და ამუშავებს ორ სარეკომენდაციო ძრავს:

1. **მეტალურგიული სოფტ-სენსორი და შიხტის ოპტიმიზატორი** — ლაბორატორიის პასუხის მოსვლამდე პროგნოზირებს ენერგიის ხვედრით ხარჯს (SEC), შენადნობის ქიმიას და წიდაში MnO დანაკარგს; სთავაზობს შიხტისა და ტრანსფორმატორის საფეხურის კონკრეტულ კორექციებს **ქართულ და ინგლისურ ენებზე** ოპერატორის ნაბიჯ-ნაბიჯ ინსტრუქციებთან ერთად.
2. **მრავალღუმელიანი ენერგიის დისპეტჩერი** — ანაწილებს ღუმელების დატვირთვას უსაფრთხო თერმულ დიაპაზონში პიკური ტარიფის იმპორტის შესამცირებლად და გეგმურ პაუზებს ძვირ საათებზე ამთხვევს.

**ახალი აპარატურის გარეშე. PLC-ზე ჩაწერის გარეშე. ოპერატორის კონტროლით. 100% ოფლაინ მუშაობა.**

### პანელის ძირითადი შესაძლებლობები

- **ორენოვანი (`EN | ქარ`) სამართავი ინტერფეისი:** მყისიერი ენის გადართვა ფიქსირებული სტრუქტურით (ენის შეცვლისას დიზაინი და განლაგება არ იძვრის) და არჩევანის დამახსოვრებით.
- **5-ღუმელიანი პანელი ყველა 4 მდგომარეობით:** დანომრილი ღუმელების ლოგოები (`01`–`05`), რომლებიც აჩვენებს ოთხივე ვარიანტს — **ოპტიმალური**, **დაკვირვება**, **განგაში** და **რეზერვი**. შეგიძლიათ ერთდროულად გახსნათ ერთი ან რამდენიმე ღუმელი სრული ტელემეტრიის, 3-ფაზა დენების, სოფტ-სენსორის SEC გრაფიკებისა და ოპტიმიზაციის შესადარებლად.
- **მდგომარეობაზე მორგებული „რა უნდა გაკეთდეს“ ინსტრუქციები:** თითოეული გახსნილი ღუმელი ოპერატორს კონკრეტულად უჩვენებს, რა გადაიხარა ნორმიდან (ფაზური დისბალანსი, SEC-ის ზრდა, ელექტროდის არასაკმარისი ჩაძირვა, ტენიანი მადანი ან რეზერვის რეჟიმი) და რა ნაბიჯი უნდა გადაიდგას.
- **სუფთა განყოფილებები:** **ღუმელები**, **24სთ განრიგი** და **What-If სიმულატორი** ცალკე ჩანართებად არის დაყოფილი ზედმეტი ფანჯრების გარეშე.

### სწრაფი გაშვება

```bash
cd mvp
./start_demo.sh
```

- პანელი: <http://127.0.0.1:3001>
- API დოკუმენტაცია: <http://127.0.0.1:8001/docs>

პირველი გაშვება ავტომატურად აყენებს Python გარემოს, აგენერირებს სინთეზურ მონაცემებს, ასწავლის სოფტ-სენსორის მოდელებს და აწყობს ფრონტენდს. ყველაფერი მუშაობს ოფლაინ — API გასაღებისა და ქარხნის ქსელის გარეშე.

### დადასტურებული და სინთეზური მონაცემები

დემო იყენებს ფიზიკურ მოდელზე დაფუძნებულ სინთეზურ მონაცემებს, რომლებიც კალიბრირებულია ზესტაფონის საჯარო და საკონტაქტო მაჩვენებლებზე (`4.5–4.9 მგვტ·სთ/ტ`, `12 დამონტაჟებული / 11 მუშა`, `700 მლნ–1 მლრდ კვტ·სთ/წ`). დემო **არ** იყენებს კონფიდენციალურ საწარმოო მონაცემებს და არ მართავს რეალურ დანადგარს.

### მოსალოდნელი ეკონომიკური ეფექტი `[Assumption]`

- `3–5%` ენერგიის დაზოგვა `850 მლნ კვტ·სთ/წ`-ზე = `25.5–42.5 მლნ კვტ·სთ/წ`
- `USD 0.055–0.065/კვტ·სთ` ტარიფით = **USD 1.4–2.7M/წ**
- დამატებით `+1–1.5%` მანგანუმის ამოკრეფა = **USD 1M+/წ**
- კომერციული მოდელი: 6-კვირიანი პილოტი 1–2 ღუმელზე → `USD 5–10k/თვე` SaaS + `10–15%` პირველი წლის წილი

### ტესტირება და ვერიფიკაცია

- Backend `pytest`: **15 წარმატებული ტესტი**
- Frontend i18n `node --test`: **10 წარმატებული ტესტი**
- Frontend `tsc --noEmit` და `npm run build`: **შეცდომების გარეშე**
- ML სიზუსტე: SEC **R² 0.939 / MAE 36.1 კვტ·სთ/ტ**; Mn ამოკრეფა **R² 0.893**
- დისპეტჩერიზაცია: **−3.24%** დღიური ხარჯი, **−136.7 მგვტ·სთ** პიკური იმპორტი მოდელირებულ პიკურ დღეს

### სტატუსი

ჰაკათონის პროტოტიპი. არ არის განკუთვნილი პირდაპირი საწარმოო მართვისთვის. პილოტისთვის საჭიროა ქარხნის მიერ შეთანხმებული შეზღუდვები, მხოლოდ წაკითხვის OT ინტეგრაცია და შეთანხმებული M&V პროტოკოლი.
