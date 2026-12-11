import apiClient from "@/service/axios";
import { productModeInfo } from "@/utils/productModes";

// Live reply traces (/api/traces), kept by the backend for 30 days.
export const TRACES_API = "/traces";

export async function fetchTrace(id) {
  const { data } = await apiClient.get(`${TRACES_API}/${id}`);
  return data.data;
}

export const PLATFORMS = { web: "Website", whatsapp: "WhatsApp", email: "Email" };

export const STATUS = {
  ok: { label: "Answered", color: "success" },
  error: { label: "Error", color: "error" },
  handoff: { label: "Handed off", color: "warning" },
  escalated: { label: "Escalated", color: "deep-purple" },
  media: { label: "Media", color: "grey" },
};
export const statusInfo = (s) => STATUS[s] || { label: s || "Unknown", color: "grey" };

// One-line explanations for replies that didn't come from an AI answer
export const SOURCE_NOTES = {
  cache: "Answered from a saved answer (24h).",
  greeting: "Answered with the greeting.",
  small_talk: "Small talk, answered without searching your knowledge.",
  not_customer: "Not a customer (a job application, pitch, marketing or notification email), so the bot didn't reply.",
  handoff: "AI reply limit reached; handoff message sent.",
  escalated: "Chat is with your team.",
  media: "The customer sent media, so there was no AI answer.",
  failed: "The reply could not be completed. See the error above.",
  followup: "A follow-up the bot sent on its own after the customer went quiet.",
  after_payment: "Sent when the customer's payment came in, for a request that waited for it.",
};

// "25 min", "2 h 10 min"
export function formatDuration(from, to) {
  const min = Math.max(1, Math.round((new Date(to) - new Date(from)) / 60000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
}

export const productLookupLabel = (mode) => (mode ? productModeInfo(mode).label : "");

export function formatSeconds(ms) {
  return typeof ms === "number" ? `${(ms / 1000).toFixed(1)}s` : "—";
}

// Estimates from list prices: small amounts need more decimals
export function formatCost(usd) {
  if (typeof usd !== "number") return "—";
  return `≈$${usd < 0.01 ? usd.toFixed(4) : usd.toFixed(2)}`;
}
