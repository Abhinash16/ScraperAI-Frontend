import Vue from "vue";
import Vuetify from "vuetify/lib/framework";
import { iconValues } from "./icons";

Vue.use(Vuetify);

// Palette from DESIGN.md: cobalt accent over neutral ink. Keep in sync with
// --accent in styles/tokens.css. (#3B6FDF is DESIGN's #4176E6 deepened a
// touch so white labels pass WCAG AA.)
export const ACCENT = "#3B6FDF";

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
        secondary: "#575757",
        accent: ACCENT,
        success: "#16A34A",
        error: "#DC2626",
        warning: "#D97706",
        info: "#3B6FDF",
      },
      // Dark ("Harness"): light cobalt for text and selection; main buttons
      // are white pills (styles/app.css)
      dark: {
        primary: "#8FB0F5",
        // Brand name and other "secondary" text
        secondary: "#B5B8BF",
        accent: "#8FB0F5",
        success: "#4ADE80",
        error: "#F87171",
        warning: "#FBBF24",
        info: "#8FB0F5",
      },
    },
  },
});
