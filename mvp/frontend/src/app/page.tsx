"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { DispatchPanel, SimulatorPanel } from "@/components/EnergyAndWhatIf";
import { FleetControlTower } from "@/components/FleetControlTower";
import { FurnaceDeepDive } from "@/components/FurnaceDeepDive";
import { TopBar } from "@/components/TopBar";
import { api } from "@/lib/api";
import {
  MESSAGES,
  persistLocale,
  readStoredLocale,
  type DashboardTab,
  type DecisionEntry,
  type Locale,
} from "@/lib/i18n";
import type {
  DispatchResponse,
  FurnaceListResponse,
  FurnaceRecommendationResponse,
  FurnaceSeriesResponse,
  WhatIfRequest,
  WhatIfResponse,
} from "@/lib/types";

export default function DashboardPage() {
  const [locale, setLocale] = useState<Locale>("en");
  const [activeTab, setActiveTab] = useState<DashboardTab>("furnaces");
  const [fleet, setFleet] = useState<FurnaceListResponse | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [series, setSeries] = useState<FurnaceSeriesResponse | null>(null);
  const [rec, setRec] = useState<FurnaceRecommendationResponse | null>(null);
  const [dispatch, setDispatch] = useState<DispatchResponse | null>(null);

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

  useEffect(() => {
    const stored = readStoredLocale();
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
    persistLocale(next);
  }, []);

  const loadDispatch = useCallback(async () => {
    try {
      const d = await api.dispatch(0);
      setDispatch(d);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to connect to backend API"
      );
    }
  }, []);

  const loadFleetAndSelected = useCallback(async (furnaceId: number | null) => {
    try {
      if (furnaceId === null) {
        const f = await api.furnaces();
        setFleet(f);
      } else {
        const [f, s, recRes] = await Promise.all([
          api.furnaces(),
          api.series(furnaceId, 180),
          api.recommendation(furnaceId),
        ]);
        setFleet(f);
        setSeries(s);
        setRec(recRes);
      }
      setError(null);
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
    loadDispatch();
    runWhatIf({
      ore_moisture_delta_pct: 3.0,
      hydro_delta_mw: -30.0,
      furnace_id: 4,
      phase_imbalance_pct: 12.0,
    });
  }, [loadDispatch, runWhatIf]);

  useEffect(() => {
    loadFleetAndSelected(selectedId);
    const timer = setInterval(() => {
      loadFleetAndSelected(selectedId);
    }, 5000);
    return () => clearInterval(timer);
  }, [selectedId, loadFleetAndSelected]);

  const handleSelectFurnace = useCallback((id: number) => {
    setSelectedId((prev) => {
      if (prev === id) return null;
      setSeries(null);
      setRec(null);
      return id;
    });
  }, []);

  const selectedFurnace = useMemo(
    () =>
      selectedId === null
        ? null
        : fleet?.furnaces.find((f) => f.id === selectedId) ?? null,
    [fleet, selectedId]
  );

  const handleDecision = useCallback(
    (furnaceId: number, action: "accepted" | "rejected") => {
      setDecisionLog((prev) => ({
        ...prev,
        [furnaceId]: {
          action,
          time: new Date().toLocaleTimeString([], { hour12: false }),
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
              furnace_id: 3,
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
        activeTab={activeTab}
        onTabChange={setActiveTab}
        error={error}
        onRetry={() => {
          loadDispatch();
          loadFleetAndSelected(selectedId);
        }}
      />

      {activeTab === "furnaces" && (
        <>
          <FleetControlTower
            locale={locale}
            furnaces={fleet?.furnaces ?? []}
            loading={loading}
            selectedId={selectedId}
            onSelect={handleSelectFurnace}
          />

          <FurnaceDeepDive
            locale={locale}
            selectedFurnace={selectedFurnace}
            series={series}
            rec={rec}
            decisionEntry={
              selectedFurnace ? decisionLog[selectedFurnace.id] : undefined
            }
            onDecision={handleDecision}
            onClose={() => setSelectedId(null)}
          />
        </>
      )}

      {activeTab === "dispatch" && (
        <DispatchPanel locale={locale} dispatch={dispatch} />
      )}

      {activeTab === "simulator" && (
        <SimulatorPanel
          locale={locale}
          whatIfReq={whatIfReq}
          whatIfRes={whatIfRes}
          whatIfLoading={whatIfLoading}
          onWhatIfChange={setWhatIfReq}
          onRunWhatIf={runWhatIf}
          onApplyPreset={applyPreset}
        />
      )}
    </main>
  );
}
