<template>
  <v-app>
    <v-main>
      <router-view></router-view>
    </v-main>
  </v-app>
</template>

<script>
import { applyTheme, themeState } from "@/utils/theme";
import { accentColor, setBrandPath } from "@/utils/branding";

export default {
  computed: {
    // Re-apply whenever the page, the chosen mode, the OS setting or the
    // company's colour changes
    themeKey() {
      return `${this.$route.path}|${themeState.pref}|${themeState.systemDark}|${accentColor(false)}`;
    },
  },

  watch: {
    themeKey: {
      immediate: true,
      handler() {
        setBrandPath(this.$route.path);
        applyTheme(this.$vuetify.theme, this.$route.path);
      },
    },
  },
};
</script>
