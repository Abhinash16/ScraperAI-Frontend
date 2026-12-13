// Where the bot's alerts go: email and/or Slack, per kind
// (backend documentation/api/notifications.md). All routes need settings:manage.
import apiClient from "@/service/axios";

export const ALERTS_ROUTE = "/dashboard/alerts";
export const MAX_ALERT_EMAILS = 5;
export const SLACK_WEBHOOK_RE = /^https:\/\/hooks\.slack\.com\/services\/\S+$/;

// { emails, defaultEmail, maxSlackChannels,
//   slackChannels: [{ id, name, webhook (masked), connectedAt, lastSentAt, lastError, lastErrorAt }],
//   kinds: [{ key, label, description, email, slack, slackChannel, emails, emailFollowsBotProfile? }] }
// kinds[].slackChannel: the channel id it goes to (its own, else the first; null = none connected).
// `slack` (the first channel) is still sent for old screens: use slackChannels.
export async function getNotifications() {
  const { data } = await apiClient.get("/clients/notifications");
  return data.data;
}

// Send only what changed: { emails?, kinds?: { <key>: { email?, slack?, slackChannel?, emails? } } }.
// slackChannel: a channel id, or null (back to the first). Returns the same shape as GET.
export async function updateNotifications(body) {
  const { data } = await apiClient.put("/clients/notifications", body);
  return data.data;
}

// Tries a webhook that isn't saved yet → { ok, error? }. 429 within 5 s of the last test.
export async function testSlack(webhookUrl) {
  const { data } = await apiClient.post(
    "/clients/notifications/slack/test",
    webhookUrl ? { webhookUrl } : {},
  );
  return data.data;
}

// --- Slack channels (several; each kind picks one) ---
// Each returns the settings (GET's shape); add also returns addedChannel (the new id).

// { webhookUrl, name }, both required. 409 at maxSlackChannels, 400 for a duplicate webhook.
export async function addSlackChannel(body) {
  const { data } = await apiClient.post("/clients/notifications/slack-channels", body);
  return data.data;
}

// { name?, webhookUrl? }: rename, or replace the webhook (clears its error)
export async function updateSlackChannel(id, body) {
  const { data } = await apiClient.patch(`/clients/notifications/slack-channels/${id}`, body);
  return data.data;
}

// While other channels remain, kinds that went to it come back with slack: false
export async function removeSlackChannel(id) {
  const { data } = await apiClient.delete(`/clients/notifications/slack-channels/${id}`);
  return data.data;
}

// → { ok, error? }. 429 within 5 s of the last test, 404 for an unknown id.
export async function testSlackChannel(id) {
  const { data } = await apiClient.post(`/clients/notifications/slack-channels/${id}/test`);
  return data.data;
}
