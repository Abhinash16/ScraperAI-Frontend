<template>
  <div>
    <ThingsToKnow feature="leads" />

    <!-- HEADER -->
    <PageHeader
      title="Follow-ups"
      subtitle="Customers who were close to buying and went quiet on WhatsApp, and the messages the bot sent them. Newest first."
    >
      <v-btn outlined small :loading="loading" @click="load">
        <v-icon left size="14">$refresh-cw</v-icon>
        Refresh
      </v-btn>
    </PageHeader>

    <!-- FILTER BAR -->
    <div class="bar">
      <div class="tabs" role="tablist" aria-label="Status">
        <button
          v-for="t in statusTabs"
          :key="t.value || 'all'"
          type="button"
          role="tab"
          :aria-selected="String(filters.status === t.value)"
          class="tab"
          :class="{ 'tab--on': filters.status === t.value }"
          @click="setStatus(t.value)"
        >
          {{ t.label }}
        </button>
      </div>
      <v-select
        v-model="filters.days"
        :items="DAY_CHOICES"
        aria-label="Started"
        prefix="Started:"
        outlined
        dense
        hide-details
        class="period"
        @change="applyFilters"
      />
    </div>

    <v-alert v-if="error" type="error" text>{{ error }}</v-alert>

    <!-- LIST -->
    <v-card outlined class="list">
      <v-data-iterator
        :items="items"
        :loading="loading"
        :server-items-length="total"
        :options.sync="options"
        :footer-props="{ 'items-per-page-options': [20, 50, 100] }"
        item-key="_id"
        disable-sort
      >
        <template #loading>
          <div class="pa-4">
            <v-skeleton-loader v-for="n in 4" :key="n" type="list-item-three-line" />
          </div>
        </template>

        <template #no-data>
          <EmptyState
            icon="$calendar-clock"
            :title="filters.status ? 'No follow-ups with this status' : 'No follow-ups in this period'"
            :text="
              canManageSettings
                ? 'The bot follows up once follow-ups are switched on under sales mode and published.'
                : 'Follow-ups the bot sends to quiet customers show up here.'
            "
          >
            <v-btn v-if="filters.status" outlined small @click="setStatus(null)">Show all</v-btn>
            <v-btn v-else-if="canManageSettings" outlined small to="/dashboard/bot-profile?tab=sales">
              Open sales settings
            </v-btn>
          </EmptyState>
        </template>

        <template #default="{ items: rows }">
          <div role="list">
            <article v-for="item in rows" :key="item._id" class="fu" role="listitem">
              <!-- Customer -->
              <div class="fu__who">
                <div class="fu__name tabular">{{ item.phone || "Number not known" }}</div>
                <span
                  v-if="item.leadAtStart && item.leadAtStart.stage"
                  class="pill"
                  :class="`tone--${stageTone(item.leadAtStart.stage)}`"
                  title="Lead stage when the first follow-up was due"
                >
                  {{ stageInfo(item.leadAtStart.stage).label }}
                </span>
                <div v-if="leadWants(item.leadAtStart)" class="fu__wants">{{ leadWants(item.leadAtStart) }}</div>
                <div v-if="item.leadAtStart && item.leadAtStart.objection" class="fu__concern">
                  <span class="label">Concern</span>
                  {{ item.leadAtStart.objection }}
                </div>
              </div>

              <!-- What the bot sent: a small timeline -->
              <div class="fu__msgs">
                <div class="label mb-2">What the bot sent</div>
                <div v-if="item.status === 'holdout'" class="muted">
                  Not followed up: picked for the holdout, to compare with.
                </div>
                <div v-else-if="!(item.nudges || []).length" class="muted">Nothing sent yet.</div>
                <ol v-else class="timeline">
                  <li v-for="(nudge, i) in item.nudges" :key="i" class="nudge">
                    <span class="nudge__dot" :class="`nudge__dot--${nudge.status}`" aria-hidden="true" />
                    <div class="nudge__head">
                      <span class="nudge__trigger">{{ triggerLabel(nudge.trigger) }}</span>
                      <span class="muted">{{ formatDate(nudge.at) }}</span>
                      <span
                        v-if="nudge.status !== 'sent'"
                        class="pill"
                        :class="nudge.status === 'failed' ? 'tone--bad' : 'tone--muted'"
                      >
                        {{ nudge.status === "failed" ? "Not delivered" : "Not sent" }}
                      </span>
                    </div>
                    <div v-if="nudge.text" class="nudge__text">{{ nudge.text }}</div>
                    <div v-if="(nudge.urgency || []).length || nudge.cta" class="nudge__tags">
                      <span
                        v-for="u in nudge.urgency || []"
                        :key="u"
                        class="pill tone--warn"
                        title="A real reason to act now that the bot checked for this customer"
                      >
                        {{ urgencyLabel(u) }}
                      </span>
                      <span v-if="nudge.cta === 'book'" class="pill tone--info">Asked to reply BOOK</span>
                    </div>
                    <div v-if="nudge.reason && nudge.status !== 'sent'" class="muted mt-1">{{ nudge.reason }}</div>
                  </li>
                </ol>
              </div>

              <!-- Result -->
              <div class="fu__result">
                <span class="pill" :class="`tone--${statusTone(item.status)}`">
                  {{ followUpStatus(item.status).label }}
                </span>
                <div v-if="item.repliedAt" class="good-line">
                  <v-icon size="12">$check</v-icon>
                  Replied {{ formatDate(item.repliedAt) }}
                </div>
                <div v-if="item.wonAt" class="good-line good-line--strong">
                  Paid<template v-if="item.revenue"> · {{ formatMoney(item.revenue) }}</template>
                </div>
                <div v-if="item.stopReason" class="muted">
                  {{ stopLabel(item.stopReason) }}
                  <template v-if="item.stopReason === 'writer_declined' && declinedReason(item)">
                    : {{ declinedReason(item) }}
                  </template>
                </div>
                <v-btn small text class="fu__open" :to="`/dashboard/chat/${encodeURIComponent(item.chatId)}`">
                  Open chat
                  <v-icon right size="14">$arrow-right</v-icon>
                </v-btn>
              </div>
            </article>
          </div>
        </template>
      </v-data-iterator>
    </v-card>
  </div>
</template>

<script>
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import { apiError, can, formatDate, loadMyPermissions } from "@/utils/knowledge";
import {
  FOLLOW_UP_STATUS,
  followUpStatus,
  formatMoney,
  leadWants,
  listFollowUps,
  stageInfo,
  stopLabel,
  triggerLabel,
  urgencyLabel,
} from "@/utils/leads";

const DAY_CHOICES = [
  { value: 7, text: "Last 7 days" },
  { value: 30, text: "Last 30 days" },
  { value: 90, text: "Last 90 days" },
];

// Badge colours (tone-- classes in the styles below)
const STATUS_TONE = { active: "info", done: "good", stopped: "muted", holdout: "muted" };
const STAGE_TONE = {
  browsing: "muted",
  interested: "info",
  qualified: "violet",
  checkout: "warn",
  won: "good",
  lost: "muted",
};

const fromQuery = (q) => ({
  status: FOLLOW_UP_STATUS[q.status] ? q.status : null,
  days: Number(q.days) || 30,
});

export default {
  name: "FollowUpsPage",

  components: { ThingsToKnow, PageHeader, EmptyState },

  data() {
    return {
      DAY_CHOICES,
      items: [],
      total: 0,
      loading: false,
      error: "",
      perms: null,
      filters: fromQuery(this.$route.query),
      options: { page: 1, itemsPerPage: 20 },
    };
  },

  computed: {
    statusTabs() {
      const tabs = Object.entries(FOLLOW_UP_STATUS).map(([value, s]) => ({
        value,
        label: value === "holdout" ? "Holdout" : s.label,
      }));
      return [{ value: null, label: "All" }, ...tabs];
    },
    canManageSettings() {
      return can(this.perms || [], "settings:manage");
    },
  },

  watch: {
    options: { deep: true, handler: "load" },
    "$route.query"(q) {
      this.filters = fromQuery(q);
      if (this.options.page !== 1) this.options = { ...this.options, page: 1 };
      else this.load();
    },
  },

  created() {
    loadMyPermissions()
      .then((p) => (this.perms = p))
      .catch(() => {});
  },

  methods: {
    formatDate,
    formatMoney,
    leadWants,
    stageInfo,
    stopLabel,
    triggerLabel,
    urgencyLabel,
    followUpStatus,

    // The writer's reason on the nudge it declined to send
    declinedReason(item) {
      const skipped = [...(item.nudges || [])].reverse().find((n) => n.status === "skipped" && n.reason);
      return skipped ? skipped.reason : "";
    },

    statusTone: (status) => STATUS_TONE[status] || "muted",
    stageTone: (stage) => STAGE_TONE[stage] || "muted",

    setStatus(value) {
      if (this.filters.status === value) return;
      this.filters.status = value;
      this.applyFilters();
    },

    applyFilters() {
      const query = {};
      if (this.filters.status) query.status = this.filters.status;
      if (this.filters.days !== 30) query.days = String(this.filters.days);
      if (JSON.stringify(query) === JSON.stringify(this.$route.query)) return;
      this.$router.replace({ query }).catch(() => {});
    },

    async load() {
      this.loading = true;
      this.error = "";
      const { page, itemsPerPage } = this.options;
      const params = {
        days: this.filters.days,
        limit: itemsPerPage,
        offset: (page - 1) * itemsPerPage,
      };
      if (this.filters.status) params.status = this.filters.status;
      try {
        const data = await listFollowUps(params);
        this.items = data.items || [];
        this.total = data.total || 0;
      } catch (err) {
        this.error = apiError(err, "Failed to load follow-ups");
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped>
/* Filter bar */
.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.tabs {
  display: flex;
  gap: 2px;
  max-width: 100%;
  padding: 4px;
  overflow-x: auto;
  border-radius: var(--radius-pill);
  background-color: var(--surface-2);
  scrollbar-width: none;
}

.tabs::-webkit-scrollbar {
  display: none;
}

.tab {
  flex-shrink: 0;
  min-height: 34px;
  padding: 0 14px;
  border-radius: var(--radius-pill);
  color: var(--text-3);
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color var(--duration) var(--ease), color var(--duration) var(--ease);
}

.tab:hover {
  color: var(--text);
}

.tab--on,
.tab--on:hover {
  background-color: var(--surface);
  color: var(--text);
  box-shadow: 0 1px 2px rgba(24, 24, 27, 0.08);
}

.tab:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.period {
  width: 210px;
  flex: 0 0 210px;
}

/* List */
.list {
  overflow: hidden;
}

.fu {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr) 210px;
  gap: 12px 28px;
  padding: 20px;
  border-bottom: 1px solid var(--border);
}

.fu:last-child {
  border-bottom: 0;
}

.label {
  color: var(--text-3);
  font-size: 12px;
  font-weight: 500;
}

.fu__who {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.fu__name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.fu__wants {
  color: var(--text);
  font-size: 14px;
}

.fu__concern {
  color: var(--text-2);
  font-size: 13px;
}

.fu__concern .label {
  display: block;
}

/* Timeline of messages */
.timeline {
  margin: 0;
  padding: 0;
  list-style: none;
}

.nudge {
  position: relative;
  padding: 0 0 14px 20px;
}

.nudge:not(:last-child)::before {
  content: "";
  position: absolute;
  top: 14px;
  bottom: 0;
  left: 4px;
  width: 1px;
  background-color: var(--border);
}

.nudge:last-child {
  padding-bottom: 0;
}

.nudge__dot {
  position: absolute;
  top: 5px;
  left: 0;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background-color: var(--success);
}

.nudge__dot--failed {
  background-color: var(--error);
}

.nudge__dot--skipped,
.nudge__dot--cancelled {
  background-color: var(--text-3);
}

.nudge__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
}

.nudge__trigger {
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
}

.nudge__text {
  max-width: 600px;
  margin-top: 6px;
  padding: 10px 14px;
  border-radius: 12px;
  background-color: var(--surface-2);
  color: var(--text);
  font-size: 14px;
  white-space: pre-wrap;
}

.nudge__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
}

/* Result */
.fu__result {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
}

.good-line {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--success-text);
}

.good-line--strong {
  font-weight: 600;
}

.good-line .v-icon {
  color: inherit !important;
}

.fu__open {
  margin: 4px 0 0 -12px;
}

/* Pills */
.pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 10px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
}

.tone--good {
  background-color: var(--success-soft);
  color: var(--success-text);
}

.tone--info {
  background-color: var(--info-soft);
  color: var(--info-text);
}

.tone--warn {
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.tone--bad {
  background-color: var(--error-soft);
  color: var(--error-text);
}

.tone--violet {
  background-color: rgba(124, 58, 237, 0.1);
  color: #6d28d9;
}

.theme--dark .tone--violet {
  background-color: rgba(167, 139, 250, 0.16);
  color: #c4b5fd;
}

.tone--muted {
  background-color: var(--surface-2);
  color: var(--text-2);
}

.list ::v-deep .v-data-footer {
  padding: 4px 12px;
}

@media (max-width: 1263px) {
  .fu {
    grid-template-columns: 200px minmax(0, 1fr);
  }
  .fu__result {
    grid-column: 1 / -1;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 14px;
  }
  .fu__open {
    margin: 0 0 0 auto;
  }
}

@media (max-width: 767px) {
  .fu {
    grid-template-columns: minmax(0, 1fr);
    padding: 16px;
  }
  .period {
    width: 100%;
    flex-basis: 100%;
  }
}
</style>
