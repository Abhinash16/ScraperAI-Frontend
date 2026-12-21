import apiClient from "@/service/axios";

// Sandbox chat API (/api/sandbox). Needs the settings:manage permission.

const BASE = "/sandbox/sessions";
const STORAGE_KEY = "sandbox-session-id";

// platform: "whatsapp" | "web" | "email"; phone: digits with country code, optional.
// Resolves to { sessionId, platform, phone, createdAt }.
// productData: "live" (default) or "draft" (the product sheet being checked)
// knowledgeMode: "live" (default) or "staging" (a setup's new knowledge)
export async function createSandboxSession({ platform, phone, knowledgeMode, productData }) {
  const body = { platform };
  if (phone) body.phone = phone;
  if (knowledgeMode) body.knowledgeMode = knowledgeMode;
  if (productData) body.productData = productData;
  const { data } = await apiClient.post(BASE, body);
  return data.data;
}

// Resolves to { session, messages: [{ sender, text, at, source? }] }.
export async function getSandboxSession(sessionId) {
  const { data } = await apiClient.get(`${BASE}/${sessionId}`);
  return data.data;
}

// Resolves to { reply, source, latencyMs, trace, productData }. Takes 1–10 s.
export async function sendSandboxMessage(sessionId, message, bypassCache) {
  const { data } = await apiClient.post(`${BASE}/${sessionId}/messages`, {
    message,
    bypassCache: !!bypassCache,
  });
  return data.data;
}

export async function deleteSandboxSession(sessionId) {
  await apiClient.delete(`${BASE}/${sessionId}`);
}

// The session id lives in sessionStorage so a refresh reloads the chat.
export function getStoredSessionId() {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function storeSessionId(sessionId) {
  try {
    if (sessionId) sessionStorage.setItem(STORAGE_KEY, sessionId);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage unavailable (private mode); the session just won't survive a refresh
  }
}

// The client's products, for the test-sheet choice and suggested questions.
// Null when they can't be loaded: the sandbox works without them.
export async function loadProducts() {
  try {
    const { data } = await apiClient.get("/products");
    return data.data;
  } catch {
    return null;
  }
}
