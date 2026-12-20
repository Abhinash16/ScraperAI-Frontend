<template>
  <v-menu
    v-model="open"
    offset-y
    :offset-x="rail"
    :right="rail"
    :left="!rail"
    :top="rail"
    :nudge-right="rail ? 12 : 0"
    :nudge-bottom="rail ? 0 : 8"
    content-class="app-menu"
  >
    <template #activator="{ on, attrs }">
      <!-- Wide: avatar + name row (expanded rail) -->
      <button
        v-if="wide"
        type="button"
        class="rail__row rail__item"
        aria-label="Account menu"
        v-bind="attrs"
        v-on="on"
      >
        <span class="rail__icon">
          <v-avatar size="32" class="app-avatar">
            <span v-if="initials">{{ initials }}</span>
            <v-icon v-else size="16">$user</v-icon>
          </v-avatar>
        </span>
        <span class="rail__label text-truncate">{{ (user && user.name) || "Your account" }}</span>
        <v-icon size="16" class="rail__label rail__chev">$chevron-up</v-icon>
      </button>
      <v-btn v-else icon aria-label="Account menu" v-bind="attrs" v-on="on">
        <v-avatar size="32" class="app-avatar">
          <span v-if="initials">{{ initials }}</span>
          <v-icon v-else size="16">$user</v-icon>
        </v-avatar>
      </v-btn>
    </template>

    <v-card width="264" flat>
      <div v-if="user" class="px-4 pt-3 pb-2">
        <div class="text-body-2 font-weight-bold text-truncate">
          {{ user.name || "Your account" }}
        </div>
        <div class="muted text-truncate">{{ user.email }}</div>
      </div>
      <v-divider v-if="user" />
      <v-list dense nav class="py-2">
        <v-list-item v-for="l in menuLinks" :key="l.label" :to="l.to" exact>
          <v-icon size="16" class="mr-3 flex-grow-0">{{ l.icon }}</v-icon>
          <v-list-item-title>{{ l.label }}</v-list-item-title>
        </v-list-item>
      </v-list>
      <v-divider />
      <div class="px-4 pt-3 pb-2 muted">Theme</div>
      <div class="px-3 pb-3">
        <v-btn-toggle
          :value="themePref"
          mandatory
          dense
          class="d-flex"
          aria-label="Theme"
          @change="setThemePref"
        >
          <v-btn
            v-for="t in THEME_OPTIONS"
            :key="t.value"
            :value="t.value"
            small
            class="flex-grow-1"
          >
            <v-icon size="14" class="mr-1">{{ t.icon }}</v-icon>
            {{ t.label }}
          </v-btn>
        </v-btn-toggle>
      </div>
      <v-divider />
      <v-list dense nav class="py-2">
        <v-list-item @click="logout">
          <v-icon size="16" color="error" class="mr-3 flex-grow-0">$log-out</v-icon>
          <v-list-item-title class="error--text">Log out</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-card>
  </v-menu>
</template>

<script>
import { setThemePref, themeState } from "@/utils/theme";

// Avatar button with account links, theme choice and log out.
// `rail` opens it to the right of the icon rail instead of below the top bar.
export default {
  name: "AccountMenu",

  props: {
    user: { type: Object, default: null },
    initials: { type: String, default: "" },
    // Team & security nav item, or null when this user can't manage it
    team: { type: Object, default: null },
    rail: Boolean,
    wide: Boolean,
  },

  data: () => ({
    open: false,
    THEME_OPTIONS: [
      { value: "light", label: "Light", icon: "$sun" },
      { value: "dark", label: "Dark", icon: "$moon" },
      { value: "system", label: "Auto", icon: "$monitor" },
    ],
    links: [
      { to: "/dashboard/profile", label: "Account", icon: "$circle-user" },
      { to: "/dashboard/documentation", label: "Guide", icon: "$book-open" },
    ],
  }),

  computed: {
    menuLinks() {
      if (!this.team) return this.links;
      const [account, ...rest] = this.links;
      return [account, { to: this.team.to, label: this.team.name, icon: this.team.icon }, ...rest];
    },

    themePref() {
      return themeState.pref;
    },
  },

  methods: {
    setThemePref,

    logout() {
      this.open = false;
      this.$emit("logout");
    },
  },
};
</script>

<style scoped>
.app-avatar {
  background-color: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
}

.app-avatar .v-icon {
  color: inherit !important;
}
</style>
