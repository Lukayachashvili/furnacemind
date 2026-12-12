# FurnaceMind Bilingual (`EN | ქარ`) Industrial Control-Room Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the FurnaceMind dashboard into a polished dark Industrial Control Room UI and add complete, persistent English/Georgian (`EN | ქარ`) bilingual support across frontend UI and backend operator advisories.

**Architecture:** The FastAPI backend adds backward-compatible English copilot and Georgian driver fields (`copilot_en`, `top_drivers_ka`, `copilot_summary_en`) alongside existing fields so all 11 current tests remain green. The Next.js frontend introduces a strictly typed offline i18n module (`src/lib/i18n.ts`), splits the 836-line monolith into five focused dashboard components under `src/components/`, and replaces `globals.css` with a layered obsidian/molten-amber Industrial Control Room design system using offline-safe Latin + Georgian typography.

**Tech Stack:** Python 3.13, FastAPI, Pydantic, pytest; Next.js 15, React 19, TypeScript 5.7, Recharts 2.15, CSS custom properties, Node 26 built-in test runner (`node --test`).

**Spec:** [2026-12-12-bilingual-industrial-redesign-design.md](../specs/2026-12-12-bilingual-industrial-redesign-design.md)

## Global Constraints

- 100% offline-capable at runtime (`./start_demo.sh` works with no internet and no `GEMINI_API_KEY`); no external CDN font requests.
- Zero new runtime npm packages in `mvp/frontend/package.json`.
- All 11 existing tests in `mvp/backend/tests/test_api.py` must continue to pass without weakening assertions.
- Preserve all SSOT economic figures (`25.5–42.5 mln kWh/yr`, `3–5%`, `USD 1.4–2.7M/yr`, `USD 1M+/yr`, `0.18 kg/kWh`, `6-week pilot`) and `mvp/DEMO.md` walkthrough sections.
- Default locale on first visit is `"en"`; user selection persists in `localStorage` under `"furnacemind_lang"` and syncs `document.documentElement.lang` and `document.title`.

## Review Focus

1. **Corrupted or restricted `localStorage` (`furnacemind_lang` is invalid or `Storage.getItem` throws):** Must fall back cleanly to `"en"` without throwing during SSR or client hydration (tested in Task 2).
2. **Standby furnace (`F-12`) bilingual recommendation:** Both `copilot_en` and `copilot_ka` must return non-empty, accurate advisories and `len(top_drivers_ka) == len(top_drivers)` when `expected_delta_kwh_t == 0` (tested in Task 1).
3. **Language switch after operator Accept/Reject click:** Storing structured `{ action: "accepted" | "rejected", time: string }` instead of pre-formatted strings ensures existing decision log entries re-render in the newly chosen language (tested in Task 2, wired in Tasks 4–5).
4. **Live switch without re-fetch:** Because API responses carry both EN and KA strings (`copilot_en`/`copilot_ka`, `top_drivers`/`top_drivers_ka`, `copilot_summary_en`/`copilot_summary_ka`), toggling `EN | ქარ` updates every chart, tooltip, status badge, and advisory immediately (verified in Task 5).
5. **Unknown backend alert badge or furnace name:** Localization helpers must fall back to the original raw string rather than returning `undefined` or empty text (tested in Task 2).

---

### Task 1: Bilingual Backend Copilot & Localized Drivers

**Files:**
- Modify: `mvp/backend/app/copilot.py`
- Modify: `mvp/backend/app/schemas.py`
- Modify: `mvp/backend/app/main.py`
- Test: `mvp/backend/tests/test_api.py`

**Interfaces:**
- Consumes: existing `optimize_burden_recipe`, `generate_georgian_recommendation`, `generate_whatif_georgian_summary`, `FurnaceRecommendationResponse`, `WhatIfResponse`.
- Produces:
  - `generate_english_recommendation(furnace_code: str, deltas: Dict[str, Any], recommended_tap: int, delta_kwh_t: float, saving_usd_h: float, mn_delta_pct: float, alloy_si_pct: float, slag_basicity: float, phase_imbalance_pct: float, alert_badge: str | None) -> str`
  - `generate_whatif_english_summary(furnace_code: str, moisture_delta: float, hydro_delta: float, imbalance_pct: float, delta_kwh_day: float, delta_usd_day: float, delta_co2_kg_day: float) -> str`
  - `FurnaceRecommendationResponse.copilot_en: str`
  - `FurnaceRecommendationResponse.top_drivers_ka: List[str]`
  - `WhatIfResponse.copilot_summary_en: str`

- [ ] **Step 1: Ensure backend venv is ready and write failing bilingual API tests**

Add two tests to `mvp/backend/tests/test_api.py`:
```python
def test_recommendation_returns_english_copilot_and_georgian_drivers():
    for fid in (4, 12):
        resp = client.get(f"/api/furnaces/{fid}/recommendation")
        assert resp.status_code == 200
        body = resp.json()
        assert isinstance(body["copilot_en"], str) and len(body["copilot_en"]) > 20
        assert not any("\u10a0" <= ch <= "\u10ff" for ch in body["copilot_en"])
        assert isinstance(body["top_drivers_ka"], list)
        assert len(body["top_drivers_ka"]) == len(body["top_drivers"])
        assert all(any("\u10a0" <= ch <= "\u10ff" for ch in d) for d in body["top_drivers_ka"])


def test_whatif_returns_english_summary_alongside_georgian():
    payload = {
        "ore_moisture_delta_pct": 3.0,
        "hydro_delta_mw": -30.0,
        "furnace_id": 4,
        "phase_imbalance_pct": 12.0,
    }
    resp = client.post("/api/whatif", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert isinstance(body["copilot_summary_en"], str) and len(body["copilot_summary_en"]) > 20
    assert not any("\u10a0" <= ch <= "\u10ff" for ch in body["copilot_summary_en"])
    assert "F-04" in body["copilot_summary_en"]
```

- [ ] **Step 2: Run new tests to verify they fail**

Run: `cd mvp/backend && .venv/bin/pytest tests/test_api.py -k "english" -v` (bootstrap `.venv` with `python3.13 -m venv .venv && .venv/bin/pip install -r requirements.txt` first if absent).
Expected: FAIL with `KeyError: 'copilot_en'` and `KeyError: 'copilot_summary_en'`.

- [ ] **Step 3: Implement English copilot templates, schema fields, and Georgian driver list**

1. In `mvp/backend/app/copilot.py`: implement `generate_english_recommendation(...) -> str` (mirroring the alert / watch / stable lead and positive-delta vs near-optimum body of `generate_georgian_recommendation` in concise English, noting advisory-only mode and SiMn65 / basicity spec) and `generate_whatif_english_summary(...) -> str` (mirroring `generate_whatif_georgian_summary` with `[Assumption]` disclosure).
2. In `mvp/backend/app/schemas.py`: add `top_drivers_ka: List[str]` and `copilot_en: str` to `FurnaceRecommendationResponse`, and `copilot_summary_en: str` to `WhatIfResponse`.
3. In `mvp/backend/app/main.py`: populate parallel `drivers_ka` for each driver condition in `furnace_recommendation`, call `generate_english_recommendation(...)` to set `copilot_en`, and call `generate_whatif_english_summary(...)` in `whatif_simulator` to set `copilot_summary_en`.

- [ ] **Step 4: Run full backend test suite**

Run: `cd mvp/backend && .venv/bin/pytest -v`
Expected: 13 passed (11 existing + 2 new), 0 failed.

- [ ] **Step 5: Commit**

```bash
git add mvp/backend/app/copilot.py mvp/backend/app/schemas.py mvp/backend/app/main.py mvp/backend/tests/test_api.py
git commit -m "feat(backend): add English copilot summaries and Georgian top drivers"
```

---

### Task 2: Frontend Typed i18n Module, Storage Helpers & Type Sync

**Files:**
- Create: `mvp/frontend/src/lib/i18n.ts`
- Create: `mvp/frontend/src/lib/i18n.test.ts`
- Modify: `mvp/frontend/src/lib/types.ts`

**Interfaces:**
- Consumes: Task 1 backend fields (`copilot_en`, `top_drivers_ka`, `copilot_summary_en`).
- Produces:
  - `Locale = "en" | "ka"`
  - `STORAGE_KEY = "furnacemind_lang"`
  - `DecisionEntry = { action: "accepted" | "rejected"; time: string }`
  - `MESSAGES: Record<Locale, Messages>` (complete dictionary for every UI section: metadata title, header/nav, system strip, disclosure/error banners, ROI strip, 12-furnace tower, deep-dive charts, engine 1 burden optimizer & copilot, engine 2 dispatch, what-if simulator, footer)
  - `readStoredLocale(storage?: Pick<Storage, "getItem"> | null): Locale`
  - `persistLocale(locale: Locale, storage?: Pick<Storage, "setItem"> | null): void`
  - `localizeFurnaceName(name: string, locale: Locale): string`
  - `localizeStatus(status: FurnaceSummary["status"], locale: Locale): string`
  - `localizeAlertBadge(badge: string, locale: Locale): string`
  - `formatDecisionLog(entry: DecisionEntry, locale: Locale): string`
  - `formatSignedDelta(value: number, unit: string): string`
  - Updated `FurnaceRecommendationResponse` and `WhatIfResponse` in `mvp/frontend/src/lib/types.ts`.

- [ ] **Step 1: Write failing unit tests in `mvp/frontend/src/lib/i18n.test.ts`**

Test with `node:test` and `node:assert/strict`:
- `readStoredLocale` returns `"en"` when storage is `null`, empty, contains `"fr"`, or throws on `getItem`; returns `"ka"` when `"ka"` is stored.
- `persistLocale` writes `"furnacemind_lang"` and swallows storage errors cleanly.
- `MESSAGES.en` and `MESSAGES.ka` have identical nested key sets and every Georgian leaf string is non-empty (and UI text contains Georgian characters where expected).
- `localizeStatus` maps `"OPTIMAL"`, `"WATCH"`, `"ALERT"`, `"STANDBY"` in both `"en"` and `"ka"`.
- `localizeAlertBadge` translates `"Phase Imbalance Risk"` and `"Elevated SEC / Drift"` in `"ka"`, and falls back to the raw input string for an unknown badge (`"Custom Plant Alarm"`).
- `localizeFurnaceName` translates known suffixes (`Legacy`, `Mid-Life`, `Alert Unit`, `Watch Unit`, `Upgraded`, `Modern`, `Standby`) in `"ka"` and falls back cleanly for unknown names.
- `formatDecisionLog` renders the same `DecisionEntry` cleanly in `"en"` and in `"ka"`.

- [ ] **Step 2: Run unit test to verify it fails**

Run: `node --test mvp/frontend/src/lib/i18n.test.ts`
Expected: FAIL (`Cannot find module './i18n.ts'`).

- [ ] **Step 3: Implement `mvp/frontend/src/lib/i18n.ts` and update `mvp/frontend/src/lib/types.ts`**

1. Create `mvp/frontend/src/lib/i18n.ts` exporting all types, `MESSAGES` (`en` and natural industrial Georgian `ka`), storage helpers, and formatting/localization helpers. Keep all SSOT economic numbers and `[Assumption]`/`[Verified]`/`[Contact]` provenance intact in both languages.
2. Update `mvp/frontend/src/lib/types.ts` to add `top_drivers_ka: string[]` and `copilot_en: string` on `FurnaceRecommendationResponse`, and `copilot_summary_en: string` on `WhatIfResponse`.

- [ ] **Step 4: Run unit tests to verify they pass**

Run: `node --test mvp/frontend/src/lib/i18n.test.ts`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add mvp/frontend/src/lib/i18n.ts mvp/frontend/src/lib/i18n.test.ts mvp/frontend/src/lib/types.ts
git commit -m "feat(frontend): add typed EN/KA i18n dictionary, helpers, and API types"
```

---

### Task 3: Industrial Control Room Design System & Offline Typography

**Files:**
- Modify: `mvp/frontend/src/app/globals.css`
- Modify: `mvp/frontend/src/app/layout.tsx`

**Interfaces:**
- Consumes: CSS design tokens and semantic classes consumed by Task 4 components.
- Produces:
  - Layered obsidian/graphite Industrial Control Room theme (`--bg: #06090f`, `--surface`, `--surface-elevated`, `--surface-inset`, subtle ambient amber/cyan radial backdrop and hairline grid texture)
  - Offline-safe font variables: `--font-sans` supporting both crisp Latin and Georgian (`"Inter", "Noto Sans Georgian", "Sylfaen", "DejaVu Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`) and `--font-mono` with `font-variant-numeric: tabular-nums`
  - Sticky `.topbar` with backdrop blur, `.nav-links` quick-jump bar, `.lang-switch` segmented `EN | ქარ` pill control, `.system-strip` for secondary telemetry pills
  - `.roi-strip` KPI cards with left/top semantic accent bars (`.accent-bar-cyan`, `.accent-bar-green`, `.accent-bar-amber`, `.accent-bar-slate`)
  - `.fleet-grid` and `.furnace-card` with selected molten-amber ring, pulsing alert indicator (`@keyframes pulseAlert`) on `.status-ALERT`, recessed `.score-bar-track`
  - `.panel`, `.subcard`, `.delta-tile`, `.copilot-box` (refined molten-amber glass callout), `.preset-btn`, custom range sliders, `.chart-tooltip`, and responsive breakpoints (`1180px`, `760px`).

- [ ] **Step 1: Update `mvp/frontend/src/app/layout.tsx` and write the Industrial Control Room stylesheet in `mvp/frontend/src/app/globals.css`**

1. Keep `layout.tsx` completely offline (zero external `<link>` or remote font fetches) with clean default metadata and `suppressHydrationWarning` on `<html>` so client-side `<html lang="ka">` updates don't trigger hydration warnings.
2. Replace `mvp/frontend/src/app/globals.css` with the refined Industrial Control Room design tokens, sticky navigation bar, `EN | ქარ` segmented toggle, compact system-info strip, pulsing alert state, accessible focus-visible outlines, custom dark range sliders, and refined responsive grids.

- [ ] **Step 2: Verify CSS syntax and Next.js build still succeed**

Run: `cd mvp/frontend && npm install && npm run build` (if `node_modules` is absent, install once).
Expected: Clean Next.js production build with zero CSS or TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add mvp/frontend/src/app/layout.tsx mvp/frontend/src/app/globals.css
git commit -m "style(frontend): implement Industrial Control Room design system and offline typography"
```

---

### Task 4: Modular Bilingual Dashboard Components

**Files:**
- Create: `mvp/frontend/src/components/TopBar.tsx`
- Create: `mvp/frontend/src/components/RoiStrip.tsx`
- Create: `mvp/frontend/src/components/FleetControlTower.tsx`
- Create: `mvp/frontend/src/components/FurnaceDeepDive.tsx`
- Create: `mvp/frontend/src/components/EnergyAndWhatIf.tsx`

**Interfaces:**
- Consumes: `Locale`, `MESSAGES`, `DecisionEntry`, localization helpers from `mvp/frontend/src/lib/i18n.ts`; response types from `mvp/frontend/src/lib/types.ts`; styles from `globals.css`.
- Produces:
  - `TopBar({ locale, onLocaleChange, lastUpdated, fleet, metrics, health, error, onRetry })`
  - `RoiStrip({ locale, roi })`
  - `FleetControlTower({ locale, fleet, loading, selectedId, onSelect })`
  - `FurnaceDeepDive({ locale, selectedId, selectedFurnace, series, rec, decisionEntry, onDecision })`
  - `EnergyAndWhatIf({ locale, dispatch, whatIfReq, whatIfRes, whatIfLoading, onWhatIfChange, onRunWhatIf, onApplyPreset })`

- [ ] **Step 1: Create `TopBar.tsx` and `RoiStrip.tsx`**

1. `TopBar.tsx`: renders sticky header with FurnaceMind molten mark, title/subtitle, quick-jump section links (`#fleet`, `#deep-dive`, `#dispatch`, `#what-if`), live 5s indicator pill, and accessible `EN | ქარ` segmented toggle (`aria-pressed`); below the sticky header, renders the tidy `.system-strip` (installed/active count, ML model backend & MAE/R², dispatch solver) and the localized disclosure/error banner with Retry button.
2. `RoiStrip.tsx`: renders the 4 elevated KPI cards with semantic accent bars and fully localized labels, values, and ranges.

- [ ] **Step 2: Create `FleetControlTower.tsx`**

Renders section `#fleet` with fleet load / avg SEC / active alerts summary chips and the 12-furnace card grid. Uses `localizeFurnaceName`, `localizeStatus`, and `localizeAlertBadge`; renders a pulsing dot and high-visibility alert strip on `ALERT` units (`F-04`) and dimmed state on `STANDBY` (`F-12`).

- [ ] **Step 3: Create `FurnaceDeepDive.tsx`**

Renders section `#deep-dive` (two-column split):
- Left panel: furnace telemetry pills (`Tap`, `R`, `cosφ`, `t/h`), 3-Phase Currents Recharts `LineChart`, and Pre-Lab Soft-Sensor SEC vs Delayed LIMS `ComposedChart` with localized chart titles, legends, target line label (`4,500`), `"Now"`/`"ახლა"` axis label, and dark-glass tooltips.
- Right panel: Engine 1 Burden Optimizer (`Coke`, `Quartzite`, `Dolomite / Ore`, `Transformer Tap` deltas + `Expected SEC Cut`, `Expected Saving`, `Predicted Grade` tiles + `SiMn65 In Spec` pill), bilingual Operator Copilot box displaying `locale === "ka" ? rec.copilot_ka : rec.copilot_en`, localized drivers (`locale === "ka" ? rec.top_drivers_ka : rec.top_drivers`), and Accept/Reject buttons rendering via `formatDecisionLog(decisionEntry, locale)`.

- [ ] **Step 4: Create `EnergyAndWhatIf.tsx`**

Renders two-column section (`#dispatch` and `#what-if`):
- Left panel (`#dispatch`): Engine 2 24h MILP Energy Dispatch `ComposedChart` (Vartsikhe HPP area, hourly tariff bars, baseline dashed line, FurnaceMind optimized line) with localized series names, tooltip, KPI chips (`$/day`, peak import reduction, peak pause hours), and localized daily cost summary.
- Right panel (`#what-if`): Interactive What-If Crisis Simulator with 3 localized scenario preset buttons, sliders (ore moisture, Vartsikhe HPP delta, target furnace & phase imbalance), Run button, Before/After KPI comparison tiles, BarChart with localized metric labels (`Daily Cost ($)`, `Daily MWh`, `Daily CO₂ (t)` and Georgian equivalents), and bilingual summary (`locale === "ka" ? whatIfRes.copilot_summary_ka : whatIfRes.copilot_summary_en`).

- [ ] **Step 5: Type-check all new components**

Run: `cd mvp/frontend && npx tsc --noEmit`
Expected: Exit code 0, zero TypeScript errors.

- [ ] **Step 6: Commit**

```bash
git add mvp/frontend/src/components/
git commit -m "feat(frontend): create modular bilingual Industrial Control Room components"
```

---

### Task 5: Wire `page.tsx`, Persist Locale & Full End-to-End Verification

**Files:**
- Modify: `mvp/frontend/src/app/page.tsx`

**Interfaces:**
- Consumes: All five components from Task 4, `readStoredLocale` / `persistLocale` / `MESSAGES` from Task 2, and `api` from `mvp/frontend/src/lib/api.ts`.
- Produces: Complete bilingual FurnaceMind dashboard page at `/`.

- [ ] **Step 1: Refactor `mvp/frontend/src/app/page.tsx` to compose the modular components**

- Initialize `locale` to `"en"` (SSR-safe) and hydrate from `readStoredLocale(window.localStorage)` in a `useEffect`.
- On `locale` change, call `persistLocale(locale, window.localStorage)`, set `document.documentElement.lang = locale`, and update `document.title = MESSAGES[locale].metaTitle`.
- Store operator decisions as `Record<number, DecisionEntry>` so switching languages immediately updates previously logged decisions.
- Render `TopBar`, `RoiStrip`, `FleetControlTower`, `FurnaceDeepDive`, `EnergyAndWhatIf`, and localized `<footer>`.

- [ ] **Step 2: Run all automated checks (backend pytest, frontend i18n unit tests, TypeScript check, production build)**

Run:
1. `cd mvp/backend && .venv/bin/pytest -v` → Expected: 13 passed.
2. `node --test mvp/frontend/src/lib/i18n.test.ts` → Expected: all tests pass.
3. `cd mvp/frontend && npx tsc --noEmit && npm run build` → Expected: exit code 0, clean Next.js build.

- [ ] **Step 3: Live verification against running backend + frontend**

Start the FastAPI backend on `127.0.0.1:8000` and Next.js frontend on `127.0.0.1:3000`:
- Verify `/api/furnaces/4/recommendation` and `/api/whatif` return valid `copilot_en`, `copilot_ka`, `top_drivers_ka`, `copilot_summary_en`, `copilot_summary_ka`.
- Verify `http://127.0.0.1:3000` returns HTTP 200 with zero build/runtime errors and renders the Industrial Control Room markup and `EN | ქარ` switcher.
- Stop temporary verification servers cleanly.

- [ ] **Step 4: Commit**

```bash
git add mvp/frontend/src/app/page.tsx
git commit -m "feat(frontend): wire bilingual Industrial Control Room dashboard page"
```
