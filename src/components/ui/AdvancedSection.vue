<template>
  <div class="advanced" :class="{ 'is-open': open }">
    <button
      type="button"
      class="advanced__toggle"
      :aria-expanded="open ? 'true' : 'false'"
      @click="open = !open"
    >
      <v-icon size="16" class="advanced__chev">$chevron-right</v-icon>
      <span>{{ title }}</span>
      <span v-if="hint" class="advanced__hint">{{ hint }}</span>
    </button>
    <v-expand-transition>
      <div v-show="open" class="advanced__body">
        <slot />
      </div>
    </v-expand-transition>
  </div>
</template>

<script>
// "Advanced settings" fold: closed by default, the content stays mounted so
// fields inside keep their state and validation.
export default {
  name: "AdvancedSection",

  props: {
    title: { type: String, default: "Advanced settings" },
    hint: { type: String, default: "" },
    startOpen: { type: Boolean, default: false },
  },

  data() {
    return { open: this.startOpen };
  },
};
</script>

<style scoped>
.advanced {
  border-top: 1px solid var(--border);
  margin-top: 16px;
  padding-top: 8px;
}
.advanced__toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 40px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--text);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
}
.advanced__toggle:focus-visible {
  outline: 2px solid var(--accent-ring);
  outline-offset: 2px;
  border-radius: 8px;
}
.advanced__chev {
  color: var(--text-3) !important;
  transition: transform var(--duration) var(--ease);
}
.is-open .advanced__chev {
  transform: rotate(90deg);
}
.advanced__hint {
  margin-left: 6px;
  font-weight: 400;
  font-size: 13px;
  color: var(--text-3);
}
.advanced__body {
  padding: 8px 0 4px;
}
</style>
