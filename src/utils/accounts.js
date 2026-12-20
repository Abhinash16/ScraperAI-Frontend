// Signing in and moving between accounts. One email can be on several
// companies' teams; the backend then asks which account to open.
import apiClient, { setAuthToken } from "@/service/axios";

// Keeps the token of a normal login response ({ token, data }).
export function storeLogin(token) {
  setAuthToken(token);
  localStorage.setItem("user-token", token);
}

// A login answer that lists accounts to choose from instead of a token:
// { choose: true, selectionToken, accounts: [{ userId, clientName, role, name }] }
export function isChooseResponse(body) {
  return !!body && body.choose === true && Array.isArray(body.accounts);
}

// The accounts this sign-in can switch between (includes the current one).
export async function loadMyAccounts() {
  const { data } = await apiClient.get("/clients/accounts");
  return Array.isArray(data.data) ? data.data : [];
}

// Switches to another account and reloads the whole page, so nothing from the
// previous company stays in memory (cached permissions, lists, sockets).
export async function switchAccount(userId) {
  const { data } = await apiClient.post("/clients/accounts/switch", { userId });
  storeLogin(data.token);
  window.location.assign("/dashboard");
}

// "owner" → "Owner"
export function roleLabel(role) {
  const r = typeof role === "string" ? role : role?.name || "";
  return r ? r.charAt(0).toUpperCase() + r.slice(1).replace(/_/g, " ") : "";
}
