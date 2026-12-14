<template>
  <div>
    <ThingsToKnow feature="leads" />

    <!-- HEADER -->
    <PageHeader
      title="Leads"
      subtitle="With sales mode on, the bot scores every conversation by how close the customer is to buying. Hottest first."
    >
      <v-btn outlined small :loading="loading" @click="load">
        <v-icon left size="14">$refresh-cw</v-icon>
        Refresh
      </v-btn>
    </PageHeader>

    <!-- FILTER BAR -->
    <div class="bar">
      <div class="stages" role="group" aria-label="Stage">
        <button
          type="button"
          class="stage"
          :class="{ 'stage--on': !filters.stage.length }"
          :aria-pressed="String(!filters.stage.length)"
          @click="clearStages"
        >
          All stages
        </button>
        <button
          v-for="s in stageChips"
          :key="s.value"
          type="button"
          class="stage"
          :class="{ 'stage--on': filters.stage.includes(s.value) }"
          :aria-pressed="String(filters.stage.includes(s.value))"
          :title="s.help"
          @click="toggleStage(s.value)"
        >
          <span class="stage__dot" :class="`tone--${stageTone(s.value)}`" />
          {{ s.label }}
        </button>
      </div>

      <div class="selects">
        <v-select
          v-model="filters.platform"
          :items="platformItems"
          placeholder="All channels"
          aria-label="Channel"
          outlined
          dense
          clearable
          hide-details
          class="select"
          @change="applyFilters"
        />
        <v-select
          v-model="filters.minScore"
          :items="SCORE_CHOICES"
          aria-label="Score"
          outlined
          dense
          hide-details
          class="select"
          @change="applyFilters"
        />
        <v-select
          v-model="filters.days"
          :items="DAY_CHOICES"
          aria-label="Last active"
          outlined
          dense
          hide-details
          class="select"
          @change="applyFilters"
        />
      </div>
    </div>

    <v-alert v-if="error" type="error" text>{{ error }}</v-alert>

    <!-- LIST -->
    <v-card outlined class="list">
      <v-data-iterator
        :items="items"
        :loading="loading"
        :server-items-length="total"
        :options.sync="options"
        :footer-props="{ 'items-per-page-options': [25, 50, 100] }"
        item-key="_id"
        disable-sort
      >
        <template #loading>
          <SkeletonView variant="list" :rows="6" :card="false" />
        </template>

        <template #no-data>
          <EmptyState
            icon="$handshake"
            title="No leads here yet"
            :text="
              filtersActive
                ? 'Nothing matches these filters. Try another stage, channel or score.'
                : canManageSettings
                ? 'Leads appear once sales mode is switched on and published in Bot behaviour.'
                : 'Leads appear here once sales mode is on.'
            "
          >
            <v-btn v-if="filtersActive" outlined small @click="resetFilters">Clear filters</v-btn>
            <v-btn v-else-if="canManageSettings" outlined small to="/dashboard/bot-profile?tab=sales">
              Open sales settings
            </v-btn>
          </EmptyState>
        </template>

        <template #default="{ items: rows }">
          <div role="list">
            <article v-for="item in rows" :key="item._id" class="lead" role="listitem">
              <!-- Score -->
              <div
                class="score"
                :class="`score--${scoreTone(score(item))}`"
                :title="`Lead score ${score(item)} out of 100`"
              >
                <span class="tabular">{{ score(item) }}</span>
                <v-icon
                  v-if="item.lead && item.lead.hotAt"
                  size="14"
                  class="score__flame"
                  :title="`Turned hot ${formatDate(item.lead.hotAt)}`"
                >
                  $flame
                </v-icon>
              </div>

              <!-- Who and what -->
              <div class="lead__main">
                <div class="lead__top">
                  <span class="lead__name tabular">{{ item.phone || "Number not known" }}</span>
                  <v-btn
                    v-if="item.phone"
                    icon
                    x-small
                    class="lead__copy"
                    :aria-label="`Copy ${item.phone}`"
                    :title="copiedId === item._id ? 'Copied' : 'Copy number'"
                    @click="copyPhone(item)"
                  >
                    <v-icon size="14">{{ copiedId === item._id ? "$check" : "$copy" }}</v-icon>
                  </v-btn>
                  <span class="pill" :class="`tone--${stageTone(item.lead && item.lead.stage)}`">
                    {{ stage(item).label }}
                  </span>
                </div>
                <div class="lead__channel muted">
                  <v-icon size="13" :color="channelInfo(item.platform).color">
                    {{ channelInfo(item.platform).icon }}
                  </v-icon>
                  {{ channelInfo(item.platform).label }}
                </div>
                <div v-if="leadWants(item.lead)" class="lead__wants">{{ leadWants(item.lead) }}</div>
                <div v-if="item.summary" class="lead__summary">{{ item.summary }}</div>
              </div>

              <!-- Next step -->
              <div class="lead__next">
                <div class="label">Next step</div>
                <div class="lead__step">{{ (item.lead && item.lead.nextStep) || "—" }}</div>
                <div v-if="item.lead && item.lead.linkSentAt" class="lead__link">
                  <v-icon size="12">$link</v-icon>
                  Link sent<template v-if="item.lead.linkAmount"> · {{ formatMoney(item.lead.linkAmount) }}</template>
                </div>
              </div>

              <!-- When + open -->
              <div class="lead__side">
                <div class="lead__date tabular text-no-wrap">{{ activityDate(item.lastActivityAt) }}</div>
                <div class="lead__state muted">
                  <span class="dot" :class="item.open ? 'dot--on' : ''" />
                  {{ item.open ? "Ongoing" : "Ended" }}
                </div>
                <v-btn small text class="lead__open" :to="`/dashboard/chat/${encodeURIComponent(item.chatId)}`">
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
import { channelInfo } from "@/utils/actions";
import {
  PLATFORMS,
  STAGES,
  formatMoney,
  leadWants,
  listLeads,
  scoreColor,
  stageInfo,
} from "@/utils/leads";
import SkeletonView from "@/components/ui/SkeletonView.vue";

const DAY_CHOICES = [
  { value: 7, text: "Last 7 days" },
  { value: 30, text: "Last 30 days" },
  { value: 90, text: "Last 90 days" },
];

const SCORE_CHOICES = [
  { value: 0, text: "Any score" },
  { value: 40, text: "40 and up" },
  { value: 70, text: "70 and up (hot by default)" },
  { value: 90, text: "90 and up" },
];

// Colour per stage (tone-- classes in the styles below)
const STAGE_TONE = {
  browsing: "muted",
  interested: "info",
  qualified: "violet",
  checkout: "warn",
  won: "good",
  lost: "muted",
};

const fromQuery = (q) => ({
  stage: q.stage ? String(q.stage).split(",") : [],
  platform: q.platform || null,
  days: Number(q.days) || 30,
  minScore: Number(q.minScore) || 0,
});

export default {
  name: "LeadsPage",

  components: { SkeletonView, ThingsToKnow, PageHeader, EmptyState },

  data() {
    return {
      // Lead whose number was just copied (shows a tick for a moment)
      copiedId: null,
      DAY_CHOICES,
      SCORE_CHOICES,
      items: [],
      total: 0,
      loading: false,
      error: "",
      perms: null,
      filters: fromQuery(this.$route.query),
      options: { page: 1, itemsPerPage: 25 },
    };
  },

  computed: {
    stageChips() {
      return Object.entries(STAGES).map(([value, s]) => ({ value, ...s }));
    },
    platformItems() {
      return Object.entries(PLATFORMS).map(([value, text]) => ({ value, text }));
    },
    filtersActive() {
      const f = this.filters;
      return !!(f.stage.length || f.platform || f.minScore || f.days !== 30);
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
    // Last activity as "12 Dec 2026, 1:42 PM"
    activityDate(value) {
      if (!value) return "—";
      const d = new Date(value);
      const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
      const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
      return `${date}, ${time}`;
    },

    async copyPhone(item) {
      try {
        // Copy the local number: drop the India code (+91 / 91) in front
        const digits = String(item.phone).replace(/[^\d]/g, "");
        const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
        await navigator.clipboard.writeText(local || item.phone);
        this.copiedId = item._id;
        this.$toast.success("Number copied");
        setTimeout(() => {
          if (this.copiedId === item._id) this.copiedId = null;
        }, 1500);
      } catch (e) {
        this.$toast.error("Couldn't copy the number");
      }
    },

    channelInfo,
    formatDate,
    formatMoney,
    leadWants,
    scoreColor,
    stage: (item) => stageInfo(item.lead?.stage),
    score: (item) => item.lead?.score || 0,

    stageTone: (stage) => STAGE_TONE[stage] || "muted",

    // hot (70+, the default hot line), warm (40+), cool
    scoreTone: (value) => (value >= 70 ? "hot" : value >= 40 ? "warm" : "cool"),

    toggleStage(value) {
      const list = this.filters.stage;
      this.filters.stage = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
      this.applyFilters();
    },

    clearStages() {
      if (!this.filters.stage.length) return;
      this.filters.stage = [];
      this.applyFilters();
    },

    resetFilters() {
      this.filters = { stage: [], platform: null, days: 30, minScore: 0 };
      this.applyFilters();
    },

    applyFilters() {
      const query = {};
      if (this.filters.stage.length) query.stage = this.filters.stage.join(",");
      if (this.filters.platform) query.platform = this.filters.platform;
      if (this.filters.days !== 30) query.days = String(this.filters.days);
      if (this.filters.minScore) query.minScore = String(this.filters.minScore);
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
      if (this.filters.stage.length) params.stage = this.filters.stage.join(",");
      if (this.filters.platform) params.platform = this.filters.platform;
      if (this.filters.minScore) params.minScore = this.filters.minScore;
      try {
        const data = await listLeads(params);
        this.items = data.items || [];
        this.total = data.total || 0;
      } catch (err) {
        this.error = apiError(err, "Failed to load leads");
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

.stages {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.stage {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  color: var(--text-2);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color var(--duration) var(--ease), border-color var(--duration) var(--ease),
    color var(--duration) var(--ease);
}

.stage:hover {
  border-color: var(--border-strong);
  color: var(--text);
}

.stage--on,
.stage--on:hover {
  border-color: var(--accent-fill);
  background-color: var(--accent-fill);
  color: var(--accent-contrast);
}

.stage:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.stage__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.stage--on .stage__dot {
  box-shadow: 0 0 0 2px var(--accent-fill);
}

.selects {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.select {
  width: 168px;
  flex: 0 0 168px;
}

/* List */
.list {
  overflow: hidden;
}

.lead {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr) 220px 150px;
  gap: 8px 24px;
  align-items: start;
  padding: 18px 20px;
  border-bottom: 1px solid var(--border);
  transition: background-color var(--duration) var(--ease);
}

.lead:last-child {
  border-bottom: 0;
}

.lead:hover {
  background-color: var(--hover);
}

/* Score badge */
.score {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 14px;
  font-size: 17px;
  font-weight: 600;
}

.score--hot {
  background-color: var(--orange-soft);
  color: var(--orange-text);
}

.score--warm {
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.score--cool {
  background-color: var(--surface-2);
  color: var(--text-3);
}


.score__flame {
  position: absolute;
  top: -6px;
  right: -6px;
  padding: 2px;
  border-radius: 50%;
  background-color: var(--surface);
  color: var(--orange) !important;
  box-shadow: 0 0 0 1px var(--border);
}

/* Who and what */
.lead__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.lead__copy {
  margin-left: -4px;
  color: var(--text-3) !important;
}

.lead__name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.lead__channel {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
}

.lead__wants {
  margin-top: 8px;
  color: var(--text);
  font-size: 14px;
  font-weight: 500;
}

.lead__summary {
  display: -webkit-box;
  max-width: 640px;
  margin-top: 4px;
  overflow: hidden;
  color: var(--text-2);
  font-size: 14px;
  line-height: 1.5;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

/* Next step */
.label {
  margin-bottom: 2px;
  color: var(--text-3);
  font-size: 12px;
  font-weight: 500;
}

.lead__step {
  color: var(--text);
  font-size: 14px;
}

.lead__link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 6px;
  padding: 1px 8px;
  border-radius: var(--radius-pill);
  background-color: var(--success-soft);
  color: var(--success-text);
  font-size: 12px;
  font-weight: 500;
}

.lead__link .v-icon {
  color: inherit !important;
}

/* When + open */
.lead__date {
  color: var(--text);
  font-weight: 500;
}

.lead__side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  color: var(--text-2);
  font-size: 14px;
  text-align: right;
}

.lead__state {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: var(--text-3);
}

.dot--on {
  background-color: var(--success);
}

.lead__open {
  margin: 6px -12px 0 0;
}

/* Pills and tones (stage colours) */
.pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 10px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
}

.pill.tone--good {
  background-color: var(--success-soft);
  color: var(--success-text);
}

.pill.tone--info {
  background-color: var(--info-soft);
  color: var(--info-text);
}

.pill.tone--warn {
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.pill.tone--violet {
  background-color: var(--violet-soft);
  color: var(--violet-text);
}


.pill.tone--muted {
  background-color: var(--surface-2);
  color: var(--text-2);
}

.stage__dot.tone--good {
  background-color: var(--success);
}

.stage__dot.tone--info {
  background-color: var(--info);
}

.stage__dot.tone--warn {
  background-color: var(--warning);
}

.stage__dot.tone--violet {
  background-color: var(--violet);
}

.stage__dot.tone--muted {
  background-color: var(--text-3);
}

.list ::v-deep .v-data-footer {
  padding: 4px 12px;
}

@media (max-width: 1263px) {
  .lead {
    grid-template-columns: 52px minmax(0, 1fr) 200px;
  }
  .lead__side {
    grid-column: 2 / -1;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 14px;
    text-align: left;
  }
  .lead__open {
    margin: 0 0 0 auto;
  }
}

@media (max-width: 767px) {
  /* Stage pills: one row that scrolls sideways, edge to edge */
  .stages {
    flex-wrap: nowrap;
    width: calc(100% + 32px);
    margin: 0 -16px;
    padding: 2px 16px;
    overflow-x: auto;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }
  .stages::-webkit-scrollbar {
    display: none;
  }
  .stage {
    flex-shrink: 0;
  }
  .lead {
    grid-template-columns: 48px minmax(0, 1fr);
    gap: 10px 14px;
    padding: 16px;
  }
  .lead__next {
    grid-column: 2 / -1;
  }
  .selects {
    width: 100%;
  }
  .select {
    flex: 1 1 140px;
    width: auto;
  }
}
</style>
