<template>
  <nav class="section-list" :aria-label="label">
    <!-- Phones and tablets: one dropdown -->
    <v-select
      class="section-list__select"
      :value="value"
      :items="flatItems"
      item-text="name"
      item-value="id"
      item-disabled="disabled"
      :aria-label="label"
      outlined
      dense
      hide-details
      :menu-props="{ offsetY: true }"
      @change="$emit('select', $event)"
    />

    <!-- Desktop: plain vertical list -->
    <div class="section-list__rail">
      <template v-for="group in groups">
        <div v-if="group.title" :key="group.title + '-t'" class="section-list__group">
          {{ group.title }}
        </div>
        <button
          v-for="item in group.items"
          :key="item.id"
          type="button"
          class="section-list__item"
          :class="{ 'is-active': item.id === value }"
          :disabled="item.disabled"
          :aria-current="item.id === value ? 'page' : null"
          @click="$emit('select', item.id)"
        >
          <v-icon v-if="item.icon" size="16" class="section-list__icon">{{ item.icon }}</v-icon>
          <span class="section-list__name">{{ item.name }}</span>
          <span
            v-if="item.badge"
            class="ui-pill section-list__badge"
            :class="badgeTone(item.badge.color)"
          >
            {{ item.badge.text }}
          </span>
        </button>
      </template>
    </div>
  </nav>
</template>

<script>
// Settings sub-navigation: a vertical section list on desktop, a dropdown
// below 960px. Emits `select` with the item id; the page owns the state.
export default {
  name: "SectionList",

  props: {
    // [{ title?, items: [{ id, name, icon?, disabled?, badge?: { text, color } }] }]
    groups: { type: Array, required: true },
    value: { type: String, default: "" },
    label: { type: String, default: "Sections" },
  },

  computed: {
    flatItems() {
      return this.groups.flatMap((g) => g.items);
    },
  },

  methods: {
    badgeTone(color) {
      const c = String(color || "");
      if (/green|success/.test(c)) return "tone-good";
      if (/red|error/.test(c)) return "tone-bad";
      if (/amber|orange|warning/.test(c)) return "tone-warn";
      if (/blue|primary|info/.test(c)) return "tone-info";
      return "tone-muted";
    },
  },
};
</script>

<style scoped>
.section-list__rail {
  display: none;
}
.section-list__group {
  padding: 16px 12px 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-3);
}
.section-list__group:first-child {
  padding-top: 0;
}
.section-list__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 36px;
  padding: 6px 12px;
  margin-bottom: 2px;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  color: var(--text-2);
  font: inherit;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  transition: background var(--duration) var(--ease), color var(--duration) var(--ease);
}
.section-list__item:hover:not(:disabled) {
  background: var(--hover);
  color: var(--text);
}
.section-list__item:focus-visible {
  outline: 2px solid var(--accent-ring);
  outline-offset: 1px;
}
.section-list__item.is-active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 500;
}
.section-list__item:disabled {
  opacity: 0.45;
  cursor: default;
}
.section-list__icon {
  color: inherit !important;
  flex-shrink: 0;
}
.section-list__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.section-list__badge {
  font-size: 11px;
  padding: 0 8px;
  height: 20px;
}

@media (min-width: 960px) {
  .section-list {
    position: sticky;
    top: calc(var(--topbar-height) + 24px);
    align-self: start;
  }
  .section-list__select {
    display: none;
  }
  .section-list__rail {
    display: block;
  }
}
</style>
