<template>
  <div>
    <!-- Trigger: an icon, a sidebar row, or a search pill -->
    <v-btn v-if="compact" icon aria-label="Search pages" @click="open">
      <v-icon size="20">$search</v-icon>
    </v-btn>
    <button
      v-else-if="nav"
      type="button"
      class="search-nav"
      aria-label="Search pages"
      aria-haspopup="dialog"
      @click="open"
    >
      <v-icon size="18" class="search-nav__icon">$search</v-icon>
      <span class="search-trigger__text">Search</span>
      <span class="search-nav__keys">{{ shortcut }}</span>
    </button>
    <button
      v-else
      type="button"
      class="search-trigger"
      aria-label="Search pages"
      aria-haspopup="dialog"
      @click="open"
    >
      <v-icon size="16" class="search-trigger__icon">$search</v-icon>
      <span class="search-trigger__text">Search…</span>
      <kbd class="search-kbd">{{ shortcut }}</kbd>
    </button>

    <!-- Palette -->
    <v-dialog
      v-model="dialog"
      :fullscreen="fullscreen"
      :max-width="fullscreen ? undefined : 640"
      :transition="fullscreen ? 'dialog-bottom-transition' : 'fade-transition'"
      scrollable
      :content-class="fullscreen ? '' : 'align-self-start mt-16'"
    >
      <v-card
        :tile="fullscreen"
        class="overflow-hidden"
      >
        <!-- Search input -->
        <div class="search-head d-flex align-center px-5 py-3">
          <v-icon size="18" class="mr-3 search-trigger__icon">$search</v-icon>
          <input
            ref="input"
            v-model="query"
            type="text"
            autocomplete="off"
            placeholder="Search pages: knowledge, issues, WhatsApp, team…"
            aria-label="Search pages"
            class="flex-grow-1 text-body-1"
            @keydown.down.prevent="move(1)"
            @keydown.up.prevent="move(-1)"
            @keydown.enter.prevent="choose(results[cursor])"
            @keydown.esc.prevent="close"
            @keydown="slashClose"
          />
          <v-btn
            v-if="query"
            icon
            small
            aria-label="Clear search"
            class="ml-1"
            @click="clear"
          >
            <v-icon size="16">$x</v-icon>
          </v-btn>
          <v-btn v-if="fullscreen" text small class="ml-1" @click="close"
            >Cancel</v-btn
          >
          <kbd v-else class="search-kbd ml-2" title="Press / or Esc to close">/</kbd>
        </div>

        <!-- Section filter -->
        <div class="px-5 pt-3">
          <v-chip-group
            v-model="category"
            mandatory
            show-arrows
            active-class="primary--text"
          >
            <v-chip
              v-for="c in categories"
              :key="c"
              :value="c"
              :color="category === c ? tint : undefined"
              small
              outlined
              class="font-weight-bold"
            >
              {{ c }}
            </v-chip>
          </v-chip-group>
        </div>
        <v-divider class="mx-5" />

        <!-- Results -->
        <v-card-text
          ref="list"
          class="px-3 pt-2 pb-3"
          :class="fullscreen ? '' : 'search-results'"
        >
          <div
            class="text-caption grey--text px-2 py-2"
          >
            Pages
            <span v-if="query" class="text-none font-weight-regular"
              >· {{ results.length }}</span
            >
          </div>

          <div
            v-if="!results.length"
            class="d-flex flex-column align-center text-center py-10"
          >
            <v-icon size="22" class="mb-3 search-trigger__icon">$search</v-icon>
            <div class="text-body-2 font-weight-bold grey--text text--darken-3">
              No pages match
            </div>
            <div class="text-caption grey--text">
              Try another word, or pick a different section.
            </div>
          </div>

          <v-card
            v-for="(item, i) in results"
            :key="item.key"
            :ref="`row-${i}`"
            flat
            rounded="lg"
            :color="i === cursor ? tint : 'transparent'"
            class="d-flex align-center px-3 py-3 mb-1"
            @click="choose(item)"
            @mouseenter="cursor = i"
          >
            <v-icon
              size="18"
              class="mr-3 flex-shrink-0 search-row__icon"
              >{{ item.icon }}</v-icon
            >
            <div class="flex-grow-1 overflow-hidden mr-3">
              <div class="text-body-2 font-weight-bold grey--text text--darken-4 text-truncate">
                {{ item.text }}
              </div>
              <div class="text-caption grey--text text--darken-1 text-truncate">
                {{ item.caption }}
              </div>
            </div>
            <span class="search-row__section flex-shrink-0">{{ item.section }}</span>
          </v-card>
        </v-card-text>

        <!-- Footer hints (desktop) -->
        <template v-if="!fullscreen">
          <v-divider />
          <div
            class="d-flex align-center text-caption grey--text text--darken-1 px-5 py-2"
          >
            <span class="mr-4"><kbd class="search-kbd">↑</kbd> <kbd class="search-kbd">↓</kbd> to move</span>
            <span class="mr-4"><kbd class="search-kbd">Enter</kbd> to open</span>
            <span><kbd class="search-kbd">/</kbd> to close</span>
          </div>
        </template>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
const ALL = "All";

// Typing in a field shouldn't trigger the "/" shortcut
const isTyping = (el) =>
  !!el &&
  (el.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

// Command palette over the pages this user can open (from the sidebar config).
// Opens with a click or "/". Full screen on phones.
export default {
  name: "GlobalSearch",

  props: {
    // [{ key, text, caption, section, group, icon, to, search }]
    items: { type: Array, default: () => [] },
    compact: Boolean,
    // Styled as a sidebar row
    nav: Boolean,
  },

  data: () => ({ dialog: false, query: "", category: ALL, cursor: 0 }),

  computed: {
    // Highlight for the selected row and filter
    tint() {
      return "var(--accent-soft)";
    },

    shortcut() {
      return "/";
    },

    fullscreen() {
      return this.$vuetify.breakpoint.smAndDown;
    },

    categories() {
      return [ALL, ...new Set(this.items.map((i) => i.group))];
    },

    results() {
      const words = this.query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);
      return this.items.filter(
        (i) =>
          (this.category === ALL || i.group === this.category) &&
          words.every((w) => i.search.includes(w)),
      );
    },
  },

  watch: {
    query() {
      this.cursor = 0;
    },
    category() {
      this.cursor = 0;
    },
    dialog(open) {
      if (open)
        this.$nextTick(() =>
          setTimeout(() => this.$refs.input && this.$refs.input.focus(), 50),
        );
    },
  },

  mounted() {
    window.addEventListener("keydown", this.onKey);
  },

  beforeDestroy() {
    window.removeEventListener("keydown", this.onKey);
  },

  methods: {
    onKey(e) {
      if (this.dialog) return;
      if (e.key !== "/" || isTyping(e.target)) return;
      e.preventDefault();
      this.open();
    },

    // "/" closes the palette too, while nothing has been typed yet
    slashClose(e) {
      if (e.key !== "/" || this.query) return;
      e.preventDefault();
      this.close();
    },

    open() {
      this.query = "";
      this.category = ALL;
      this.cursor = 0;
      this.dialog = true;
    },

    close() {
      this.dialog = false;
    },

    clear() {
      this.query = "";
      this.$refs.input && this.$refs.input.focus();
    },

    move(step) {
      const n = this.results.length;
      if (!n) return;
      this.cursor = (this.cursor + step + n) % n;
      this.$nextTick(() => {
        const row = this.$refs[`row-${this.cursor}`];
        const el = row && (row[0] ? row[0].$el : row.$el);
        if (el) el.scrollIntoView({ block: "nearest" });
      });
    },

    choose(item) {
      if (!item) return;
      this.dialog = false;
      this.$emit("navigate", item.to);
    },
  },
};
</script>

<style scoped>
/* Bare input inside the palette header */
input {
  outline: none;
  min-width: 0;
  color: var(--text);
}

.search-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 260px;
  height: 34px;
  padding: 0 6px 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background-color: var(--surface-2);
  color: var(--text-3);
  font-size: 13px;
  text-align: left;
  transition: border-color var(--duration) var(--ease), background-color var(--duration) var(--ease);
}

.search-trigger:hover {
  border-color: var(--border-strong);
}

.search-trigger:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.search-trigger__text {
  flex: 1;
}

.search-nav {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 44px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--radius-pill);
  background-color: var(--hover);
  color: var(--text-2);
  font-size: 15px;
  text-align: left;
  transition: background-color var(--duration) var(--ease);
}

.search-nav:hover {
  background-color: rgba(21, 36, 67, 0.08);
}
.theme--dark .search-nav:hover {
  background-color: rgba(255, 255, 255, 0.08);
}

.search-nav:focus {
  outline: none;
}
.search-nav:focus-visible {
  box-shadow: 0 0 0 2px var(--accent-ring);
}

.search-nav__icon {
  color: inherit !important;
}

.search-nav__keys {
  color: var(--text-3);
  font-size: 15px;
}

.search-trigger__icon,
.search-row__icon {
  color: var(--text-3) !important;
}

.search-kbd {
  display: inline-block;
  padding: 1px 6px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background-color: var(--surface);
  box-shadow: none;
  color: var(--text-3);
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
}

.search-head {
  border-bottom: 1px solid var(--border);
}

.search-row__section {
  padding: 1px 8px;
  border-radius: 999px;
  background-color: var(--surface-2);
  color: var(--text-3);
  font-size: 12px;
}

/* Desktop palette: the list scrolls, the header stays */
.search-results {
  max-height: 60vh;
}
</style>
