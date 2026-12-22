<template>
  <!-- Collapsed: one column of icons -->
  <div v-if="mini" class="side side--mini">
    <div class="side__mini-head">
      <v-tooltip right open-delay="200">
        <template #activator="{ on, attrs }">
          <v-btn
            icon
            class="side__mini-btn"
            aria-label="Show sidebar"
            aria-expanded="false"
            v-bind="attrs"
            v-on="on"
            @click="$emit('expand')"
          >
            <v-icon size="18">$panel-left</v-icon>
          </v-btn>
        </template>
        <span>Show sidebar</span>
      </v-tooltip>
      <GlobalSearch
        compact
        class="side__mini-search"
        :items="searchItems"
        @navigate="$emit('navigate', $event)"
      />
    </div>

    <nav :aria-label="title" class="side__scroll side__mini-scroll">
      <div
        v-for="item in group.items"
        :key="item.id"
        :class="{ 'side__mini-section': item.tabs.length > 1 }"
      >
        <nav-link
          v-if="item.tabs.length === 1"
          mini
          :item="item"
          :active="activeId === item.id"
          :count="badgeFor(item)"
          @navigate="$emit('navigate', $event)"
        />
        <template v-else>
          <nav-link
            v-for="(tab, ti) in item.tabs"
            :key="`${item.id}:${tab.name}`"
            mini
            :item="tabLink(item, tab)"
            :active="tab.match($route)"
            :count="ti === 0 ? badgeFor(item) : 0"
            @navigate="$emit('navigate', $event)"
          />
        </template>
      </div>
    </nav>

    <div class="side__mini-foot">
      <nav-link
        v-for="item in footer"
        :key="item.id"
        mini
        :item="item"
        :active="activeId === item.id"
        @navigate="$emit('navigate', $event)"
      />
      <!-- Shell extras while the rail is hidden (notifications, theme, account) -->
      <div v-if="$slots.extra" class="side__mini-extra">
        <slot name="extra" />
      </div>
    </div>
  </div>

  <div v-else class="side">
    <!-- The company's own logo, when it has one (the rail shows its icon) -->
    <div v-if="hasLogo" class="side__brand">
      <AppLogo variant="wordmark" size="28" />
    </div>
    <div class="side__head">
      <div class="min-w-0">
        <div class="side__title text-truncate">{{ title }}</div>
      </div>
      <v-spacer />
      <v-tooltip v-if="collapsible" bottom open-delay="300">
        <template #activator="{ on, attrs }">
          <v-btn
            icon
            small
            aria-label="Hide sidebar"
            aria-expanded="true"
            v-bind="attrs"
            v-on="on"
            @click="$emit('collapse')"
          >
            <v-icon size="18">$panel-left</v-icon>
          </v-btn>
        </template>
        <span>Hide sidebar</span>
      </v-tooltip>
      <v-btn
        v-if="closable"
        icon
        small
        aria-label="Close menu"
        @click="$emit('close')"
      >
        <v-icon size="18">$x</v-icon>
      </v-btn>
    </div>

    <!-- Area switcher where there is no rail (phones, tablets) -->
    <div v-if="switcher && groups.length > 1" class="side__switch" role="tablist" aria-label="Areas">
      <button
        v-for="g in groups"
        :key="g.id"
        type="button"
        role="tab"
        :aria-selected="String(g.id === group.id)"
        class="side__switch-btn"
        :class="{ 'side__switch-btn--on': g.id === group.id }"
        @click="$emit('select', g.id)"
      >
        {{ g.label }}
      </button>
    </div>

    <div class="side__search">
      <GlobalSearch nav :items="searchItems" @navigate="$emit('navigate', $event)" />
    </div>

    <div class="side__scroll-wrap">
    <nav ref="scroll" :aria-label="title" class="side__scroll" @scroll.passive="checkMore">
      <div ref="list">
      <template v-for="item in group.items">
        <!-- One page: a single row -->
        <nav-link
          v-if="item.tabs.length === 1"
          :key="item.id"
          :item="item"
          :active="activeId === item.id"
          :count="badgeFor(item)"
          @navigate="$emit('navigate', $event)"
        />
        <!-- Several pages: a heading with a row each -->
        <div v-else :key="item.id" class="side__section">
          <div class="side__heading">
            <span>{{ item.name }}</span>
            <span
              v-if="badgeFor(item)"
              class="side__count"
              :title="`${badgeFor(item)} ${item.badgeHint || 'to review'}`"
              >{{ badgeFor(item) > 99 ? "99+" : badgeFor(item) }}</span
            >
          </div>
          <nav-link
            v-for="tab in item.tabs"
            :key="`${item.id}:${tab.name}`"
            :item="tabLink(item, tab)"
            :active="tab.match($route)"
            @navigate="$emit('navigate', $event)"
          />
        </div>
      </template>

      <div v-if="loading" class="side__skeleton" aria-hidden="true">
        <div v-for="n in 7" :key="n" class="side__skeleton-row">
          <span class="sk" style="width: 18px; height: 18px; border-radius: 6px" />
          <span class="sk" :style="{ width: `${[58, 44, 66, 50, 38, 62, 46][n - 1]}%`, height: '11px' }" />
        </div>
      </div>
      </div>
    </nav>

    <!-- More below: fade out the list, with a button that scrolls down -->
    <transition name="fade-transition">
      <div v-if="more" class="side__more">
        <button type="button" class="side__more-btn" aria-label="Show more" @click="scrollMore">
          <v-icon size="18">$chevrons-down</v-icon>
        </button>
      </div>
    </transition>
    </div>

    <div v-if="footer.length" class="side__foot">
      <nav-link
        v-for="item in footer"
        :key="item.id"
        :item="item"
        :active="activeId === item.id"
        @navigate="$emit('navigate', $event)"
      />
    </div>
  </div>
</template>

<script>
// The sidebar for one area (Operate, Improve, Connect): its sections as
// headings and their pages as rows. The icon rail picks the area.
import AppLogo from "@/components/AppLogo.vue";
import GlobalSearch from "@/components/layout/GlobalSearch.vue";
import NavLink from "@/components/layout/NavLink.vue";
import { activeBrand } from "@/utils/branding";

// Row icons for pages inside a section, keyed "section:Page"
const PAGE_ICONS = {
  "inbox:Inbox": "$inbox",
  "inbox:Reminders": "$alarm-clock",
  "sales:Leads": "$user-search",
  "sales:Follow-ups": "$calendar-clock",
  "sales:Deals": "$indian-rupee",
  "knowledge:Sources": "$folder-open",
  "knowledge:Issues": "$triangle-alert",
  "knowledge:Notices": "$badge-alert",
  "knowledge:Setup": "$rocket",
  "bot:Bot Profile": "$bot",
  "quality:Try it": "$message-square-text",
  "quality:Test runs": "$list-checks",
  "insights:Bot health": "$activity",
  "insights:Agents": "$users",
  "insights:Conversations": "$chart-line",
  "insights:Knowledge score": "$chart-pie",
  "channels:Website widget": "$globe",
  "channels:WhatsApp": "$message-circle",
  "channels:Phone line": "$phone",
  "channels:Email": "$mail",
  "data:Products": "$shopping-bag",
  "data:Customers": "$users",
  "data:scraperDesk": "$headset",
  "data:Escalation & webhooks": "$webhook",
  "data:OpenAI & replies": "$sparkles",
  "actions:Actions": "$zap",
  "actions:What the bot did": "$history",
  "team:Members": "$users",
  "team:Roles": "$shield",
  "team:Security": "$lock",
  "team:API keys": "$key-round",
};

export default {
  name: "SideNav",

  components: { AppLogo, GlobalSearch, NavLink },

  props: {
    title: { type: String, default: "scraperAI" },
    // Small pill under the title (the user's role)
    plan: { type: String, default: "" },
    // The area shown: { id, label, items }
    group: { type: Object, default: () => ({ items: [] }) },
    // All areas, for the switcher
    groups: { type: Array, default: () => [] },
    footer: { type: Array, default: () => [] },
    activeId: { type: String, default: null },
    badgeFor: { type: Function, default: () => 0 },
    searchItems: { type: Array, default: () => [] },
    loading: Boolean,
    collapsible: Boolean,
    closable: Boolean,
    switcher: Boolean,
    // Icons only (sidebar hidden on desktop)
    mini: Boolean,
  },

  data: () => ({ more: false }),

  computed: {
    hasLogo() {
      return !!activeBrand()?.images.logo;
    },
  },

  watch: {
    // A new area or permissions loaded: the list length changed
    group() {
      this.$nextTick(this.checkMore);
    },
    loading() {
      this.$nextTick(this.checkMore);
    },
  },

  mounted() {
    this.$nextTick(this.checkMore);
    // Box resized (window) or list grew/shrank (permissions, area, badges)
    if (typeof ResizeObserver !== "undefined" && this.$refs.scroll) {
      this.observer = new ResizeObserver(() => this.checkMore());
      this.observer.observe(this.$refs.scroll);
      if (this.$refs.list) this.observer.observe(this.$refs.list);
    }
    window.addEventListener("resize", this.checkMore);
  },

  updated() {
    this.$nextTick(this.checkMore);
  },

  beforeDestroy() {
    if (this.observer) this.observer.disconnect();
    window.removeEventListener("resize", this.checkMore);
  },

  methods: {
    // True while part of the list is hidden below
    checkMore() {
      const el = this.$refs.scroll;
      const more = !!el && el.scrollHeight - el.scrollTop - el.clientHeight > 8;
      // Only write on change: updated() calls this after every redraw
      if (more !== this.more) this.more = more;
    },

    scrollMore() {
      const el = this.$refs.scroll;
      if (el) el.scrollBy({ top: el.clientHeight * 0.7, behavior: "smooth" });
    },

    tabLink(item, tab) {
      return {
        name: tab.name,
        icon: PAGE_ICONS[`${item.id}:${tab.name}`] || item.icon,
        to: tab.to,
      };
    },
  },
};
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}

.side {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0 20px;
}

.side__head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 22px 6px 14px 14px;
}

.side__brand {
  padding: 18px 14px 0;
}

/* Area name: a display line (Montserrat 400, navy) */
.side__title {
  font-family: var(--font-display);
  font-size: 26px;
  line-height: 34px;
  font-weight: 400;
  letter-spacing: -0.01em;
  color: var(--heading);
}

.side__plan {
  display: inline-block;
  margin-top: 6px;
  padding: 3px 12px;
  border-radius: var(--radius-pill);
  background-color: var(--surface-2);
  color: var(--text);
  font-size: 14px;
  line-height: 18px;
}

.side__switch {
  display: flex;
  gap: 2px;
  margin: 0 2px 10px;
  padding: 3px;
  border-radius: var(--radius-pill);
  background-color: var(--surface-2);
}

.side__switch-btn {
  flex: 1;
  min-height: 36px;
  border-radius: var(--radius-pill);
  color: var(--text-3);
  font-size: 14px;
  font-weight: 500;
}

.side__switch-btn--on {
  background-color: var(--surface);
  color: var(--text);
  box-shadow: 0 1px 2px rgba(24, 24, 27, 0.08);
}

.side__switch-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.side__search {
  padding-bottom: 4px;
}

.side__scroll-wrap {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}

.side__scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding-bottom: 12px;
  scrollbar-width: none;
}

.side__scroll::-webkit-scrollbar {
  display: none;
}

.side__more {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 72px;
  padding-bottom: 4px;
  background: linear-gradient(to bottom, rgba(255, 255, 255, 0), var(--surface) 75%);
  pointer-events: none;
}

.theme--dark .side__more {
  background: linear-gradient(to bottom, rgba(21, 21, 23, 0), var(--surface) 75%);
}

.side__more-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 28px;
  border-radius: var(--radius-pill);
  color: var(--text-3);
  pointer-events: auto;
  transition: background-color var(--duration) var(--ease), color var(--duration) var(--ease);
}

.side__more-btn:hover {
  background-color: var(--hover);
  color: var(--text);
}

.side__more-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.side__more-btn .v-icon {
  color: inherit !important;
}

.side__section {
  margin-top: 14px;
}

.side__skeleton {
  padding-top: 6px;
}

.side__skeleton-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 40px;
  margin-bottom: 2px;
  padding: 0 14px;
}

.side__heading {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px 6px;
  font-size: 15px;
  color: var(--text-3);
}

.side__count {
  min-width: 22px;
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

.side--mini {
  align-items: center;
  padding: 0;
}

.side__mini-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 18px 0 20px;
}

.side ::v-deep .side__mini-btn.v-btn,
.side ::v-deep .side__mini-search .v-btn {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-pill) !important;
  color: var(--text);
}

.side__mini-scroll {
  width: 100%;
}

.side__mini-section {
  margin-top: 28px;
}

.side__mini-section + .side__mini-section {
  margin-top: 20px;
}

.side__mini-foot {
  flex-shrink: 0;
  width: 100%;
  padding: 8px 0 14px;
}

.side__mini-extra {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}

.side__foot {
  flex-shrink: 0;
  padding: 8px 0 14px;
}
</style>
