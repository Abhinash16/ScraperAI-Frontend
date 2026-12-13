// Where the bot's alerts go: email and/or Slack, per kind
// (backend documentation/api/notifications.md). All routes need settings:manage.
import apiClient from "@/service/axios";

export const ALERTS_ROUTE = "/dashboard/alerts";
export const MAX_ALERT_EMAILS = 5;
export const SLACK_WEBHOOK_RE = /^https:\/\/hooks\.slack\.com\/services\/\S+$/;

// { emails, defaultEmail, slack: { connected, channel, webhook (masked),
//   connectedAt, lastSentAt, lastError, lastErrorAt },
//   kinds: [{ key, label, description, email, slack, emails, emailFollowsBotProfile? }] }
export async function getNotifications() {
  const { data } = await apiClient.get("/clients/notifications");
  return data.data;
}

// Send only what changed: { emails?, slack?: { webhookUrl, channel } | { channel } | null,
// kinds?: { <key>: { email?, slack?, emails? } } }. Returns the same shape as GET.
export async function updateNotifications(body) {
  const { data } = await apiClient.put("/clients/notifications", body);
  return data.data;
}

// { webhookUrl } tries an unsaved webhook; no argument tests the saved one.
// → { ok, error? }. 429 within 5 s of the last test, 409 when nothing is saved.
export async function testSlack(webhookUrl) {
  const { data } = await apiClient.post(
    "/clients/notifications/slack/test",
    webhookUrl ? { webhookUrl } : {},
  );
  return data.data;
}
