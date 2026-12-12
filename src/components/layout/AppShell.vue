<template>
  <v-app>
    <div class="shell" :class="{ 'shell--desktop': isDesktop }">
      <transition name="panels">
      <div v-if="isDesktop && !collapsed" class="panels">
      <!-- RAIL (desktop): logo, areas, notifications, theme, account -->
      <aside class="rail" aria-label="App">
        <!-- Icons at rest; hovering widens it over the sidebar with labels -->
        <div
          class="rail__panel"
          :class="{ 'rail__panel--open': railOpen }"
          @mouseenter="openRail"
          @mouseleave="closeRailSoon"
          @focusin="openRail"
          @focusout="closeRailSoon"
        >
          <router-link to="/dashboard" class="rail__row rail__head" aria-label="scraperAI home">
            <span class="rail__logo"><AppLogo size="26" /></span>
            <span class="rail__label rail__head-text">
              <span class="rail__org text-truncate">{{ workspaceName }}</span>
              <span class="rail__sub text-truncate">{{ workspaceSub }}</span>
            </span>
          </router-link>

          <div class="rail__areas">
            <button
              v-for="g in areas"
              :key="g.id"
              type="button"
              class="rail__row rail__item"
              :class="{ 'rail__item--active': g.id === shownGroupId }"
              :aria-label="g.label"
              :aria-pressed="String(g.id === shownGroupId)"
              @click="selectArea(g.id)"
            >
              <span class="rail__icon"><v-icon size="20">{{ g.icon }}</v-icon></span>
              <span class="rail__label">{{ g.label }}</span>
            </button>
          </div>

          <v-spacer />

          <div class="rail__card">
            <NotificationsMenu rail wide :items="notifications" @navigate="go" />
            <button
              type="button"
              class="rail__row rail__item"
              :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
              @click="toggleTheme"
            >
              <span class="rail__icon">
                <v-icon size="18">{{ isDark ? "$sun" : "$moon" }}</v-icon>
              </span>
              <span class="rail__label">{{ isDark ? "Light theme" : "Dark theme" }}</span>
            </button>
          </div>

          <AccountMenu
            rail
            wide
            :user="user"
            :initials="initials"
            @logout="logoutDialog = true"
          />
        </div>
      </aside>

      </div>
      </transition>

      <!-- PAGE card: sidebar (or its icon column) | page, split by a line -->
      <div class="frame">
        <transition name="panel">
        <aside v-if="isDesktop && !collapsed" class="frame__side">
          <SideNav
            collapsible
            :title="shownGroup.label"
            :plan="roleName"
            :group="shownGroup"
            :groups="areas"
            :footer="sideFooter"
            :active-id="activeId"
            :badge-for="badgeFor"
            :search-items="searchItems"
            :loading="perms === null"
            @navigate="go"
            @collapse="toggleCollapsed"
          />
        </aside>
        </transition>
        <transition name="panel">
        <aside v-if="isDesktop && collapsed" class="frame__mini">
          <SideNav
            mini
            :title="shownGroup.label"
            :group="shownGroup"
            :footer="sideFooter"
            :active-id="activeId"
            :badge-for="badgeFor"
            :search-items="searchItems"
            @navigate="go"
            @expand="toggleCollapsed"
          >
            <template #extra>
              <NotificationsMenu rail btn-class="rail__btn" :items="notifications" @navigate="go" />
              <v-tooltip right open-delay="200">
                <template #activator="{ on, attrs }">
                  <v-btn
                    icon
                    class="rail__btn"
                    :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
                    v-bind="attrs"
                    v-on="on"
                    @click="toggleTheme"
                  >
                    <v-icon size="18">{{ isDark ? "$sun" : "$moon" }}</v-icon>
                  </v-btn>
                </template>
                <span>{{ isDark ? "Light theme" : "Dark theme" }}</span>
              </v-tooltip>
              <AccountMenu rail :user="user" :initials="initials" @logout="logoutDialog = true" />
            </template>
          </SideNav>
        </aside>
        </transition>
        <div
          ref="scroller"
          class="frame__main"
          :class="{ 'frame__main--joined': isDesktop, 'frame__main--scrolled': scrolled }"
          @scroll.passive="onScroll"
        >
          <!-- TOP BAR: page title left, actions right -->
          <header class="topbar">
            <v-btn
              v-if="!isDesktop"
              icon
              class="mr-1"
              aria-label="Open menu"
              @click="drawer = true"
            >
              <v-icon size="20">$menu</v-icon>
            </v-btn>

            <nav aria-label="Breadcrumb" class="crumbs min-w-0">
              <template v-for="(c, i) in crumbs">
                <span v-if="i > 0" :key="`sep-${i}`" class="crumbs__sep" aria-hidden="true">/</span>
                <router-link
                  v-if="!c.disabled"
                  :key="`c-${i}`"
                  :to="c.to"
                  class="crumbs__link"
                  >{{ c.text }}</router-link
                >
                <span v-else :key="`c-${i}`" class="crumbs__current" aria-current="page">{{
                  c.text
                }}</span>
              </template>
            </nav>

            <v-spacer />

            <div class="topbar__actions">
              <GlobalSearch
                v-if="!isDesktop"
                compact
                :items="searchItems"
                @navigate="go"
              />

              <!-- Ask: grey pill with a gradient orb -->
              <button
                v-if="canAsk"
                type="button"
                class="tb-pill tb-pill--soft"
                :class="{ 'tb-pill--icon': !$vuetify.breakpoint.smAndUp }"
                aria-label="Ask AI"
                @click="openAssistant()"
              >
                <span class="tb-orb" aria-hidden="true" />
                <span v-if="$vuetify.breakpoint.smAndUp">Ask AI</span>
              </button>

              <!-- About this page: tinted pill -->
              <button
                v-if="helpFeature"
                type="button"
                class="tb-pill tb-pill--tint"
                :class="{ 'tb-pill--icon': !$vuetify.breakpoint.smAndUp }"
                aria-label="About this page"
                @click="openHelp"
              >
                <v-icon size="18">$info</v-icon>
                <span v-if="$vuetify.breakpoint.smAndUp">About this page</span>
                <span v-if="!seenHelp[helpFeature]" class="new-dot" aria-hidden="true" />
              </button>

              <template v-if="!isDesktop">
                <NotificationsMenu :items="notifications" @navigate="go" />
                <AccountMenu :user="user" :initials="initials" @logout="logoutDialog = true" />
              </template>
            </div>
          </header>

          <!-- PAGE -->
          <div class="app-content">
            <div class="app-page">
              <slot />
            </div>
          </div>
        </div>
      </div>

      <!-- ASSISTANT (desktop): a card beside the page; kept mounted so the
           conversation survives closing and reopening -->
      <transition name="dock">
        <aside v-if="isDesktop && canAsk" v-show="assistantOpen" class="dock" aria-label="AI assistant">
          <AssistantPanel docked :perms="perms" />
        </aside>
      </transition>
    </div>

    <!-- SIDEBAR as a drawer below 1024px -->
    <v-navigation-drawer
      v-if="!isDesktop"
      v-model="drawer"
      fixed
      temporary
      width="288"
      class="side-drawer"
    >
      <SideNav
        closable
        switcher
        :title="shownGroup.label"
        :plan="roleName"
        :group="shownGroup"
        :groups="areas"
        :footer="sideFooter"
        :active-id="activeId"
        :badge-for="badgeFor"
        :search-items="searchItems"
        :loading="perms === null"
        @navigate="go"
        @close="drawer = false"
        @select="selectArea"
      />
    </v-navigation-drawer>

    <!-- PAGE HELP -->
    <HelpPanel v-model="helpOpen" :feature="helpFeature" />

    <!-- DASHBOARD ASSISTANT -->
    <AssistantPanel v-if="canAsk && !isDesktop" :perms="perms" />

    <!-- LOGOUT -->
    <v-dialog v-model="logoutDialog" max-width="400">
      <v-card>
        <v-card-text class="pt-6 pb-2">
          <div class="section-title mb-1">Log out?</div>
          <div class="text-body-2 grey--text text--darken-1">
            You'll need to sign in again to use the dashboard.
          </div>
        </v-card-text>
        <v-card-actions class="px-6 pb-5 pt-4">
          <v-spacer />
          <v-btn outlined @click="logoutDialog = false">Cancel</v-btn>
          <v-btn depressed color="error" @click="confirmLogout">Log out</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-app>
</template>

<script>
import AppLogo from "@/components/AppLogo.vue";
import GlobalSearch from "@/components/layout/GlobalSearch.vue";
import HelpPanel from "@/components/layout/HelpPanel.vue";
import SideNav from "@/components/layout/SideNav.vue";
import AccountMenu from "@/components/layout/AccountMenu.vue";
import NotificationsMenu from "@/components/layout/NotificationsMenu.vue";
import AssistantPanel from "@/components/assistant/AssistantPanel.vue";
import { ASSISTANT_PERMISSIONS, assistantPanel, openAssistant } from "@/utils/assistant";
import { can } from "@/utils/knowledge";
import { currentHelp, markSeen, readSeen } from "@/utils/pageHelp";
import apiClient, { setAuthToken } from "@/service/axios";
import { initialsOf } from "@/utils/team";
import { setThemePref } from "@/utils/theme";
import {
  NAV_FOOTER,
  activeItem,
  loadAttentionCounts,
  visibleGroups,
  visibleItem,
} from "@/utils/navigation";

const COLLAPSED_KEY = "sidebar-collapsed";

// The rail's areas: one per sidebar group
const AREAS = {
  operate: { label: "Operate", icon: "$layout-dashboard" },
  improve: { label: "Improve", icon: "$brain" },
  connect: { label: "Connect", icon: "$plug" },
};

// Per-viewer convenience; storage may be blocked or empty
function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export default {
  name: "AppShell",

  components: {
    AccountMenu,
    AppLogo,
    AssistantPanel,
    GlobalSearch,
    HelpPanel,
    NotificationsMenu,
    SideNav,
  },

  data: () => ({
    drawer: false,
    helpOpen: false,
    // Help topics already opened in this browser (hides the "new" dot)
    seenHelp: readSeen(),
    // Desktop only: sidebar hidden, rail stays; remembered per browser
    collapsed: readCollapsed(),
    logoutDialog: false,
    // Null until loaded; restricted items stay hidden until then
    perms: null,
    user: null,
    companyName: "",
    badges: {},
    // Area the sidebar shows; follows the page unless picked on the rail
    pickedGroupId: null,
    // Page area scrolled away from the top (line under the top bar)
    scrolled: false,
    // Rail widened with labels (hover)
    railOpen: false,
    railTimer: null,
  }),

  computed: {
    assistantOpen() {
      return assistantPanel.open;
    },

    canAsk() {
      return !!this.perms && ASSISTANT_PERMISSIONS.some((p) => can(this.perms, p));
    },

    // Help topic of the page on screen (declared by <ThingsToKnow>)
    helpFeature() {
      return currentHelp();
    },

    isDark() {
      return this.$vuetify.theme.dark;
    },

    // 1024px and up: rail + pinned sidebar; below that a slide-in drawer
    isDesktop() {
      return this.$vuetify.breakpoint.width >= 1024;
    },

    workspaceName() {
      return this.companyName || "scraperAI";
    },

    workspaceSub() {
      return this.roleName || this.user?.email || "Dashboard";
    },

    areas() {
      return this.groups.map((g) => ({
        ...g,
        label: (AREAS[g.id] && AREAS[g.id].label) || g.title || "Menu",
        icon: (AREAS[g.id] && AREAS[g.id].icon) || "$layout-grid",
      }));
    },

    // Area holding the page on screen
    pageGroupId() {
      const g = this.groups.find((x) => x.items.some((i) => i.id === this.activeId));
      return g ? g.id : null;
    },

    shownGroupId() {
      return this.pickedGroupId || this.pageGroupId || (this.areas[0] && this.areas[0].id);
    },

    shownGroup() {
      return (
        this.areas.find((g) => g.id === this.shownGroupId) ||
        this.areas[0] || { id: "", label: "scraperAI", items: [] }
      );
    },

    roleName() {
      return this.user?.roleId?.name || "";
    },

    groups() {
      return visibleGroups(this.perms);
    },

    // Sidebar footer: Guide only; Account is in the avatar menu (and search)
    sideFooter() {
      return this.footer.filter((i) => i.id !== "account");
    },

    footer() {
      return NAV_FOOTER.map((i) => visibleItem(i, this.perms)).filter(Boolean);
    },

    section() {
      return activeItem(this.$route, this.perms);
    },

    activeId() {
      return this.section?.id || null;
    },

    tabs() {
      return this.section?.tabs || [];
    },

    // Section / tab trail for the title in the top bar
    crumbs() {
      if (!this.section) return [{ text: "Dashboard", disabled: true }];
      const tab = this.tabs[this.activeTab];
      const list = [
        {
          text: this.section.name,
          to: this.section.to,
          disabled: !tab,
        },
      ];
      if (tab && tab.name !== this.section.name)
        list.push({ text: tab.name, disabled: true });
      else list[0].disabled = true;
      return list;
    },

    // Sections with something to act on (same counts as the sidebar badges)
    notifications() {
      return this.groups
        .flatMap((g) => g.items)
        .map((item) => ({
          id: item.id,
          name: item.name,
          icon: item.icon,
          to: item.to,
          count: this.badgeFor(item),
          hint: item.badgeHint || "to review",
        }))
        .filter((n) => n.count > 0);
    },

    // Every page this user can open, for the global search
    searchItems() {
      const entries = [
        ...this.groups.flatMap((g) =>
          g.items.map((item) => ({ item, group: g.title || "General" })),
        ),
        ...this.footer.map((item) => ({ item, group: "General" })),
      ];
      return entries.flatMap(({ item, group }) =>
        item.tabs.map((tab) => {
          const single = item.tabs.length === 1 || tab.name === item.name;
          return {
            key: `${item.id}:${tab.name}`,
            text: single ? item.name : tab.name,
            caption: single
              ? item.description || ""
              : `${item.name} › ${tab.name}`,
            section: item.name,
            group,
            icon: item.icon,
            to: tab.to,
            search: `${item.name} ${tab.name} ${
              item.description || ""
            } ${group}`.toLowerCase(),
          };
        }),
      );
    },

    activeTab() {
      const i = this.tabs.findIndex((t) => t.match(this.$route));
      return i === -1 ? null : i;
    },

    initials() {
      return this.user ? initialsOf(this.user.name, this.user.email) : "";
    },
  },

  watch: {
    isDesktop(val) {
      if (val) this.drawer = false;
    },

    // Desktop pages scroll inside the card, so the router's scroll-to-top
    // (which moves the window) is repeated here for the card
    "$route.path"() {
      const el = this.$refs.scroller;
      if (el && this.isDesktop) el.scrollTop = 0;
      this.scrolled = false;
    },

    $route() {
      this.drawer = false;
      this.railOpen = false;
      this.pickedGroupId = null;
      this.loadBadges();
    },
  },

  created() {
    this.loadUser();
  },

  beforeDestroy() {
    clearTimeout(this.railTimer);
  },

  methods: {
    async loadUser() {
      try {
        const { data } = await apiClient.get("/clients/currentUser");
        const account = data.data || {};
        this.user = account.user || null;
        this.companyName = account.user?.name || "";
        this.perms = account.user?.roleId?.permissions || [];
      } catch {
        this.perms = [];
      }
      this.loadBadges();
    },

    async loadBadges() {
      if (!this.perms) return;
      const counts = await loadAttentionCounts(this.perms);
      this.badges = counts || {};
    },

    badgeFor(item) {
      return (item.badge && this.badges[item.badge]) || 0;
    },

    // Rail click: show that area's pages (as icons while the sidebar is hidden)
    selectArea(id) {
      this.pickedGroupId = id;
    },

    toggleTheme() {
      setThemePref(this.isDark ? "light" : "dark");
    },

    openAssistant,

    openHelp() {
      this.helpOpen = true;
      markSeen(this.helpFeature);
      this.seenHelp = { ...this.seenHelp, [this.helpFeature]: true };
    },

    onScroll(e) {
      this.scrolled = e.target.scrollTop > 4;
    },

    // Opens at once on hover; only closing waits a moment
    openRail() {
      clearTimeout(this.railTimer);
      this.railOpen = true;
    },

    // Stays open while a menu opened from it is showing
    closeRailSoon() {
      clearTimeout(this.railTimer);
      this.railTimer = setTimeout(() => {
        if (document.querySelector(".app-menu.menuable__content__active")) {
          this.closeRailSoon();
          return;
        }
        this.railOpen = false;
      }, 220);
    },

    toggleCollapsed() {
      this.collapsed = !this.collapsed;
      try {
        localStorage.setItem(COLLAPSED_KEY, this.collapsed ? "1" : "0");
      } catch {
        // storage unavailable: the choice lasts until reload
      }
    },

    go(to) {
      this.$router.push(to).catch(() => {});
      this.drawer = false;
    },

    confirmLogout() {
      this.logoutDialog = false;
      localStorage.removeItem("user-token");
      setAuthToken(null);
      this.$router.push("/login");
    },
  },
};
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}

/* Desktop: two cards on the grey page (rail; sidebar + page). They fill the
   window and never move; only the page area inside the card scrolls.
   Phones and tablets scroll the window as usual. */
.shell {
  min-height: 100vh;
  background-color: var(--bg);
}

/* Margins rather than flex gap, so a panel sliding to zero width leaves no gap */
.shell--desktop {
  display: flex;
  align-items: flex-start;
  height: 100vh;
  padding: var(--frame-gap);
  overflow: hidden;
}

/* Rail + sidebar, side by side */
.panels {
  position: sticky;
  top: var(--frame-gap);
  z-index: 6;
  display: flex;
  flex-shrink: 0;
  max-width: calc(var(--rail-width) + var(--rail-gap));
}

/* Rail: keeps 64px in the layout; its panel widens over the sidebar */
.rail {
  position: relative;
  z-index: 3;
  flex-shrink: 0;
  width: var(--rail-width);
  height: calc(100vh - 2 * var(--frame-gap));
  margin-right: var(--rail-gap);
}

.rail__panel {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  width: var(--rail-width);
  padding: 14px 5px 10px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background-color: var(--surface);
  transition: width 140ms var(--ease), box-shadow 140ms var(--ease);
}

.rail__panel--open {
  width: 248px;
  box-shadow: var(--shadow-pop);
}

.rail ::v-deep .rail__row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 44px;
  border-radius: 14px;
  color: var(--text-2);
  font-size: 15px;
  text-align: left;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color var(--duration) var(--ease), color var(--duration) var(--ease);
}

.rail ::v-deep .rail__item:hover {
  background-color: var(--hover);
  color: var(--text);
}

.rail ::v-deep .rail__item:focus-visible,
.rail__head:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.rail__item--active,
.rail__item--active:hover {
  background-color: var(--accent-soft) !important;
  color: var(--accent) !important;
}

.rail ::v-deep .rail__icon {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
}

.rail ::v-deep .rail__icon .v-icon {
  color: inherit !important;
}

/* Labels fade in as the panel opens */
.rail ::v-deep .rail__label {
  min-width: 0;
  opacity: 0;
  transition: opacity 100ms var(--ease);
}

.rail__panel--open ::v-deep .rail__label {
  opacity: 1;
}

.rail ::v-deep .rail__chev {
  margin-left: auto;
  margin-right: 10px;
  color: var(--text-3) !important;
}

.rail ::v-deep .notif-count {
  margin-left: auto;
  margin-right: 10px;
}

.rail__head {
  margin-bottom: 20px;
  color: var(--text);
}

.rail__logo {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  margin: 2px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background-color: var(--surface);
}

.rail__head-text {
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.rail__org {
  font-size: 15px;
  font-weight: 500;
}

.rail__sub {
  font-size: 13px;
  color: var(--text-3);
}

.rail__areas {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* Bottom card: grey only when open */
.rail__card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  /* Same padding open or closed, so the icons don't shift */
  margin: 0 -3px 8px;
  padding: 4px 3px;
  border-radius: 16px;
  transition: background-color 140ms var(--ease);
}

.rail__panel--open .rail__card {
  background-color: var(--surface-2);
}

/* The icon column's extras (sidebar hidden) reuse the rail button look */
.frame__mini ::v-deep .rail__btn.v-btn {
  width: 44px;
  height: 44px;
  border-radius: 14px !important;
  color: var(--text-3);
}

.frame__mini ::v-deep .rail__btn.v-btn:hover {
  background-color: var(--hover);
  color: var(--text);
}

.frame__mini ::v-deep .rail__btn.v-btn::before {
  opacity: 0 !important;
}

/* Sidebar inside the page card */
.frame__side {
  flex-shrink: 0;
  width: var(--sidebar-width);
  height: 100%;
  overflow: hidden;
  border-right: 1px solid var(--border);
}

.frame__side > * {
  width: calc(var(--sidebar-width) - 1px);
}

.frame__side.panel-enter,
.frame__side.panel-leave-to {
  border-right-width: 0 !important;
}

/* Content keeps its width while its panel slides, so nothing reflows */
.frame__mini > * {
  flex-shrink: 0;
}
.frame__mini > * {
  width: 83px;
}

/* Rail, sidebar and icon column slide in and out */
.panel-enter-active,
.panel-leave-active {
  transition: width 220ms var(--ease), margin 220ms var(--ease), opacity 160ms var(--ease),
    border-width 220ms var(--ease);
}
.panel-enter,
.panel-leave-to {
  width: 0 !important;
  margin-right: 0 !important;
  border-width: 0 !important;
  opacity: 0;
}
/* The column inside the page card: no margin, keeps the page edge clean */
.frame__mini.panel-enter,
.frame__mini.panel-leave-to {
  border-right-width: 0 !important;
}

/* Assistant card, docked right of the page (desktop) */
.dock {
  flex-shrink: 0;
  width: 400px;
  height: calc(100vh - 2 * var(--frame-gap));
  margin-left: var(--rail-gap);
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background-color: var(--surface);
}

.dock > * {
  width: 398px;
}

.dock-enter-active,
.dock-leave-active {
  transition: width 220ms var(--ease), margin 220ms var(--ease), opacity 160ms var(--ease),
    border-width 220ms var(--ease);
}

.dock-enter,
.dock-leave-to {
  width: 0 !important;
  margin-left: 0 !important;
  border-width: 0 !important;
  opacity: 0;
}

/* Page card */
.frame {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 100vh;
  background-color: var(--surface);
}

.shell--desktop .frame {
  height: calc(100vh - 2 * var(--frame-gap));
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}

/* Hidden sidebar: icon column inside the page card */
.frame__mini {
  flex-shrink: 0;
  width: 84px;
  overflow: hidden;
  height: 100%;
  border-right: 1px solid var(--border);
}

.frame__main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

/* The scrolling page area (desktop) */
.shell--desktop .frame__main {
  height: 100%;
  overflow-y: auto;
  /* Vertical only: "contain" on x too blocks Chrome's swipe back/forward */
  overscroll-behavior-y: contain;
  overscroll-behavior-x: auto;
}

/* Top bar */
.topbar {
  position: sticky;
  top: 0;
  z-index: 5;
  /* The page area is a fixed-height column: never squash the bar */
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: var(--topbar-height);
  padding: 0 16px;
  background-color: var(--surface);
  border-bottom: 1px solid var(--border);
}

.shell--desktop .topbar {
  top: 0;
  padding: 0 var(--page-gutter);
  border-bottom-color: transparent;
  border-radius: 0;
  transition: border-color var(--duration) var(--ease);
}

.shell--desktop .frame__main--scrolled .topbar {
  border-bottom-color: var(--border);
}

.shell--desktop .frame__main--joined .topbar {
  border-top-left-radius: 0;
}



.topbar__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Top bar pills: "Ask AI" (grey, gradient orb) and
   "About this page" (soft rose tint) */
.tb-pill {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
  height: 40px;
  padding: 0 18px 0 8px;
  border-radius: var(--radius-pill);
  font-size: 15px;
  font-weight: 400;
  white-space: nowrap;
  transition: background-color var(--duration) var(--ease), color var(--duration) var(--ease);
}

.tb-pill:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.tb-pill--soft {
  background-color: var(--surface-2);
  color: var(--text);
}

.tb-pill--soft:hover {
  background-color: var(--border);
}

/* "About this page": glass pill (DESIGN button-glass-pill) */
.tb-pill--tint {
  padding-left: 16px;
  border: 1px solid var(--border-strong);
  background-color: var(--surface-2);
  color: var(--text);
}

.tb-pill--tint:hover {
  border-color: var(--border-chip);
  background-color: var(--surface);
}

.tb-pill--tint .v-icon {
  color: inherit !important;
}


/* Phones: round icon-only pills */
.tb-pill--icon {
  justify-content: center;
  width: 40px;
  padding: 0;
}

.tb-orb {
  flex-shrink: 0;
  width: 26px;
  height: 26px;
  border: 2px solid var(--surface);
  border-radius: 50%;
  background: linear-gradient(135deg, var(--ds-primary) 0%, #7ea2ec 55%, var(--ds-sky-haze) 100%);
  box-shadow: 0 0 0 1px var(--border);
}

.new-dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: var(--info);
  box-shadow: 0 0 0 2px var(--surface);
}

.crumbs {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
  font-size: 15px;
  white-space: nowrap;
}

.crumbs__link {
  color: var(--text-3) !important;
  text-decoration: none;
  transition: color var(--duration) var(--ease);
}

.crumbs__link:hover {
  color: var(--text) !important;
}

.crumbs__current {
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text);
  font-weight: 500;
}

.crumbs__sep {
  color: var(--border-strong);
}

/* Page: centred, generous margins */
.app-content {
  flex-shrink: 0;
  width: 100%;
  padding: 16px 16px 40px;
}

.app-page {
  min-height: calc(100vh - var(--topbar-height) - 120px);
}

/* Desktop: top bar and page share one gutter, so the breadcrumb and the
   page's left edge (and the actions and its right edge) line up with the
   sidebar open or closed. Past --content-max the gutter grows to centre it. */
.shell--desktop .frame__main {
  --page-gutter: max(32px, calc((100% - var(--content-max)) / 2));
}

.shell--desktop .app-content {
  padding: 24px var(--page-gutter) 56px;
}

.side-drawer {
  background-color: var(--surface) !important;
}
</style>
