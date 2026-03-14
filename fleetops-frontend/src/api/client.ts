export const API = (import.meta.env.VITE_API_URL || "http://localhost:3000") + "/api";
export const WS_BASE = API.replace(/^http/, "ws").replace("/api", "");

export const getToken = () => localStorage.getItem("fleet_token");

export async function api<T = any>(method: string, path: string, body?: any): Promise<T> {
  const r = await fetch(`${API}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || r.statusText);
  return data;
}
