"""Comprehensive TestClient test suite for FurnaceMind FastAPI backend."""

from __future__ import annotations

import sqlite3
from fastapi.testclient import TestClient

from app.main import app
from app.sim.generate import DB_PATH

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["model_loaded"] is True
    assert body["furnace_count"] == 12
    assert body["active_furnace_count"] == 11


def test_furnaces_list_returns_12_units_and_calibrated_sec():
    resp = client.get("/api/furnaces")
    assert resp.status_code == 200
    body = resp.json()
    assert body["installed_count"] == 12
    assert body["operating_count"] == 11
    assert len(body["furnaces"]) == 12
    # Calibrated Zestafoni baseline spread ~4.5–4.9 MWh/t (allow modest ML/live scatter)
    assert 4200.0 <= body["fleet_avg_sec_kwh_t"] <= 5100.0
    # Furnace #4 is the demo alert unit with elevated phase imbalance
    f4 = next(f for f in body["furnaces"] if f["id"] == 4)
    assert f4["status"] == "ALERT"
    assert f4["alert_badge"] is not None
    # Furnace #12 is scheduled standby (11/12 active)
    f12 = next(f for f in body["furnaces"] if f["id"] == 12)
    assert f12["status"] == "STANDBY"
    assert f12["active_mw"] == 0.0


def test_furnace_series_180_min_and_lab_delay():
    resp = client.get("/api/furnaces/4/series?minutes=180")
    assert resp.status_code == 200
    body = resp.json()
    assert body["furnace_id"] == 4
    assert len(body["points"]) == 180
    # Last 120 minutes must have no contemporaneous lab result (strict >=2h LIMS delay)
    recent_labs = [p["lab_sec_kwh_t"] for p in body["points"][-120:] if p["lab_sec_kwh_t"] is not None]
    assert len(recent_labs) == 0
    # Earlier window should contain at least one historical lab dot
    older_labs = [p["lab_sec_kwh_t"] for p in body["points"][:-120] if p["lab_sec_kwh_t"] is not None]
    assert len(older_labs) >= 1


def test_invalid_furnace_returns_404():
    assert client.get("/api/furnaces/99/series").status_code == 404
    assert client.get("/api/furnaces/0/recommendation").status_code == 404


def test_furnace_recommendation_slsqp_in_spec_and_georgian_copilot():
    resp = client.get("/api/furnaces/4/recommendation")
    assert resp.status_code == 200
    body = resp.json()
    assert body["furnace_id"] == 4
    assert body["advisory_mode"] == "human_in_the_loop_read_only"
    assert body["simn65_in_spec"] is True
    assert body["predicted_alloy_mn_pct"] >= 65.0
    assert 16.0 <= body["predicted_alloy_si_pct"] <= 20.0
    assert 0.65 <= body["predicted_slag_basicity"] <= 0.84
    assert body["expected_delta_kwh_t"] > 0.0
    assert body["expected_saving_usd_h"] > 0.0
    # Georgian characters present in copilot output
    assert any("\u10a0" <= ch <= "\u10ff" for ch in body["copilot_ka"])


def test_standby_furnace_recommendation_graceful():
    resp = client.get("/api/furnaces/12/recommendation")
    assert resp.status_code == 200
    body = resp.json()
    assert body["expected_delta_kwh_t"] == 0.0
    assert body["expected_saving_usd_h"] == 0.0


def test_energy_dispatch_24h_cost_invariant():
    resp = client.get("/api/energy/dispatch")
    assert resp.status_code == 200
    body = resp.json()
    assert body["horizon_hours"] == 24
    assert len(body["hours"]) == 24
    assert body["optimized_cost_usd"] <= body["baseline_cost_usd"]
    assert body["cost_saving_usd_day"] >= 0.0
    assert body["planned_pauses_shifted_to_peak"] >= 1


def test_whatif_before_after_differs_and_saves():
    payload = {
        "ore_moisture_delta_pct": 3.0,
        "hydro_delta_mw": -30.0,
        "furnace_id": 4,
        "phase_imbalance_pct": 12.0,
    }
    resp = client.post("/api/whatif", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["before"] != body["after"]
    assert body["after"]["kwh_day"] < body["before"]["kwh_day"]
    assert body["after"]["usd_day"] < body["before"]["usd_day"]
    assert body["after"]["co2_kg_day"] < body["before"]["co2_kg_day"]
    assert body["co2_factor_kg_per_kwh"] == 0.18
    assert any("\u10a0" <= ch <= "\u10ff" for ch in body["copilot_summary_ka"])


def test_whatif_severe_crisis_increases_energy_savings_within_programme_cap():
    mild = client.post(
        "/api/whatif",
        json={"ore_moisture_delta_pct": 0.0, "hydro_delta_mw": 0.0, "furnace_id": 4, "phase_imbalance_pct": 4.0},
    ).json()
    severe = client.post(
        "/api/whatif",
        json={"ore_moisture_delta_pct": 4.0, "hydro_delta_mw": -40.0, "furnace_id": 4, "phase_imbalance_pct": 15.0},
    ).json()

    # More stress must not reduce the recoverable energy volume.
    assert severe["delta_kwh_day"] > mild["delta_kwh_day"]
    # Cost savings are capped by the documented 3–5% programme band and must
    # never exceed the USD 2.7M/yr upper bound from the business plan.
    assert severe["delta_usd_day"] >= mild["delta_usd_day"]
    assert severe["annualized_saving_usd"] <= 2_700_000
    assert mild["annualized_saving_usd"] <= 2_700_000
    assert 25_500_000 <= severe["annualized_saving_kwh"] <= 42_500_000


def test_roi_matches_ssot_numbers():
    resp = client.get("/api/roi")
    assert resp.status_code == 200
    body = resp.json()
    assert body["baseline_annual_kwh_range"] == "700 mln–1 bln kWh/yr"
    assert body["annual_energy_saving_usd_range"] == "USD 1.4–2.7M/yr"
    assert "USD 1M+/yr" in body["annual_mn_recovery_upside_usd_range"]
    assert "USD 5–10k/mo" in body["commercial_model_summary"]
    assert body["co2_factor_kg_per_kwh"] == 0.18


def test_model_metrics_accuracy_and_anti_leakage():
    resp = client.get("/api/model/metrics")
    assert resp.status_code == 200
    body = resp.json()
    assert body["dataset_days"] == 90
    assert body["sec_model"]["r2"] > 0.70
    assert body["mn_recovery_model"]["r2"] > 0.70
    assert body["sec_model"]["mae"] < 80.0
    assert len(body["top_sec_features"]) >= 5

    # Verify frozen SQLite dataset strictly enforces >= 2h (120 min) LIMS lab delay
    with sqlite3.connect(DB_PATH) as conn:
        min_delay = conn.execute("SELECT MIN(lab_delay_min) FROM historical_telemetry").fetchone()[0]
        row_count = conn.execute("SELECT COUNT(*) FROM historical_telemetry").fetchone()[0]
    assert min_delay >= 120
    assert row_count > 50_000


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


def test_standby_furnace_returns_standby_bilingual_advisory_and_drivers():
    resp = client.get("/api/furnaces/12/recommendation")
    assert resp.status_code == 200
    body = resp.json()
    assert "standby" in body["copilot_en"].lower()
    assert "operating steadily" not in body["copilot_en"].lower()
    assert "Si 0.0%" not in body["copilot_en"]
    assert "რეზერვ" in body["copilot_ka"]
    assert "მუშაობს სტაბილურად" not in body["copilot_ka"]
    assert "Si 0.0%" not in body["copilot_ka"]
    assert any("standby" in d.lower() for d in body["top_drivers"])
    assert any("რეზერვ" in d for d in body["top_drivers_ka"])


def test_all_four_furnace_variants_return_tailored_bilingual_actions():
    # 10=OPTIMAL, 7=WATCH, 4=ALERT, 12=STANDBY (Reserve)
    for fid in (10, 7, 4, 12):
        resp = client.get(f"/api/furnaces/{fid}/recommendation")
        assert resp.status_code == 200
        body = resp.json()
        assert isinstance(body["recommended_actions_en"], list) and len(body["recommended_actions_en"]) >= 2
        assert isinstance(body["recommended_actions_ka"], list)
        assert len(body["recommended_actions_ka"]) == len(body["recommended_actions_en"])
        assert all(not any("\u10a0" <= ch <= "\u10ff" for ch in a) for a in body["recommended_actions_en"])
        assert all(any("\u10a0" <= ch <= "\u10ff" for ch in a) for a in body["recommended_actions_ka"])

    # F-07 (WATCH: Elevated SEC / Drift) must not be mislabeled as burden-slip alert
    f7 = client.get("/api/furnaces/7/recommendation").json()
    assert "burden slip" not in f7["copilot_en"].lower()
    assert "ჩამოშლის" not in f7["copilot_ka"]
