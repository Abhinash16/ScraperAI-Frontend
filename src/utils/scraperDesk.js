// scraperDesk connection (backend documentation/integrations/scraperdesk.md).
// The key is never sent back: GET returns apiKey "••••••••" when one is saved.
import apiClient from "@/service/axios";

export const DESK_URL = "https://desk.on-track.in";
export const MASKED_KEY = "••••••••";
export const SCRAPERDESK_ROUTE = "/dashboard/scraperdesk";

export const DESK_CHANNELS = [
  { value: "whatsapp", label: "WhatsApp", icon: "$whatsapp" },
  {
    value: "voice",
    label: "Phone calls",
    icon: "$phone",
    note: "Calls to your own number are coming soon. Test calls never raise real SRs.",
  },
  {
    value: "web",
    label: "Website chat",
    icon: "$globe",
    note: "Needs a verified, signed-in phone.",
  },
];

// Actions written by the connection can't be edited or deleted on the Actions page
export const isDeskManaged = (action) => action?.managedBy === "scraperdesk";

export async function getDeskSettings() {
  const { data } = await apiClient.get("/clients/scraperdesk");
  return data.data;
}

// { url?, apiKey? }; left out = the saved ones. Saves nothing, always 200:
// { ok, message, org, keyName, funnels, missingScopes }
export async function checkDesk(body) {
  const { data } = await apiClient.post("/clients/scraperdesk/check", body);
  return data.data;
}

// Any subset of enabled, url, apiKey, channels, raiseFromChat, handoff.
// apiKey: a new key, MASKED_KEY (keep) or "" (disconnect).
// Returns { data, check }. A failed check while switching on is a 400 with
// { message, check }: nothing is saved.
export async function updateDeskSettings(body) {
  const { data } = await apiClient.put("/clients/scraperdesk", body);
  return { settings: data.data, check: data.check || null };
}
