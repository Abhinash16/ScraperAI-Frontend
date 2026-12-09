// Phone line settings (backend documentation/voice/voice_line_api.md).
// `numbers` is read only: Scraper AI connects them, never the dashboard.
import apiClient from "@/service/axios";

export async function getVoiceLine() {
  const { data } = await apiClient.get("/clients/voice-line");
  return data.data;
}

// Any subset of mode, hours, agentHours, language, voice, preset, ambience,
// record, callerSpeaksFirst, sendLinks, callback. null clears agentHours,
// ambience, sendLinks or callback. Returns the new state.
export async function updateVoiceLine(body) {
  const { data } = await apiClient.put("/clients/voice-line", body);
  return data.data;
}

// Test-call links: shareable links to try the phone bot from any phone.
// The url points at the voice server, not the dashboard.
export async function listTestLinks() {
  const { data } = await apiClient.get("/voice/test-links");
  return data.data || [];
}

// { label?, phone?, language?, days? (1–30), minutes? (1–300), liveActions? }
// liveActions: real bookings, requests and WhatsApp for `phone` (needs phone)
export async function createTestLink(body) {
  const { data } = await apiClient.post("/voice/test-links", body);
  return data.data;
}

// Turns the link off; a call on it ends within 30 s
export async function revokeTestLink(id) {
  await apiClient.delete(`/voice/test-links/${id}`);
}

export const TEST_LINK_STATUS = {
  active: { label: "Active", color: "green lighten-5", text: "green darken-3" },
  revoked: { label: "Turned off", color: "grey lighten-3", text: "grey darken-2" },
  expired: { label: "Expired", color: "grey lighten-3", text: "grey darken-2" },
  used_up: { label: "Minutes used up", color: "amber lighten-4", text: "amber darken-4" },
};

export function whatsappShareUrl(link) {
  const text = `Try our AI phone assistant: open this link on your phone and press Call. Earphones work best.\n${link.url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
