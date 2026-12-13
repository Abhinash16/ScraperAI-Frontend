// Account health, the "account doctor" (backend documentation/api/account-health.md).
// Findings come sorted and filtered to the user's permissions.
import apiClient from "@/service/axios";

export const HEALTH_PERMISSIONS = ["settings:manage", "knowledge:read", "analytics:view"];

export const SEVERITY = {
  problem: { label: "Problem", color: "error" },
  warning: { label: "Warning", color: "amber darken-3" },
  tip: { label: "Tip", color: "info" },
};

// The backend's `link` page keys → dashboard routes
const LINKS = {
  "bot-profile": "/dashboard/bot-profile",
  "alert-contacts": "/dashboard/integration?section=webhooks&tab=escalate",
  knowledge: "/dashboard/knowledge",
  "knowledge-issues": "/dashboard/knowledge/issues",
  "knowledge-gaps": "/dashboard/knowledge-gap",
  integrations: "/dashboard/integration?section=api-config",
  webhooks: "/dashboard/integration?section=webhooks",
  scraperdesk: "/dashboard/scraperdesk",
  whatsapp: "/dashboard/integration?section=tellephant",
  "phone-line": "/dashboard/phone-line",
  "bot-health": "/dashboard/bot-health",
  quality: "/dashboard/quality",
  actions: "/dashboard/actions",
  widget: "/dashboard/integration?section=widget",
  "email-channel": "/dashboard/email",
  notifications: "/dashboard/alerts",
};

export function linkFor(key) {
  return LINKS[key] || null;
}

export async function getAccountHealth() {
  const { data } = await apiClient.get("/account-health");
  return data.data;
}

// Runs the checks now; 429 if run within the last minute
export async function checkAccountHealth() {
  const { data } = await apiClient.post("/account-health/check");
  return data.data;
}

// Tips only; returns the finding with dismissed: true
export async function dismissFinding(id) {
  const { data } = await apiClient.post(`/account-health/findings/${encodeURIComponent(id)}/dismiss`);
  return data.data;
}

export function timeAgo(value) {
  if (!value) return "";
  const mins = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}
