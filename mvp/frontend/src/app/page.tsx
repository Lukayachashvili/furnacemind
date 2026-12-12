"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DispatchPanel, SimulatorPanel } from "@/components/EnergyAndWhatIf";
import { FleetControlTower } from "@/components/FleetControlTower";
import { FurnaceDeepDive } from "@/components/FurnaceDeepDive";
import { TopBar } from "@/components/TopBar";
import { api } from "@/lib/api";
import {
  MESSAGES,
  VISIBLE_FURNACE_IDS,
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
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [seriesById, setSeriesById] = useState<Record<number, FurnaceSeriesResponse>>({});
  const [recById, setRecById] = useState<Record<number, FurnaceRecommendationResponse>>({});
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

  const loadFleetAndSelected = useCallback(async (ids: number[]) => {
    try {
      const [f, ...details] = await Promise.all([
        api.furnaces(),
        ...ids.map(async (id) => {
          const [s, r] = await Promise.all([
            api.series(id, 180),
            api.recommendation(id),
          ]);
          return { id, s, r };
        }),
      ]);
      setFleet(f);
      if (details.length > 0) {
        setSeriesById((prev) => {
          const next = { ...prev };
          for (const item of details) next[item.id] = item.s;
          return next;
        });
        setRecById((prev) => {
          const next = { ...prev };
          for (const item of details) next[item.id] = item.r;
          return next;
        });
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
    loadFleetAndSelected(selectedIds);
    const timer = setInterval(() => {
      loadFleetAndSelected(selectedIds);
    }, 5000);
    return () => clearInterval(timer);
  }, [selectedIds, loadFleetAndSelected]);

  const handleToggleFurnace = useCallback((id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleCloseFurnace = useCallback((id: number) => {
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  }, []);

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

  const openFurnaces = selectedIds
    .map((id) => fleet?.furnaces.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));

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
          loadFleetAndSelected(selectedIds);
        }}
      />

      {activeTab === "furnaces" && (
        <>
          <FleetControlTower
            locale={locale}
            furnaces={fleet?.furnaces ?? []}
            loading={loading}
            selectedIds={selectedIds}
            onSelect={handleToggleFurnace}
          />

          {openFurnaces.length === 0 ? (
            <div className="select-hint-bar">
              {MESSAGES[locale].fleet.selectHint}
            </div>
          ) : (
            <div className="open-furnaces-stack">
              {openFurnaces.map((furnace) => {
                const slotIdx = VISIBLE_FURNACE_IDS.indexOf(
                  furnace.id as (typeof VISIBLE_FURNACE_IDS)[number]
                );
                const displayNumber = String(
                  slotIdx >= 0 ? slotIdx + 1 : furnace.id
                ).padStart(2, "0");
                return (
                  <FurnaceDeepDive
                    key={furnace.id}
                    locale={locale}
                    displayNumber={displayNumber}
                    selectedFurnace={furnace}
                    series={seriesById[furnace.id] ?? null}
                    rec={recById[furnace.id] ?? null}
                    decisionEntry={decisionLog[furnace.id]}
                    onDecision={handleDecision}
                    onClose={() => handleCloseFurnace(furnace.id)}
                  />
                );
              })}
            </div>
          )}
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
