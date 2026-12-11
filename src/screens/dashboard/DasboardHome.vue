<template>
  <div class="home">
    <PageHeader :title="firstName ? `${greeting}, ${firstName}` : greeting">
      <template #subtitle>What needs you first, then everything else in one place.</template>
    </PageHeader>

    <!-- Before go-live the setup checklist comes first -->
    <v-card
      v-if="setupState && setupState.setup"
      outlined
      class="setup-card pa-5 mb-6"
    >
      <div class="d-flex flex-column flex-sm-row align-sm-center">
        <div class="flex-grow-1 mr-sm-6 mb-4 mb-sm-0">
          <div class="section-title">Setup in progress</div>
          <div class="muted mt-1">
            {{ setupProgress.done }} of {{ setupProgress.total }} steps done. Customers keep
            getting your current answers until you switch over.
          </div>
          <v-progress-linear
            :value="setupPercent"
            color="primary"
            background-color="primary lighten-4"
            height="4"
            rounded
            class="mt-3"
            :aria-label="`Setup ${setupPercent}% done`"
          />
        </div>
        <v-btn depressed color="primary" to="/dashboard/setup">
          Continue setup
          <v-icon right size="16">$arrow-right</v-icon>
        </v-btn>
      </div>
    </v-card>

    <ThingsToKnow feature="account-health" />

    <AccountHealthCard v-if="showHealth" class="mb-6" />

    <ActiveNoticeStrip
      v-if="perms && (can(perms, 'knowledge:read') || can(perms, 'notices:manage'))"
      class="mb-6"
    />

    <KnowledgeHealthCard
      v-if="perms && can(perms, 'knowledge:read')"
      :permissions="perms"
      compact
      class="mb-6"
    />

    <!-- Needs you -->
    <v-card v-if="showNeedsYou" outlined class="mb-8">
      <div class="card-head">
        <h2 class="section-title">Needs you</h2>
        <span v-if="needsYou.length" class="count-pill tabular">{{ needsYou.length }}</span>
      </div>

      <div v-if="counts === null" class="px-5 pb-4">
        <v-skeleton-loader v-for="n in 2" :key="n" type="list-item-two-line" />
      </div>

      <div v-else-if="needsYou.length" role="list">
        <div
          v-for="row in needsYou"
          :key="row.id"
          role="listitem"
          class="needs-row needs-row--border"
        >
          <span class="needs-dot" :class="`needs-dot--${row.tone}`" aria-hidden="true" />
          <div class="flex-grow-1 min-w-0 mr-3">
            <div class="text-body-2 font-weight-bold grey--text text--darken-4">{{ row.title }}</div>
            <div class="muted">{{ row.hint }}</div>
          </div>
          <v-btn small outlined class="flex-shrink-0" :to="row.to">
            {{ row.action }}
          </v-btn>
        </div>
      </div>

      <EmptyState
        v-else
        compact
        icon="$circle-check"
        title="All clear"
        text="The bot is handling everything. New problems will show up here."
        class="needs-row--border"
      />
    </v-card>

    <!-- Everything else, grouped like the sidebar -->
    <div v-if="perms === null">
      <v-skeleton-loader type="heading" class="mb-4" />
      <div class="tile-grid">
        <v-skeleton-loader v-for="n in 6" :key="n" type="list-item-avatar-two-line" />
      </div>
    </div>

    <template v-else>
      <section v-for="group in groups" :key="group.id" class="mb-8">
        <h2 class="section-title mb-2">{{ group.label }}</h2>
        <div class="tile-grid">
          <router-link
            v-for="item in group.items"
            :key="item.id"
            :to="item.to"
            class="tile"
          >
            <span class="tile__icon">
              <v-icon size="22">{{ item.icon }}</v-icon>
            </span>
            <span class="tile__text">
              <span class="tile__name">{{ item.name }}</span>
              <span class="tile__desc">{{ item.description }}</span>
            </span>
            <span
              v-if="badgeFor(item)"
              class="count-pill count-pill--alert tabular"
              :title="`${badgeFor(item)} ${item.badgeHint}`"
            >
              {{ badgeFor(item) }}
            </span>
            <v-icon size="16" class="tile__chev">$chevron-right</v-icon>
          </router-link>
        </div>
      </section>
    </template>
  </div>
</template>

<script>
import apiClient from "@/service/axios";
import { can } from "@/utils/knowledge";
import { BADGE, loadAttentionCounts, visibleGroups } from "@/utils/navigation";
import { checklistProgress, loadSetup } from "@/utils/setup";
import KnowledgeHealthCard from "@/components/knowledge/KnowledgeHealthCard.vue";
import ActiveNoticeStrip from "@/components/knowledge/ActiveNoticeStrip.vue";
import AccountHealthCard from "@/components/home/AccountHealthCard.vue";
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import { HEALTH_PERMISSIONS } from "@/utils/accountHealth";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";

const GROUP_STYLE = {
  operate: { label: "Operate" },
  improve: { label: "Improve" },
  connect: { label: "Connect" },
};

export default {
  name: "DashboardHome",

  components: {
    KnowledgeHealthCard,
    ActiveNoticeStrip,
    AccountHealthCard,
    ThingsToKnow,
    PageHeader,
    EmptyState,
  },

  data() {
    return {
      // Null until loaded; shortcuts with a permission stay hidden until then
      perms: null,
      user: null,
      setupState: null,
      // Null while loading
      counts: null,
    };
  },

  computed: {
    greeting() {
      const h = new Date().getHours();
      if (h < 12) return "Good morning";
      if (h < 17) return "Good afternoon";
      return "Good evening";
    },

    firstName() {
      return (this.user?.name || "").trim().split(/\s+/)[0] || "";
    },

    setupProgress() {
      return checklistProgress(this.setupState?.checklist);
    },

    setupPercent() {
      const { done, total } = this.setupProgress;
      return total ? Math.round((done / total) * 100) : 0;
    },

    groups() {
      return visibleGroups(this.perms)
        .map((g) => ({
          ...g,
          ...GROUP_STYLE[g.id],
          items: g.items.filter((i) => i.id !== "home"),
        }))
        .filter((g) => g.items.length);
    },

    showHealth() {
      return this.perms !== null && HEALTH_PERMISSIONS.some((p) => can(this.perms, p));
    },

    // Only things this user can act on, so hide the block without knowledge access
    showNeedsYou() {
      return this.perms !== null && can(this.perms, "knowledge:read");
    },

    // Sorted by urgency; rows with nothing pending are left out
    needsYou() {
      const c = this.counts || {};
      const rows = [];
      const blockers = c[BADGE.knowledgeBlockers];
      if (blockers) {
        rows.push({
          id: "blockers",
          tone: "error",
          title: `${blockers} knowledge ${blockers === 1 ? "item is" : "items are"} blocked`,
          hint: "Not live until someone reviews the problem found on publish.",
          action: "Review",
          to: "/dashboard/knowledge/issues",
        });
      }
      const gaps = c[BADGE.unanswered];
      if (gaps) {
        rows.push({
          id: "unanswered",
          tone: "warning",
          title: `${gaps} ${gaps === 1 ? "question" : "questions"} the bot couldn't answer`,
          hint: "Answer once and the bot learns it as an FAQ.",
          action: "Answer",
          to: "/dashboard/knowledge-gap",
        });
      }
      return rows;
    },
  },

  async created() {
    loadSetup().then((s) => (this.setupState = s));
    try {
      const { data } = await apiClient.get("/clients/currentUser");
      this.user = data.data?.user || null;
      this.perms = this.user?.roleId?.permissions || [];
    } catch {
      this.perms = [];
    }
    this.counts = this.showNeedsYou ? await loadAttentionCounts(this.perms) : {};
  },

  methods: {
    can,

    badgeFor(item) {
      return (item.badge && this.counts && this.counts[item.badge]) || 0;
    },
  },
};
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}

.setup-card {
  border-color: var(--border) !important;
}

.card-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 20px 12px;
}

.count-pill {
  min-width: 22px;
  padding: 1px 7px;
  border-radius: 999px;
  background-color: var(--surface-2);
  color: var(--text-2);
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
  text-align: center;
}

.count-pill--alert {
  background-color: var(--error-soft);
  color: var(--error-text);
}

.needs-row {
  display: flex;
  align-items: center;
  padding: 12px 20px;
}

.needs-row--border {
  border-top: 1px solid var(--border);
}

.needs-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  margin-right: 14px;
  border-radius: 50%;
}

.needs-dot--error {
  background-color: var(--error);
}

.needs-dot--warning {
  background-color: var(--warning);
}

/* Shortcut tiles: icon square + text, no card frame */
.tile-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 4px 24px;
}

.tile {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 76px;
  padding: 10px 12px 10px 10px;
  border-radius: var(--radius-lg);
  color: var(--text);
  text-decoration: none;
  transition: background-color var(--duration) var(--ease);
}

.tile:hover {
  background-color: var(--hover);
}

.tile:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 0;
}

.tile__icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background-color: var(--surface-2);
}

.tile__icon .v-icon {
  color: var(--text) !important;
}

.tile__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.tile__name {
  font-size: 15px;
  font-weight: 500;
}

.tile__desc {
  overflow: hidden;
  font-size: 14px;
  color: var(--text-3);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tile__chev {
  color: var(--text-3) !important;
  opacity: 0;
  transition: opacity var(--duration) var(--ease), transform var(--duration) var(--ease);
}

.tile:hover .tile__chev {
  opacity: 1;
  transform: translateX(2px);
}

@media (max-width: 599px) {
  .tile-grid {
    grid-template-columns: 1fr;
  }
}
</style>
