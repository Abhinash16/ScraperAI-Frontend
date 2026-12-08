// Dashboard assistant (backend documentation/api/assistant.md).
// Each conversation belongs to the user who started it.
import Vue from "vue";
import apiClient from "@/service/axios";

export const ASSISTANT_PERMISSIONS = ["settings:manage", "knowledge:read", "chat:read", "analytics:view"];

export const STARTERS = [
  { text: "Is anything wrong with my account?", send: true },
  { text: "What does the bot know about ", label: "What does the bot know about …?" },
  { text: "Why did the bot say ", label: "Why did the bot say … to a customer?" },
  { text: "How did the bot do this week?", send: true },
];

// Shared open state, so any screen can open the panel (AppShell mounts it)
export const assistantPanel = Vue.observable({ open: false, ask: "", askId: 0 });

export function openAssistant(question = "") {
  assistantPanel.ask = question;
  assistantPanel.askId += 1;
  assistantPanel.open = true;
}

export async function startConversation() {
  const { data } = await apiClient.post("/assistant/sessions");
  return data.data;
}

export async function listConversations() {
  const { data } = await apiClient.get("/assistant/sessions");
  return data.data || [];
}

export async function getConversation(id) {
  const { data } = await apiClient.get(`/assistant/sessions/${encodeURIComponent(id)}`);
  return data.data;
}

export async function deleteConversation(id) {
  await apiClient.delete(`/assistant/sessions/${encodeURIComponent(id)}`);
}

// Answered in the same request (up to a minute): { reply, steps }
export async function ask(id, text) {
  const { data } = await apiClient.post(
    `/assistant/sessions/${encodeURIComponent(id)}/messages`,
    { text },
    { timeout: 75000 }
  );
  return data.data;
}

// Plain-text reply → blocks of paragraphs and "- " / "1." lists
export function replyBlocks(text) {
  const blocks = [];
  for (const raw of String(text || "").split("\n")) {
    const line = raw.trim();
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    const type = bullet ? "ul" : numbered ? "ol" : "p";
    const last = blocks[blocks.length - 1];
    if (!line) {
      // A blank line ends a paragraph; lists carry on so numbering holds
      if (last && last.type === "p") last.closed = true;
      continue;
    }
    if (type === "p") {
      if (last && last.type === "p" && !last.closed) last.lines.push(line);
      else blocks.push({ type, lines: [line] });
    } else {
      const item = (bullet || numbered)[1];
      if (last && last.type === type && !last.closed) last.lines.push(item);
      else blocks.push({ type, lines: [item] });
    }
  }
  return blocks;
}

// Proposals (Track G3): the assistant suggests a change, the user applies it.
// Apply/discard return { data: proposal }; errors may carry the failed proposal.
export async function applyProposal(id) {
  const { data } = await apiClient.post(`/assistant/proposals/${encodeURIComponent(id)}/apply`);
  return data.data;
}

export async function discardProposal(id) {
  const { data } = await apiClient.post(`/assistant/proposals/${encodeURIComponent(id)}/discard`);
  return data.data;
}

// settings:manage: everything the assistant changed, newest first, with appliedBy
export async function listAssistantChanges(limit = 50) {
  const { data } = await apiClient.get("/assistant/changes", { params: { limit } });
  return data.data || [];
}

// A change's before/after value as short text (null is handled by the caller)
export function formatValue(value) {
  if (value === true) return "On";
  if (value === false) return "Off";
  if (Array.isArray(value)) return value.length ? value.map(formatValue).join(", ") : "none";
  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(([k, v]) => `${k}: ${v === null ? "—" : formatValue(v)}`)
      .join(", ");
  }
  return value === "" ? "empty" : String(value);
}
