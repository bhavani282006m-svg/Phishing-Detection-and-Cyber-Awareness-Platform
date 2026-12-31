import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const method = String(config.method || "get").toLowerCase();
  if (["post", "put", "patch", "delete"].includes(method) && typeof document !== "undefined") {
    const cookie = document.cookie.split("; ").find((item) => item.startsWith("phishguard_csrf="));
    if (cookie) {
      config.headers = config.headers || {};
      config.headers["X-CSRF-Token"] = cookie.slice("phishguard_csrf=".length);
    }
  }
  return config;
});

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error?.response) return "Could not reach PhishGuard. Check that the backend is running and try again.";
  return error.response.data?.message || error.response.data?.error || fallback;
}

export function normalizeScan(scan = {}) {
  const raw = scan.result || scan.analysis || scan;
  const category = raw.category || scan.category;
  const categoryLabel = category === "phishing" ? "High risk" : category === "suspicious" ? "Suspicious" : category === "safe" ? "Safe indicators found" : null;
  const label = raw.verdict || raw.status || raw.riskLevel || scan.verdict || scan.status || categoryLabel || "Review";
  const score = Number(raw.riskScore ?? raw.score ?? scan.riskScore ?? scan.score ?? 0);
  return {
    ...scan,
    result: raw,
    verdict: String(label),
    score: Math.max(0, Math.min(100, Number.isFinite(score) ? score : 0)),
    flags: raw.flags || raw.indicators || raw.reasons || scan.flags || [],
    summary: raw.summary || raw.explanation || scan.summary || "Review the indicators below and verify the source independently.",
  };
}

export const isRisky = (verdict) => /phish|malicious|high|suspicious|danger/i.test(verdict || "");
