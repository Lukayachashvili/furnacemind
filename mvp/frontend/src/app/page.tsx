"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { EnergyAndWhatIf } from "@/components/EnergyAndWhatIf";
import { FleetControlTower } from "@/components/FleetControlTower";
import { FurnaceDeepDive } from "@/components/FurnaceDeepDive";
import { RoiStrip } from "@/components/RoiStrip";
import { TopBar } from "@/components/TopBar";
import { api } from "@/lib/api";
import {
  MESSAGES,
  persistLocale,
  readStoredLocale,
  type DecisionEntry,
  type Locale,
} from "@/lib/i18n";
import type {
  DispatchResponse,
  FurnaceListResponse,
  FurnaceRecommendationResponse,
  FurnaceSeriesResponse,
  HealthResponse,
  ModelMetricsResponse,
  RoiResponse,
  WhatIfRequest,
  WhatIfResponse,
} from "@/lib/types";

export default function DashboardPage() {
  const [locale, setLocale] = useState<Locale>("en");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [fleet, setFleet] = useState<FurnaceListResponse | null>(null);
  const [selectedId, setSelectedId] = useState<number>(4);
  const [series, setSeries] = useState<FurnaceSeriesResponse | null>(null);
  const [rec, setRec] = useState<FurnaceRecommendationResponse | null>(null);
  const [dispatch, setDispatch] = useState<DispatchResponse | null>(null);
  const [roi, setRoi] = useState<RoiResponse | null>(null);
  const [metrics, setMetrics] = useState<ModelMetricsResponse | null>(null);

  const [whatIfReq, setWhatIfReq] = useState<WhatIfRequest>({
    ore_moisture_delta_pct: 3.0,
    hydro_delta_mw: -30.0,
    furnace_id: 4,
    phase_imbalance_pct: 12.0,
  });
  const [whatIfRes, setWhatIfRes] = useState<WhatIfResponse | null>(null);
  const [whatIfLoading, setWhatIfLoading] = useState<boolean>(false);

  const [decisionLog, setDecisionLog] = useState<Record<number, DecisionEntry>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>("");

  useEffect(() => {
    const stored = readStoredLocale(
      typeof window !== "undefined" ? window.localStorage : null
    );
    if (stored !== "en") {
      setLocale(stored);
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = locale;
    document.title = MESSAGES[locale].metaTitle;
  }, [locale]);

  const handleLocaleChange = useCallback((next: Locale) => {
    setLocale(next);
    persistLocale(next, typeof window !== "undefined" ? window.localStorage : null);
  }, []);

  const loadStatic = useCallback(async () => {
    try {
      const [h, d, r, m] = await Promise.all([
        api.health(),
        api.dispatch(0),
        api.roi(),
        api.modelMetrics(),
      ]);
      setHealth(h);
      setDispatch(d);
      setRoi(r);
      setMetrics(m);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to connect to backend API"
      );
    }
  }, []);

  const loadLive = useCallback(async (furnaceId: number) => {
    try {
      const [f, s, recRes] = await Promise.all([
        api.furnaces(),
        api.series(furnaceId, 180),
        api.recommendation(furnaceId),
      ]);
      setFleet(f);
      setSeries(s);
      setRec(recRes);
      setError(null);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backend polling error");
    } finally {
      setLoading(false);
    }
  }, []);

  const runWhatIf = useCallback(async (req: WhatIfRequest) => {
    setWhatIfLoading(true);
    try {
      const res = await api.whatIf(req);
      setWhatIfRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "What-If request failed");
    } finally {
      setWhatIfLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatic();
    runWhatIf({
      ore_moisture_delta_pct: 3.0,
      hydro_delta_mw: -30.0,
      furnace_id: 4,
      phase_imbalance_pct: 12.0,
    });
  }, [loadStatic, runWhatIf]);

  useEffect(() => {
    loadLive(selectedId);
    const timer = setInterval(() => {
      loadLive(selectedId);
    }, 5000);
    return () => clearInterval(timer);
  }, [selectedId, loadLive]);

  const selectedFurnace = useMemo(
    () => fleet?.furnaces.find((f) => f.id === selectedId) ?? null,
    [fleet, selectedId]
  );

  const handleDecision = useCallback(
    (furnaceId: number, action: "accepted" | "rejected") => {
      setDecisionLog((prev) => ({
        ...prev,
        [furnaceId]: {
          action,
          time: new Date().toLocaleTimeString(),
        },
      }));
    },
    []
  );

  const applyPreset = useCallback(
    (name: "hydro" | "moisture" | "imbalance") => {
      const next: WhatIfRequest =
        name === "hydro"
          ? {
              ore_moisture_delta_pct: 1.5,
              hydro_delta_mw: -35,
              furnace_id: 4,
              phase_imbalance_pct: 11,
            }
          : name === "moisture"
          ? {
              ore_moisture_delta_pct: 4.5,
              hydro_delta_mw: -10,
              furnace_id: 7,
              phase_imbalance_pct: 8,
            }
          : {
              ore_moisture_delta_pct: 2.0,
              hydro_delta_mw: -20,
              furnace_id: 4,
              phase_imbalance_pct: 16,
            };
      setWhatIfReq(next);
      runWhatIf(next);
    },
    [runWhatIf]
  );

  return (
    <main className="shell">
      <TopBar
        locale={locale}
        onLocaleChange={handleLocaleChange}
        lastUpdated={lastUpdated}
        fleet={fleet}
        metrics={metrics}
        health={health}
        error={error}
        onRetry={() => loadLive(selectedId)}
      />

      <RoiStrip locale={locale} roi={roi} />

      <FleetControlTower
        locale={locale}
        fleet={fleet}
        loading={loading}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      <FurnaceDeepDive
        locale={locale}
        selectedId={selectedId}
        selectedFurnace={selectedFurnace}
        series={series}
        rec={rec}
        decisionEntry={rec ? decisionLog[rec.furnace_id] : undefined}
        onDecision={handleDecision}
      />

      <EnergyAndWhatIf
        locale={locale}
        dispatch={dispatch}
        whatIfReq={whatIfReq}
        whatIfRes={whatIfRes}
        whatIfLoading={whatIfLoading}
        onWhatIfChange={setWhatIfReq}
        onRunWhatIf={runWhatIf}
        onApplyPreset={applyPreset}
      />

      <footer className="footer-note">{MESSAGES[locale].footer.note}</footer>
    </main>
  );
}
