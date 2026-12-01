// Phone line settings (backend documentation/voice/voice_line_api.md).
// `numbers` is read only: Scraper AI connects them, never the dashboard.
import apiClient from "@/service/axios";

export async function getVoiceLine() {
  const { data } = await apiClient.get("/clients/voice-line");
  return data.data;
}

// Any subset of mode, hours, agentHours, language, voice, preset, ambience,
// record. null clears agentHours or ambience. Returns the new state.
export async function updateVoiceLine(body) {
  const { data } = await apiClient.put("/clients/voice-line", body);
  return data.data;
}
