// Promised-time reminders: a WhatsApp customer says "contact me tomorrow" or
// "I'll pay by evening" and the bot messages them then.
// Settings: /api/clients/reminders (settings:manage)
// List: /api/reminders (chat:read), cancel: PATCH /api/reminders/:id/cancel (chat:reply)
import apiClient from "@/service/axios";

export const REMINDER_DEFAULTS = { enabled: false, sendBetween: { from: "08:00", to: "21:00" } };

export async function fetchReminderSettings() {
  const { data } = await apiClient.get("/clients/reminders");
  return data.data || REMINDER_DEFAULTS;
}

export async function saveReminderSettings(body) {
  const { data } = await apiClient.put("/clients/reminders", body);
  return data.data;
}

export async function listReminders(params) {
  const { data } = await apiClient.get("/reminders", { params });
  return data.data || { items: [], total: 0, counts: {} };
}

export async function cancelReminder(id) {
  const { data } = await apiClient.patch(`/reminders/${encodeURIComponent(id)}/cancel`);
  return data.data;
}

export const REMINDER_STATUS = {
  scheduled: { label: "Will send", color: "primary" },
  sent: { label: "Sent", color: "success" },
  skipped: { label: "Not sent: no longer needed", color: "blue-grey" },
  cancelled: { label: "Cancelled", color: "grey darken-1" },
  expired: { label: "Couldn't send", color: "amber darken-3" },
  failed: { label: "WhatsApp refused it", color: "error" },
};
export const reminderStatus = (s) => REMINDER_STATUS[s] || { label: s || "—", color: "grey" };

export const REMINDER_KINDS = {
  payment: "Payment",
  decision: "Decision",
  callback: "Call back",
  documents: "Documents",
  visit: "Visit",
  other: "Other",
};
export const kindLabel = (k) => REMINDER_KINDS[k] || k || "";

const CANCEL_REASONS = {
  replaced: "Replaced by a newer reminder",
  customer_cancelled: "The customer called it off",
  reminders_off: "Reminders were switched off",
  sales_follow_up: "A sales follow-up covered it",
  opted_out: "The customer said STOP",
};

const EXPIRE_REASONS = {
  window_closed: "WhatsApp's 24h window closed",
  beyond_window: "WhatsApp's 24h window closed",
  conversation_closed: "The conversation was closed",
  agent_took_over: "Your team took over the chat",
  escalated: "The chat was handed to your team",
  opted_out: "The customer said STOP",
};

// The reason in plain words; skipped and failed reasons are already sentences
export function reasonLabel(item) {
  const r = item?.reason;
  if (!r) return "";
  if (item.status === "cancelled") {
    if (r.startsWith("cancelled_by:")) return `Cancelled by ${r.slice("cancelled_by:".length)}`;
    return CANCEL_REASONS[r] || r;
  }
  if (item.status === "expired") return EXPIRE_REASONS[r] || r;
  return r;
}

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// "today, 6:00 pm", "tomorrow, 10:00 am", or "12 Dec, 10:00 am"
export function formatDue(value) {
  if (!value) return "—";
  const d = new Date(value);
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (sameDay(d, now)) return `today, ${time}`;
  if (sameDay(d, tomorrow)) return `tomorrow, ${time}`;
  return `${d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}, ${time}`;
}
