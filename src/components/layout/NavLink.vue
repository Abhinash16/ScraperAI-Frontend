<template>
  <v-tooltip right :disabled="!mini" open-delay="150">
    <template #activator="{ on, attrs }">
      <a
        :href="href"
        class="nav-link"
        :class="{ 'nav-link--active': active, 'nav-link--mini': mini }"
        :aria-current="active ? 'page' : null"
        :aria-label="mini ? item.name : null"
        v-bind="attrs"
        v-on="on"
        @click="onClick"
      >
        <v-icon size="18" class="nav-link__icon">{{ item.icon }}</v-icon>
        <span v-if="mini && count" class="nav-link__dot" aria-hidden="true" />
        <template v-if="!mini">
          <span class="nav-link__label">{{ item.name }}</span>
          <span
            v-if="count"
            class="nav-link__badge"
            :title="`${count} ${item.badgeHint || 'to review'}`"
          >
            {{ badgeText }}
          </span>
        </template>
      </a>
    </template>
    <span>
      {{ item.name }}<template v-if="count"> · {{ count }} {{ item.badgeHint || "to review" }}</template>
    </span>
  </v-tooltip>
</template>

<script>
// One sidebar row. A real link (opens in a new tab with ctrl/cmd-click);
// a plain click is handed to the parent so it can also close the drawer.
// `mini`: icon only, in a circle, with the name in a tooltip.
export default {
  name: "NavLink",

  props: {
    item: { type: Object, required: true },
    active: Boolean,
    count: { type: Number, default: 0 },
    mini: Boolean,
  },

  computed: {
    href() {
      return this.$router.resolve(this.item.to).href;
    },

    badgeText() {
      return this.count > 99 ? "99+" : String(this.count);
    },
  },

  methods: {
    onClick(e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      this.$emit("navigate", this.item.to);
    },
  },
};
</script>

<style scoped>
.nav-link {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 40px;
  margin-bottom: 2px;
  padding: 0 14px;
  border-radius: var(--radius-pill);
  color: var(--text);
  font-size: 15px;
  font-weight: 400;
  text-decoration: none;
  transition: background-color var(--duration) var(--ease);
}

.nav-link:hover {
  background-color: var(--hover);
}

.nav-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

/* Current page: cobalt tint (a selected state, per DESIGN.md) */
.nav-link--active,
.nav-link--active:hover {
  background-color: var(--accent-soft);
  color: var(--accent);
  font-weight: 500;
}

.nav-link--mini {
  position: relative;
  justify-content: center;
  width: 44px;
  min-height: 44px;
  margin: 0 auto 4px;
  padding: 0;
}

.nav-link__dot {
  position: absolute;
  top: 9px;
  right: 9px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: var(--error);
  box-shadow: 0 0 0 2px var(--surface);
}

.nav-link__icon {
  color: inherit !important;
}

.nav-link__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-link__badge {
  min-width: 22px;
  height: 20px;
  padding: 0 7px;
  border-radius: var(--radius-pill);
  background-color: var(--error-soft);
  color: var(--error-text);
  font-size: 12px;
  font-weight: 500;
  line-height: 20px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
</style>
