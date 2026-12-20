<template>
  <v-menu
    v-if="accounts.length > 1"
    v-model="open"
    offset-y
    left
    nudge-bottom="8"
    content-class="app-menu"
  >
    <template #activator="{ on, attrs }">
      <button
        type="button"
        class="company-pill"
        :class="{ 'company-pill--icon': compact }"
        :aria-label="`Company: ${currentName}. Switch company`"
        v-bind="attrs"
        v-on="on"
      >
        <span class="company-pill__icon" aria-hidden="true">
          <v-icon size="16">$building-2</v-icon>
        </span>
        <template v-if="!compact">
          <span class="company-pill__name">{{ currentName }}</span>
          <v-icon size="16" class="company-pill__chev">$chevrons-up-down</v-icon>
        </template>
      </button>
    </template>

    <v-card width="280" flat>
      <div class="px-4 pt-3 pb-1 muted">Switch company</div>
      <v-list dense nav class="pt-0 pb-2">
        <v-list-item
          v-for="a in accounts"
          :key="a.userId"
          :disabled="!!switching"
          :input-value="a.current"
          @click="pick(a)"
        >
          <v-list-item-content class="py-1">
            <v-list-item-title>{{ a.clientName || "Company" }}</v-list-item-title>
            <v-list-item-subtitle>{{ roleLabel(a.role) }}</v-list-item-subtitle>
          </v-list-item-content>
          <v-list-item-action class="my-0">
            <v-progress-circular
              v-if="switching === a.userId"
              indeterminate
              size="14"
              width="2"
            />
            <v-icon v-else-if="a.current" size="16" color="primary">$check</v-icon>
          </v-list-item-action>
        </v-list-item>
      </v-list>
    </v-card>
  </v-menu>
</template>

<script>
import { roleLabel, switchAccount } from "@/utils/accounts";

// Top-bar pill with the current company's name; opens the list of companies
// this sign-in can switch to. Shows only when there is more than one.
export default {
  name: "CompanySwitcher",

  props: {
    // [{ userId, clientName, role, current }]
    accounts: { type: Array, default: () => [] },
    compact: Boolean,
  },

  data: () => ({
    open: false,
    switching: null,
  }),

  computed: {
    currentName() {
      const current = this.accounts.find((a) => a.current);
      return current?.clientName || "Company";
    },
  },

  methods: {
    roleLabel,

    // Opens the other company's dashboard; the page reloads on success.
    async pick(account) {
      if (account.current || this.switching) return;
      this.switching = account.userId;
      try {
        await switchAccount(account.userId);
      } catch (err) {
        this.switching = null;
        this.$toast.error(err?.response?.data?.message || "Could not switch company");
      }
    },
  },
};
</script>

<style scoped>
/* Same look as the top bar's "Ask AI" pill */
.company-pill {
  display: inline-flex;
  flex-shrink: 1;
  align-items: center;
  gap: 8px;
  max-width: 260px;
  height: 40px;
  padding: 0 12px 0 7px;
  border-radius: var(--radius-pill);
  background-color: var(--surface-2);
  color: var(--text);
  font-size: 15px;
  white-space: nowrap;
  transition: background-color var(--duration) var(--ease);
}

.company-pill:hover {
  background-color: var(--border);
}

.company-pill:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.company-pill--icon {
  justify-content: center;
  width: 40px;
  padding: 0;
}

.company-pill__icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background-color: var(--surface);
  box-shadow: 0 0 0 1px var(--border);
}

.company-pill__icon .v-icon,
.company-pill__chev {
  color: inherit !important;
}

.company-pill__name {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
}

.company-pill__chev {
  flex-shrink: 0;
  opacity: 0.6;
}
</style>
