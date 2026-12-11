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
      <!-- Wide: a labelled row (expanded rail) -->
      <button
        v-if="wide"
        type="button"
        class="rail__row rail__item"
        :aria-label="total ? `Notifications, ${total} to review` : 'Notifications'"
        v-bind="attrs"
        v-on="on"
      >
        <span class="rail__icon">
          <v-icon size="18">$bell</v-icon>
          <span v-if="total" class="notif-dot" aria-hidden="true" />
        </span>
        <span class="rail__label">Notifications</span>
        <span v-if="total" class="notif-count rail__label">{{ total > 99 ? "99+" : total }}</span>
      </button>
      <v-btn
        v-else
        icon
        :class="btnClass"
        :aria-label="total ? `Notifications, ${total} to review` : 'Notifications'"
        v-bind="attrs"
        v-on="on"
      >
        <v-icon size="18">$bell</v-icon>
        <span v-if="total" class="notif-dot" aria-hidden="true" />
      </v-btn>
    </template>

    <v-card flat width="320">
      <div class="px-4 pt-3 pb-2 text-body-2 font-weight-bold">Notifications</div>
      <v-divider />
      <v-list v-if="items.length" dense nav class="py-2">
        <v-list-item v-for="n in items" :key="n.id" @click="choose(n)">
          <v-icon size="16" class="mr-3 flex-grow-0">{{ n.icon }}</v-icon>
          <v-list-item-content>
            <v-list-item-title>{{ n.name }}</v-list-item-title>
            <v-list-item-subtitle>{{ n.count }} {{ n.hint }}</v-list-item-subtitle>
          </v-list-item-content>
          <span class="notif-count">{{ n.count > 99 ? "99+" : n.count }}</span>
        </v-list-item>
      </v-list>
      <div v-else class="d-flex flex-column align-center text-center px-4 py-6">
        <v-icon size="20" class="mb-2" color="success">$circle-check</v-icon>
        <div class="text-body-2 font-weight-bold">You're all caught up</div>
        <div class="muted">Anything that needs you shows up here.</div>
      </div>
    </v-card>
  </v-menu>
</template>

<script>
// Bell with the sections that need someone (the sidebar's badge counts).
export default {
  name: "NotificationsMenu",

  props: {
    // [{ id, name, icon, to, count, hint }]
    items: { type: Array, default: () => [] },
    rail: Boolean,
    wide: Boolean,
    btnClass: { type: String, default: "" },
  },

  data: () => ({ open: false }),

  computed: {
    total() {
      return this.items.reduce((sum, n) => sum + n.count, 0);
    },
  },

  methods: {
    choose(n) {
      this.open = false;
      this.$emit("navigate", n.to);
    },
  },
};
</script>

<style scoped>
.notif-dot {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: var(--error);
  box-shadow: 0 0 0 2px var(--bg);
}

.notif-count {
  min-width: 22px;
  padding: 1px 7px;
  border-radius: var(--radius-pill);
  background-color: var(--error-soft);
  color: var(--error-text);
  font-size: 12px;
  font-weight: 500;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
</style>
