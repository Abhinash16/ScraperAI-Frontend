// Email channel (backend documentation/api/email-channel.md). The client
// forwards their support inbox to forwardingAddress and the bot answers
// customers' emails in the same thread.
import apiClient from "@/service/axios";

export const EMAIL_ROUTE = "/dashboard/email";

export const ACCOUNT_DETAILS_MAX = 5;
export const ACCOUNT_DETAIL_MAX = 40;
export const PROOF_FIELDS_MAX = 10;
export const PROOF_FIELD_PATTERN = /^[A-Za-z0-9_]+$/;
export const IGNORE_SENDERS_MAX = 20;
// A whole address, or a domain (subdomains included; a leading @ is dropped)
export const SENDER_PATTERN = /^([^\s@]+@)?[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
export const normalizeSender = (v) => String(v || "").trim().replace(/^@/, "").toLowerCase();
export const DEFAULT_ACCOUNT_DETAILS = ["booking ID"];

// The first read creates the forwarding address
export async function getEmailChannel() {
  const { data } = await apiClient.get("/clients/email-channel");
  return data.data;
}

// Any of { enabled, supportAddress, fromName, copyRepliesTo, ignoreSenders,
// accountDetails, proofFields }: only the fields sent change. 400 { message } is written for
// clients; 409 when email isn't available on the server.
export async function updateEmailChannel(body) {
  const { data } = await apiClient.put("/clients/email-channel", body);
  return data.data;
}

// Gmail's confirmation link, only when it's a real https link
export function safeLink(link) {
  try {
    const url = new URL(String(link || ""));
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

// "just now", "5 minutes ago", "3 hours ago", "2 days ago"
export function timeAgo(value) {
  const ms = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(ms)) return "";
  const min = Math.floor(ms / 60000);
  if (min < 1) return "just now";
  const unit = (n, word) => `${n} ${word}${n === 1 ? "" : "s"} ago`;
  if (min < 60) return unit(min, "minute");
  const h = Math.floor(min / 60);
  if (h < 24) return unit(h, "hour");
  return unit(Math.floor(h / 24), "day");
}
