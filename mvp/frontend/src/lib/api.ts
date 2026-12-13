const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8001";

async function j<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { ...init, cache: "no-store", headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  if (!res.ok) throw new Error(`API ${path} failed (${res.status}): ${(await res.text().catch(() => "")) || res.statusText}`);
  return (await res.json()) as T;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Any = any;

export const api = {
  audit: () => j<Any>("/api/audit"),
  twin: () => j<Any>("/api/twin"),
  advisorMeta: () => j<Any>("/api/advisor/meta"),
  advisorDefaults: (id: number | string) => j<Any>(`/api/advisor/${id}/defaults`),
  advisorRecommend: (body: unknown) => j<Any>("/api/advisor/recommend", { method: "POST", body: JSON.stringify(body) }),
  advisorDecision: (body: unknown) => j<Any>("/api/advisor/decision", { method: "POST", body: JSON.stringify(body) }),
  advisorTwinLive: (body: unknown, signal?: AbortSignal) => j<Any>("/api/advisor/twin-live", { method: "POST", body: JSON.stringify(body), signal }),
  advisorUndo: (id: number | string) => j<Any>(`/api/advisor/decision/${id}`, { method: "DELETE" }),
  advisorLog: () => j<Any>("/api/advisor/log"),
};
