<template>
  <v-app>
    <v-main>
      <router-view></router-view>
    </v-main>
  </v-app>
</template>

<script>
import { applyTheme, themeState } from "@/utils/theme";

export default {
  computed: {
    // Re-apply whenever the page, the chosen mode or the OS setting changes
    themeKey() {
      return `${this.$route.path}|${themeState.pref}|${themeState.systemDark}`;
    },
  },

  watch: {
    themeKey: {
      immediate: true,
      handler() {
        applyTheme(this.$vuetify.theme, this.$route.path);
      },
    },
  },
};
</script>
