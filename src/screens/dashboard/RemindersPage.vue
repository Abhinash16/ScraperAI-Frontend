<template>
  <div>
    <ThingsToKnow feature="reminders" />

    <!-- HEADER -->
    <PageHeader
      title="Reminders"
      subtitle="When WhatsApp customers ask to hear back later (“message me tomorrow”, “I'll pay by evening”) and what the bot sent them."
    >
      <v-btn v-if="canManageSettings" outlined small to="/dashboard/bot-profile?tab=advanced">
        <v-icon left size="14">$settings</v-icon>
        Settings
      </v-btn>
      <v-btn outlined small :loading="loading" @click="load">
        <v-icon left size="14">$refresh-cw</v-icon>
        Refresh
      </v-btn>
    </PageHeader>

    <!-- FILTER BAR: status tabs with counts (whole period), period, replied -->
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
          <span class="tab__count tabular">{{ t.count }}</span>
        </button>
      </div>

      <div class="bar__right">
        <span v-if="counts.replied" class="replied" title="Customers who replied after a reminder was sent">
          <v-icon size="14">$message-circle-reply</v-icon>
          {{ counts.replied }} replied
        </span>
        <v-select
          v-model="filters.days"
          :items="DAY_CHOICES"
          aria-label="Period"
          outlined
          dense
          hide-details
          class="period"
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
        :footer-props="{ 'items-per-page-options': [20, 50, 100] }"
        item-key="_id"
        disable-sort
      >
        <template #loading>
          <SkeletonView variant="list" :rows="5" :avatar="false" :card="false" />
        </template>

        <template #no-data>
          <EmptyState
            icon="$alarm-clock"
            :title="filters.status ? 'No reminders with this status' : 'No reminders in this period'"
            :text="
              canManageSettings
                ? 'The bot sets reminders once they are switched on in Bot behaviour → Advanced.'
                : 'Reminders the bot sets for WhatsApp customers show up here.'
            "
          >
            <v-btn v-if="filters.status" outlined small @click="setStatus(null)">Show all</v-btn>
            <v-btn
              v-else-if="canManageSettings"
              outlined
              small
              to="/dashboard/bot-profile?tab=advanced"
            >
              Open settings
            </v-btn>
          </EmptyState>
        </template>

        <template #default="{ items: rows }">
          <div role="list">
            <article v-for="item in rows" :key="item._id" class="rem" role="listitem">
              <!-- When -->
              <div class="rem__when">
                <div class="rem__due tabular">{{ formatDue(item.dueAt) }}</div>
                <div v-if="item.sentAt" class="muted text-no-wrap">Sent {{ formatDue(item.sentAt) }}</div>
                <span
                  v-if="item.sentEarly"
                  class="pill pill--warn mt-1"
                  title="The time they asked for was after WhatsApp's 24-hour window, so it went out before the window closed, as an early heads-up"
                  >Sent early</span
                >
              </div>

              <!-- What -->
              <div class="rem__what">
                <div class="rem__about">
                  <span class="rem__title">{{ item.about || "Reminder" }}</span>
                  <span v-if="item.kind" class="pill pill--muted">{{ kindLabel(item.kind) }}</span>
                </div>
                <div class="rem__customer muted">
                  <v-icon size="13">$whatsapp</v-icon>
                  {{ item.phone ? formatPhone(item.phone) : "Number not known" }}
                </div>
                <div v-if="item.customerText" class="quote">“{{ item.customerText }}”</div>
                <div v-if="item.text" class="sent-text">
                  <div class="sent-text__label">What the bot sent</div>
                  {{ item.text }}
                </div>
              </div>

              <!-- Status + actions -->
              <div class="rem__side">
                <span class="pill" :class="`pill--${statusTone(item.status)}`">
                  {{ reminderStatus(item.status).label }}
                </span>
                <div v-if="reasonLabel(item)" class="reason muted">{{ reasonLabel(item) }}</div>
                <div v-if="item.repliedAt" class="rem__replied">
                  <v-icon size="12">$check</v-icon>
                  Replied {{ formatDue(item.repliedAt) }}
                </div>
                <div class="rem__actions">
                  <v-btn small text :to="`/dashboard/chat/${encodeURIComponent(item.chatId)}`">
                    Open chat
                    <v-icon right size="14">$arrow-right</v-icon>
                  </v-btn>
                  <v-btn
                    v-if="item.status === 'scheduled' && canReply"
                    small
                    text
                    color="error"
                    :loading="cancelling === item._id"
                    @click="cancel(item)"
                  >
                    Cancel
                  </v-btn>
                </div>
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
import { apiError, can, loadMyPermissions } from "@/utils/knowledge";
import { formatPhone } from "@/utils/identity";
import {
  REMINDER_STATUS,
  cancelReminder,
  formatDue,
  kindLabel,
  listReminders,
  reasonLabel,
  reminderStatus,
} from "@/utils/reminders";
import SkeletonView from "@/components/ui/SkeletonView.vue";

const DAY_CHOICES = [
  { value: 1, text: "Last 24 hours" },
  { value: 7, text: "Last 7 days" },
  { value: 30, text: "Last 30 days" },
  { value: 90, text: "Last 90 days" },
];

// Badge colour per status (pill classes in the styles below)
const STATUS_TONE = {
  scheduled: "info",
  sent: "good",
  skipped: "muted",
  cancelled: "muted",
  expired: "warn",
  failed: "bad",
};

const fromQuery = (q) => ({
  status: REMINDER_STATUS[q.status] ? q.status : null,
  days: DAY_CHOICES.some((d) => d.value === Number(q.days)) ? Number(q.days) : 7,
});

export default {
  name: "RemindersPage",

  components: { SkeletonView, ThingsToKnow, PageHeader, EmptyState },

  data() {
    return {
      DAY_CHOICES,
      items: [],
      total: 0,
      counts: {},
      loading: false,
      error: "",
      perms: null,
      cancelling: null,
      filters: fromQuery(this.$route.query),
      options: { page: 1, itemsPerPage: 20 },
    };
  },

  computed: {
    // "All" plus one tab per status, with its count for the whole period
    statusTabs() {
      const tabs = Object.entries(REMINDER_STATUS).map(([value, s]) => ({
        value,
        label: value === "skipped" ? "Not needed" : s.label,
        count: this.counts[value] || 0,
      }));
      const all = tabs.reduce((sum, t) => sum + t.count, 0);
      return [{ value: null, label: "All", count: all }, ...tabs];
    },
    canManageSettings() {
      return can(this.perms || [], "settings:manage");
    },
    canReply() {
      return can(this.perms || [], "chat:reply");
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
    formatDue,
    formatPhone,
    kindLabel,
    reasonLabel,
    reminderStatus,

    statusTone(status) {
      return STATUS_TONE[status] || "muted";
    },

    setStatus(value) {
      if (this.filters.status === value) return;
      this.filters.status = value;
      this.applyFilters();
    },

    applyFilters() {
      const query = {};
      if (this.filters.status) query.status = this.filters.status;
      if (this.filters.days !== 7) query.days = String(this.filters.days);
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
        const data = await listReminders(params);
        this.items = data.items || [];
        this.total = data.total || 0;
        this.counts = data.counts || {};
      } catch (err) {
        this.error = apiError(err, "Failed to load reminders");
      } finally {
        this.loading = false;
      }
    },

    async cancel(item) {
      this.cancelling = item._id;
      try {
        await cancelReminder(item._id);
        this.$toast.success("Reminder cancelled");
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't cancel the reminder. It may have been sent already."));
      } finally {
        this.cancelling = null;
        this.load();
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
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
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

.tab--on {
  background-color: var(--surface);
  color: var(--text);
  box-shadow: 0 1px 2px rgba(24, 24, 27, 0.08);
}

.tab:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.tab__count {
  min-width: 20px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  background-color: var(--border);
  color: var(--text-2);
  font-size: 12px;
  line-height: 18px;
  text-align: center;
}

.tab--on .tab__count {
  background-color: var(--accent-fill);
  color: var(--accent-contrast);
}

.bar__right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.replied {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--success-text);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
}

.replied .v-icon {
  color: inherit !important;
}

.period {
  width: 170px;
  flex: 0 0 170px;
}

/* List */
.list {
  overflow: hidden;
}

.rem {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr) 220px;
  gap: 8px 24px;
  padding: 18px 20px;
  border-bottom: 1px solid var(--border);
}

.rem:last-child {
  border-bottom: 0;
}

.rem__due {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}

.rem__about {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.rem__title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.rem__customer {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
}

.rem__customer .v-icon {
  color: var(--success) !important;
}

.quote {
  margin-top: 8px;
  color: var(--text-2);
  font-size: 14px;
  font-style: italic;
  white-space: pre-wrap;
}

.sent-text {
  max-width: 600px;
  margin-top: 10px;
  padding: 10px 14px;
  border-radius: 12px;
  background-color: var(--surface-2);
  color: var(--text);
  font-size: 14px;
  white-space: pre-wrap;
}

.sent-text__label {
  margin-bottom: 2px;
  color: var(--text-3);
  font-size: 12px;
  font-weight: 500;
  font-style: normal;
}

.rem__side {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.reason {
  white-space: pre-wrap;
}

.rem__replied {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--success-text);
  font-size: 13px;
}

.rem__replied .v-icon {
  color: inherit !important;
}

.rem__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 6px 0 0 -12px;
}

/* Pills */
.pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
}

.pill--good {
  background-color: var(--success-soft);
  color: var(--success-text);
}

.pill--warn {
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.pill--bad {
  background-color: var(--error-soft);
  color: var(--error-text);
}

.pill--info {
  background-color: var(--info-soft);
  color: var(--info-text);
}

.pill--muted {
  background-color: var(--surface-2);
  color: var(--text-2);
}

/* Footer (paging) */
.list ::v-deep .v-data-footer {
  padding: 4px 12px;
}

@media (max-width: 959px) {
  .rem {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    padding: 16px;
  }
  .rem__when {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
  }
}

@media (max-width: 599px) {
  .bar__right {
    width: 100%;
    justify-content: space-between;
  }
  .period {
    width: 160px;
    flex-basis: 160px;
  }
}
</style>
