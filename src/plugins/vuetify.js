import Vue from "vue";
import Vuetify from "vuetify/lib/framework";
import { iconValues } from "./icons";

Vue.use(Vuetify);

// Palette: monochrome zinc, near-black as the accent. Change the accent here
// and in --accent (styles/tokens.css); everything else follows.
export const ACCENT = "#18181B";

export default new Vuetify({
  icons: {
    values: iconValues,
  },
  theme: {
    dark: false,
    // Defines --v-primary-base, --v-error-base etc. for component styles
    options: { customProperties: true },
    themes: {
      light: {
        primary: ACCENT,
        secondary: "#52525B",
        accent: ACCENT,
        success: "#16A34A",
        error: "#DC2626",
        warning: "#D97706",
        info: "#2563EB",
      },
      // Inverted in dark: near-white accent (filled buttons get dark text)
      dark: {
        primary: "#FAFAFA",
        // Brand name and other "secondary" text
        secondary: "#E4E4E7",
        accent: "#FAFAFA",
        success: "#4ADE80",
        error: "#F87171",
        warning: "#FBBF24",
        info: "#60A5FA",
      },
    },
  },
});
