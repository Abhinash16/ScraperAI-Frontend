// Light / dark mode for the dashboard.
//
// The viewer picks Light, Dark or System (follows the OS). The choice is a
// per-browser convenience kept in localStorage; storage may be unavailable, so
// every read and write is guarded and the default is Light. Public pages
// (landing, sign-in, sign-up) always stay light.
import Vue from "vue";
import { accentColor } from "@/utils/branding";

const KEY = "theme";
export const THEME_PREFS = ["light", "dark", "system"];

const media =
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

function readPref() {
  try {
    const value = localStorage.getItem(KEY);
    return THEME_PREFS.includes(value) ? value : "light";
  } catch {
    return "light";
  }
}

export const themeState = Vue.observable({
  pref: readPref(),
  systemDark: !!(media && media.matches),
});

if (media) {
  const onChange = (e) => {
    themeState.systemDark = e.matches;
  };
  if (media.addEventListener) media.addEventListener("change", onChange);
  else if (media.addListener) media.addListener(onChange);
}

export function setThemePref(pref) {
  if (!THEME_PREFS.includes(pref)) return;
  themeState.pref = pref;
  try {
    localStorage.setItem(KEY, pref);
  } catch {
    // storage unavailable: the choice lasts until reload
  }
}

export const prefersDark = () =>
  themeState.pref === "dark" || (themeState.pref === "system" && themeState.systemDark);

// Pages outside the signed-in app keep their light design
const PUBLIC_PATHS = ["/", "/login", "/signup"];
export const isAppPath = (path) => !PUBLIC_PATHS.includes(path || "/");

// Applies the theme to Vuetify, native controls (date pickers, scrollbars)
// and charts created from now on.
export function applyTheme(theme, path) {
  const dark = isAppPath(path) && prefersDark();
  theme.dark = dark;
  if (typeof document !== "undefined") {
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }
  if (typeof window !== "undefined") {
    // Thin lines, accent for the main series, greys for the rest, no grid clutter
    const prev = window.Apex || {};
    window.Apex = {
      ...prev,
      theme: { mode: dark ? "dark" : "light" },
      colors: dark
        ? [accentColor(true), "#858585", "#5C6370", "#B5B8BF", "#3A4250"]
        : [accentColor(false), "#9AA3B2", "#6B7079", "#C3CCD9", "#152443"],
      chart: {
        ...(prev.chart || {}),
        background: "transparent",
        fontFamily: "inherit",
        foreColor: dark ? "#8A8A8A" : "#6B7079",
        toolbar: { show: false },
      },
      stroke: { width: 2, curve: "smooth" },
      grid: {
        borderColor: dark ? "#1F1F1F" : "#EAE9E9",
        strokeDashArray: 3,
        xaxis: { lines: { show: false } },
      },
      dataLabels: { enabled: false },
      tooltip: { theme: dark ? "dark" : "light" },
    };
  }
  return dark;
}
