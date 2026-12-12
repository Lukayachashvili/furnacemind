# FurnaceMind — Bilingual (`EN | ქარ`) Industrial Control-Room Redesign

**Date:** 2026-12-12
**Status:** Approved

## Intent & Why

Elevate FurnaceMind from a cramped, split-language hackathon prototype into a cohesive industrial control-room dashboard that can be demoed smoothly to both Georgian smelter operators/management and English-speaking judges or investors — while staying 100% offline-capable at runtime.

Today, almost the entire dashboard is hardcoded in English while the Operator Copilot and What-If crisis summary are Georgian-only, and all panels sit on one dense page with flat boxes and a crowded header.

## Goals, Non-Goals & Anti-Goals

**Goals**
- **Industrial Control Room visual redesign:** Deep obsidian/slate layered surfaces, molten-amber and crisp cyan/emerald/red accents, refined Latin + Georgian typography that works offline, clean sticky header with quick-jump section navigation (`Fleet`, `Deep-Dive`, `Energy Dispatch`, `What-If`), secondary system/ML/solver telemetry moved into a compact system-info strip, elevated ROI cards with accent bars, high-visibility 12-furnace cards with a pulsing alert state on alert units (`F-04`), and cleaner Recharts styling and tooltips.
- **Complete bilingual coverage (`EN` default, `ქარ` Georgian):** Prominent segmented `EN | ქარ` switcher pinned in the sticky header, persisted in `localStorage` (`furnacemind_lang`), syncing `<html lang="en"|"ka">` and `document.title`. Every UI label, furnace subtitle, status badge, alert reason, chart legend/axis/target label, driver bullet, button, disclosure banner, decision log entry, Operator Copilot advisory, and What-If crisis summary switches cleanly between natural English and natural Georgian.
- **Backward-compatible bilingual backend:** Add `copilot_en` and `top_drivers_ka` to `FurnaceRecommendationResponse`, and `copilot_summary_en` to `WhatIfResponse`, while preserving all existing API response fields (`copilot_ka`, `top_drivers`, `copilot_summary_ka`, etc.).

**Non-Goals**
- Modifying ML soft-sensor models, physics simulation coefficients, or SLSQP/PuLP optimization logic.
- Adding authentication, database persistence for operator clicks, or PLC write-back.
- Adding third-party i18n or CSS framework dependencies.

**Anti-Goals**
- Relying on external CDN fonts or network access at runtime (must remain 100% offline-capable for live demos).
- Leaving half-translated mixed-language screens in either `EN` or `ქარ` mode.
- Breaking any of the 11 existing backend tests or losing any talking point from `mvp/DEMO.md`.

## Constraints

- **Offline-first runtime:** `./start_demo.sh` must run with zero internet access and no `GEMINI_API_KEY`. Fonts use an offline-safe Georgian + Latin font stack with tabular numerals.
- **Existing stack:** FastAPI + Pydantic backend; Next.js 15 + React 19 + Recharts + TypeScript + CSS frontend (zero new runtime npm packages).
- **SSOT economics preserved:** `25.5–42.5 mln kWh/yr` (`3–5%`), `USD 1.4–2.7M/yr`, `USD 1M+/yr` Mn recovery, `0.18 kg/kWh` CO₂ factor, `6-week pilot`.
- **Default language:** Opens in English (`en`) on first visit; user toggle persists across reloads via `localStorage` (falling back safely to `en` if storage is unavailable or invalid).

## Approaches Considered

1. **Industrial Control Room dark redesign + typed in-repo i18n dictionary + backward-compatible bilingual backend copilot (Picked):** Preserves smelter/SCADA authenticity for live projector demos, keeps zero extra runtime dependencies for offline builds, and delivers 100% language parity across both static UI and dynamic backend advisories.
2. **Executive Light / Dual-theme redesign with `next-intl`:** Trades away the control-room feel and introduces routing/middleware complexity unnecessary for a single-page live demo dashboard.
3. **Frontend-only translation without backend English copilot:** Leaves the Operator Copilot and What-If crisis summary stuck in Georgian when English is selected, failing the bilingual consistency goal.

## Decisions Fixed vs Left to Builder

- **Fixed:** Industrial Control Room dark palette, English default, pinned `EN | ქარ` switcher in sticky header with quick-jump navigation, secondary technical pills moved to a compact system-info strip, full EN/KA coverage including backend copilot & drivers, offline font stack, backward-compatible API fields.
- **Left to builder:** Component file breakdown under `mvp/frontend/src/components/`, exact spacing/glow/hover micro-interactions, and idiomatic Georgian metallurgical wording.
