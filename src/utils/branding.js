// The company's own look: name, logo, icon, favicon, colours and fonts
// (backend documentation/api/branding.md). Applied over styles/tokens.css
// with one <style> element, Vuetify's theme, the favicon and the tab title.
//
// What applies depends on the page:
//   /dashboard…            the signed-in company (or a preview while editing)
//   sign-in, join, reset   the company of that sign-in address or invite
//   everything else        scraperAI
import Vue from "vue";
import apiClient from "@/service/axios";
import { contrast, headingFrom, isHex, mix, palette, toHex, toRgb } from "@/utils/brandColors";

export const PRODUCT_NAME = "scraperAI";
export const BRANDING_ROUTE = "/dashboard/branding";

/* ---------- fonts ---------- */

const SANS = "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif";
const sans = (family) => `"${family}", ${SANS}`;

// Bundled, and downloaded only when a company uses them. Same ids as the
// backend's FONTS (services/branding/brandingService.js).
export const FONTS = [
  { id: "dm-sans", name: "DM Sans", stack: sans("DM Sans Variable"), load: () => Promise.resolve() },
  { id: "inter", name: "Inter", stack: sans("Inter Variable"), load: () => import("@fontsource-variable/inter/index.css") },
  { id: "manrope", name: "Manrope", stack: sans("Manrope Variable"), load: () => import("@fontsource-variable/manrope/index.css") },
  { id: "plus-jakarta-sans", name: "Plus Jakarta Sans", stack: sans("Plus Jakarta Sans Variable"), load: () => import("@fontsource-variable/plus-jakarta-sans/index.css") },
  { id: "figtree", name: "Figtree", stack: sans("Figtree Variable"), load: () => import("@fontsource-variable/figtree/index.css") },
  { id: "open-sans", name: "Open Sans", stack: sans("Open Sans Variable"), load: () => import("@fontsource-variable/open-sans/index.css") },
  { id: "nunito", name: "Nunito", stack: sans("Nunito Variable"), load: () => import("@fontsource-variable/nunito/index.css") },
  { id: "roboto", name: "Roboto", stack: sans("Roboto Variable"), load: () => import("@fontsource-variable/roboto/index.css") },
  {
    id: "poppins",
    name: "Poppins",
    stack: sans("Poppins"),
    load: () => Promise.all([import("@fontsource/poppins/400.css"), import("@fontsource/poppins/500.css")]),
  },
  { id: "montserrat", name: "Montserrat", stack: sans("Montserrat Variable"), load: () => import("@fontsource-variable/montserrat/index.css") },
  { id: "lora", name: "Lora", stack: '"Lora Variable", ui-serif, Georgia, serif', load: () => import("@fontsource-variable/lora/index.css") },
];
export const DEFAULT_FONTS = { body: "dm-sans", heading: "montserrat" };
export const fontOf = (id) => FONTS.find((f) => f.id === id) || null;

/* ---------- state ---------- */

const IMAGES = ["logo", "logoDark", "icon", "favicon"];

export function emptyBrand() {
  return {
    name: null,
    slug: null,
    companyName: "",
    colors: { primary: null, heading: null },
    fonts: { body: null, heading: null },
    images: { logo: null, logoDark: null, icon: null, favicon: null },
  };
}

// Whatever came from the server or storage, in the full shape
export function normalizeBrand(raw) {
  const brand = emptyBrand();
  if (!raw || typeof raw !== "object") return brand;
  brand.name = raw.name || null;
  brand.slug = raw.slug || null;
  brand.companyName = raw.companyName || "";
  ["primary", "heading"].forEach((k) => {
    if (isHex(raw.colors?.[k])) brand.colors[k] = raw.colors[k].toLowerCase();
  });
  ["body", "heading"].forEach((k) => {
    if (fontOf(raw.fonts?.[k])) brand.fonts[k] = raw.fonts[k];
  });
  IMAGES.forEach((k) => {
    if (typeof raw.images?.[k] === "string") brand.images[k] = raw.images[k];
  });
  return brand;
}

const state = Vue.observable({
  path: typeof window !== "undefined" ? window.location.pathname : "/",
  company: null, // the signed-in company's look
  visitor: null, // sign-in and join pages
  preview: null, // unsaved changes on the Branding page
});

const VISITOR_PATHS = ["/login", "/join", "/forgot-password", "/reset-password"];

export function activeBrand() {
  if (state.path.startsWith("/dashboard")) return state.preview || state.company;
  return VISITOR_PATHS.includes(state.path) ? state.visitor : null;
}

export const setPreview = (brand) => {
  state.preview = brand;
};

// "/api/branding/images/…" → the API's own address; previews are blob: URLs
export function assetUrl(value) {
  if (!value) return null;
  if (/^(blob:|data:image\/|https?:)/.test(value)) return value;
  try {
    return new URL(value, process.env.VUE_APP_API_BASE_URL || window.location.origin).href;
  } catch {
    return null;
  }
}

/* ---------- remembered, so pages don't flash scraperAI's look first ---------- */

const COMPANY_KEY = "brand-company"; // { clientId, brand }
const VISITOR_KEY = "brand-login"; // { slug, brand }: the last sign-in page used here

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || null;
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    // storage unavailable: the look loads a moment later instead
  }
}

function tokenClientId() {
  try {
    const part = localStorage.getItem("user-token").split(".")[1];
    return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))).clientId || null;
  } catch {
    return null;
  }
}

function useRemembered() {
  const clientId = tokenClientId();
  const saved = read(COMPANY_KEY);
  state.company = clientId && saved?.clientId === clientId ? normalizeBrand(saved.brand) : null;
}

export function setCompanyBrand(raw) {
  const clientId = tokenClientId();
  if (!clientId) return;
  const brand = normalizeBrand(raw);
  state.company = brand;
  write(COMPANY_KEY, { clientId, brand });
  // Its sign-in page is the one to show here after signing out
  if (brand.slug) rememberLogin(brand);
  else write(VISITOR_KEY, null);
}

function rememberLogin(brand) {
  write(VISITOR_KEY, { slug: brand.slug, brand });
}

export const setVisitorBrand = (raw) => {
  state.visitor = raw ? normalizeBrand(raw) : null;
};

// The sign-in page: ?org=<address>, else the last one used in this browser
export async function loadLoginBrand(org) {
  const saved = read(VISITOR_KEY);
  const slug = String(org || saved?.slug || "").toLowerCase();
  if (!slug) return setVisitorBrand(null);
  if (saved?.slug === slug) setVisitorBrand(saved.brand);
  try {
    const { data } = await apiClient.get(`/branding/${encodeURIComponent(slug)}`);
    setVisitorBrand(data.data);
    rememberLogin(normalizeBrand(data.data));
  } catch (err) {
    if (err?.response?.status !== 404) return;
    setVisitorBrand(null);
    if (saved?.slug === slug) write(VISITOR_KEY, null);
  }
}

export function forgetLoginBrand() {
  write(VISITOR_KEY, null);
  setVisitorBrand(null);
}

// After signing out, or into another company
export function clearCompanyBrand() {
  state.company = null;
  state.preview = null;
  write(COMPANY_KEY, null);
}

/* ---------- applying ---------- */

// Accent for charts and other colours set in code
const DEFAULT_ACCENT = { light: "#3B6FDF", dark: "#8FB0F5" };
export function accentColor(dark) {
  const hex = activeBrand()?.colors.primary;
  if (!hex) return dark ? DEFAULT_ACCENT.dark : DEFAULT_ACCENT.light;
  const p = palette(hex);
  return dark ? p.primaryDark : p.primary;
}

const rules = (vars) =>
  Object.entries(vars)
    .map(([k, v]) => `${k}:${v};`)
    .join("");

// Every value here is a checked hex colour or one of our own font stacks
function css(brand) {
  if (!brand) return "";
  const light = {};
  const dark = {};
  if (brand.colors.primary) {
    const p = palette(brand.colors.primary);
    Object.assign(light, p.light);
    Object.assign(dark, p.dark);
  }
  const heading = brand.colors.heading || (brand.colors.primary && headingFrom(brand.colors.primary));
  if (heading) {
    // Titles sit on white: darken a colour that couldn't be read there
    let c = toRgb(heading);
    for (let i = 0; i < 60 && contrast(c, [255, 255, 255]) < 4.5; i++) c = mix(c, 0, 0.05);
    light["--heading"] = toHex(c);
    light["--brand-heading"] = toHex(c);
  }
  const body = fontOf(brand.fonts.body);
  const display = fontOf(brand.fonts.heading);
  if (body) light["--font-sans"] = body.stack;
  if (display) light["--font-display"] = display.stack;
  // Doubled selectors: they win over tokens.css whatever loads last
  return `:root:root{${rules(light)}}.theme--dark.theme--dark{${rules(dark)}}`;
}

function applyFavicon(brand) {
  const icon = assetUrl(brand?.images.favicon || brand?.images.icon);
  document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((el) => {
    if (!el.dataset.original) el.dataset.original = el.getAttribute("href");
    const touch = el.rel === "apple-touch-icon";
    const href = (touch && assetUrl(brand?.images.icon)) || icon || el.dataset.original;
    if (el.getAttribute("href") !== href) el.setAttribute("href", href);
  });
}

let vuetifyTheme = null;
let defaults = null;
let styleEl = null;

function apply() {
  const brand = activeBrand();
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "company-brand";
    document.head.appendChild(styleEl);
  }
  const text = css(brand);
  if (styleEl.textContent !== text) styleEl.textContent = text;

  if (brand) {
    [brand.fonts.body, brand.fonts.heading].forEach((id) => {
      const font = fontOf(id);
      if (font) font.load().catch(() => {}); // the fallback font stays
    });
  }

  if (vuetifyTheme) {
    const { light, dark } = vuetifyTheme.themes;
    const primary = brand?.colors.primary ? palette(brand.colors.primary) : null;
    light.primary = light.accent = primary ? primary.primary : defaults.light;
    dark.primary = dark.accent = primary ? primary.primaryDark : defaults.dark;
  }

  applyFavicon(brand);
  document.title = brand?.name || PRODUCT_NAME;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    if (!meta.dataset.original) meta.dataset.original = meta.content;
    meta.content = brand?.colors.primary || meta.dataset.original;
  }
}

// Once, before the first paint (main.js)
export function initBranding(theme) {
  vuetifyTheme = theme;
  defaults = { light: theme.themes.light.primary, dark: theme.themes.dark.primary };
  useRemembered();
  new Vue({
    computed: { brand: () => activeBrand() },
    watch: { brand: { deep: true, immediate: true, handler: apply } },
  });
}

// On every route change (App.vue). Signing in or switching changes the token.
export function setBrandPath(path) {
  if (path.startsWith("/dashboard") && !state.path.startsWith("/dashboard")) useRemembered();
  state.path = path;
}

/* ---------- API (settings:manage) ---------- */

const settings = (request) => request.then(({ data }) => data.data);

export const getBranding = () => settings(apiClient.get("/clients/branding"));
export const saveBranding = (body) => settings(apiClient.put("/clients/branding", body));
export const resetBranding = () => settings(apiClient.delete("/clients/branding"));
export const removeBrandImage = (kind) => settings(apiClient.delete(`/clients/branding/images/${kind}`));
export function uploadBrandImage(kind, blob) {
  const form = new FormData();
  form.append("file", blob, `${kind}.png`);
  return settings(apiClient.post(`/clients/branding/images/${kind}`, form));
}
