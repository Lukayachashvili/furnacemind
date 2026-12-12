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
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${path} failed (${res.status}): ${text || res.statusText}`);
  }
  return (await res.json()) as T;
}

export const api = {
  health: () => fetchJson<HealthResponse>("/api/health"),
  furnaces: () => fetchJson<FurnaceListResponse>("/api/furnaces"),
  series: (id: number, minutes = 180) =>
    fetchJson<FurnaceSeriesResponse>(`/api/furnaces/${id}/series?minutes=${minutes}`),
  recommendation: (id: number) =>
    fetchJson<FurnaceRecommendationResponse>(`/api/furnaces/${id}/recommendation`),
  dispatch: (hydroDeltaMw = 0) =>
    fetchJson<DispatchResponse>(`/api/energy/dispatch?hydro_delta_mw=${hydroDeltaMw}`),
  whatIf: (payload: WhatIfRequest) =>
    fetchJson<WhatIfResponse>("/api/whatif", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  roi: () => fetchJson<RoiResponse>("/api/roi"),
  modelMetrics: () => fetchJson<ModelMetricsResponse>("/api/model/metrics"),
};
