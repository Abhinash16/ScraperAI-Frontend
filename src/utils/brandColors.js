// The shades the dashboard needs from one brand colour, for light and dark
// (same idea as scraperDesk's services/color.js). Whatever colour a company
// picks, text and buttons in it keep at least 4.5:1 contrast (WCAG AA):
// too-light colours are darkened in light mode, too-dark ones lightened in
// dark mode.

export const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v || "");

export const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export const toHex = (rgb) =>
  `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;

// amount 0..1 towards `target` (255 = white, 0 = black)
export const mix = (rgb, target, amount) => rgb.map((c) => c + (target - c) * amount);

export function luminance(rgb) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const WHITE = [255, 255, 255];
const DARK_SURFACE = [15, 15, 15]; // --surface in dark (styles/tokens.css)

// Darkened until it reads on white and on its own soft tint
function lightAccent(rgb) {
  let c = rgb;
  for (let i = 0; i < 60 && contrast(c, mix(c, 255, 0.91)) < 4.5; i++) c = mix(c, 0, 0.05);
  return c;
}

function darkAccent(rgb) {
  let c = rgb;
  for (let i = 0; i < 60 && contrast(c, DARK_SURFACE) < 6.5; i++) c = mix(c, 255, 0.07);
  return c;
}

// The same hue, dark enough for page titles
export function headingFrom(hex) {
  let c = toRgb(hex);
  for (let i = 0; i < 60 && contrast(c, WHITE) < 13; i++) c = mix(c, 0, 0.06);
  return toHex(c);
}

export function palette(hex) {
  const base = toRgb(hex);
  const light = lightAccent(base);
  const dark = darkAccent(base);
  const rgb = (c) => c.map(Math.round).join(", ");
  return {
    // The colour was changed to keep text readable
    adjusted: toHex(light) !== hex.toLowerCase(),
    primary: toHex(light),
    primaryDark: toHex(dark),
    light: {
      "--accent": toHex(light),
      "--accent-hover": toHex(mix(light, 0, 0.14)),
      "--accent-fill": toHex(light),
      "--accent-contrast": "#ffffff",
      "--accent-soft": toHex(mix(light, 255, 0.91)),
      "--accent-tint": toHex(mix(light, 255, 0.72)),
      "--accent-rgb": rgb(light),
      "--accent-mid": toHex(mix(light, 255, 0.35)),
      // tokens.css greys lean blue; plain ones go with any colour
      "--surface-2": "#f1f1f3",
      "--glass": "rgba(244, 244, 246, 0.72)",
      "--border-strong": "#cbccd1",
      "--border-chip": "#c4c5cb",
      "--ds-primary": toHex(light),
      "--ds-sky-haze": toHex(mix(light, 255, 0.7)),
      // Sign-in pages (pages/auth/auth.css)
      "--brand-primary": toHex(light),
      "--brand-primary-hover": toHex(mix(light, 0, 0.14)),
      "--brand-sky": toHex(mix(light, 255, 0.7)),
      "--brand-sky-soft": toHex(mix(light, 255, 0.8)),
      "--brand-sky-top": toHex(mix(light, 255, 0.84)),
      "--brand-sky-mid": toHex(mix(light, 255, 0.92)),
      "--brand-pill": "rgba(255, 255, 255, 0.6)",
      "--brand-pill-border": "#cbccd1",
      "--brand-glass": `rgba(${rgb(mix(light, 255, 0.93))}, 0.72)`,
    },
    dark: {
      "--accent": toHex(dark),
      "--accent-hover": toHex(mix(dark, 255, 0.2)),
      "--accent-fill": toHex(dark),
      "--accent-contrast": "#0a0a0a",
      "--accent-soft": `rgba(${rgb(dark)}, 0.16)`,
      "--accent-tint": `rgba(${rgb(dark)}, 0.26)`,
      "--accent-rgb": rgb(dark),
      "--surface-2": "#1d1d20",
      "--glass": "rgba(40, 40, 44, 0.6)",
      "--border-strong": "#35353a",
      "--border-chip": "#3f3f45",
    },
  };
}
