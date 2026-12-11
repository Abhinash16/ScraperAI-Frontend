<template>
  <div>
    <ThingsToKnow feature="leads" />

    <!-- HEADER -->
    <PageHeader
      title="Deals"
      subtitle="Payments your own system reported to us, and whether the bot helped make them."
    >
      <v-btn outlined small :loading="loading" @click="load">
        <v-icon left size="14">$refresh-cw</v-icon>
        Refresh
      </v-btn>
    </PageHeader>

    <!-- How a payment counts -->
    <div class="note">
      <v-icon size="16" class="note__icon">$info</v-icon>
      <span>
        A payment counts for the bot when it was made within 30 days of the bot's payment link or of a
        chat with the bot. Payments reach us from your own booking system, not from this dashboard.
      </span>
    </div>

    <!-- FILTER BAR -->
    <div class="bar">
      <div class="tabs" role="tablist" aria-label="Did the bot help?">
        <button
          v-for="t in attributionTabs"
          :key="t.value || 'all'"
          type="button"
          role="tab"
          :aria-selected="String(filters.attribution === t.value)"
          class="tab"
          :class="{ 'tab--on': filters.attribution === t.value }"
          :title="t.title"
          @click="setAttribution(t.value)"
        >
          <span v-if="t.value" class="tab__dot" :class="`tone--${attrTone(t.value)}`" />
          {{ t.label }}
        </button>
      </div>
      <v-select
        v-model="filters.days"
        :items="DAY_CHOICES"
        aria-label="Paid in"
        prefix="Paid:"
        outlined
        dense
        hide-details
        class="period"
        @change="applyFilters"
      />
    </div>

    <v-alert v-if="error" type="error" text>{{ error }}</v-alert>

    <!-- TABLE -->
    <v-card outlined class="list">
      <v-data-table
        :headers="headers"
        :items="items"
        :loading="loading"
        :server-items-length="total"
        :options.sync="options"
        :footer-props="{ 'items-per-page-options': [25, 50, 100] }"
        item-key="_id"
        disable-sort
        class="deals"
      >
        <template #loading>
          <div class="pa-2">
            <v-skeleton-loader v-for="n in 4" :key="n" type="table-row" />
          </div>
        </template>

        <template #no-data>
          <EmptyState
            icon="$indian-rupee"
            title="No payments in this period"
            :text="
              filters.attribution
                ? 'Nothing matches this filter. Try All or a longer period.'
                : 'Payments your booking system reports show up here.'
            "
          >
            <v-btn v-if="filters.attribution" outlined small @click="setAttribution(null)">Show all</v-btn>
          </EmptyState>
        </template>

        <template #[`item.paidAt`]="{ item }">
          <span class="text-no-wrap tabular">{{ formatDate(item.paidAt) }}</span>
        </template>

        <template #[`item.reference`]="{ item }">
          <code v-if="item.reference" class="ref">{{ item.reference }}</code>
          <span v-else class="muted">—</span>
          <div class="muted mt-1">
            {{ kindLabel(item.kind) }}
            <template v-if="item.bookingId"> · booking {{ item.bookingId }}</template>
            <template v-if="item.extendId"> · extension {{ item.extendId }}</template>
          </div>
        </template>

        <template #[`item.phone`]="{ item }">
          <span class="text-no-wrap tabular">{{ item.phone || "—" }}</span>
        </template>

        <template #[`item.amount`]="{ item }">
          <span class="amount tabular">{{ formatMoney(item.amount, item.currency) || "—" }}</span>
        </template>

        <template #[`item.attribution`]="{ item }">
          <span class="pill" :class="`tone--${attrTone(item.attribution)}`">{{ attribution(item).label }}</span>
        </template>

        <template #[`item.chat`]="{ item }">
          <v-btn v-if="item.chatId" small text :to="`/dashboard/chat/${encodeURIComponent(item.chatId)}`">
            Open chat
            <v-icon right size="14">$arrow-right</v-icon>
          </v-btn>
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<script>
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import { apiError, formatDate } from "@/utils/knowledge";
import { ATTRIBUTION, DEAL_KINDS, formatMoney, listDeals } from "@/utils/leads";

const DAY_CHOICES = [
  { value: 7, text: "Last 7 days" },
  { value: 30, text: "Last 30 days" },
  { value: 90, text: "Last 90 days" },
];

// Pill colour and short tab name per attribution
const ATTR_TONE = { bot_link: "good", bot_conversation: "info", bot_assisted: "violet", none: "muted" };
const ATTR_SHORT = {
  bot_link: "Bot's link",
  bot_conversation: "Sales chat",
  bot_assisted: "Started by the bot",
  none: "Without the bot",
};

const fromQuery = (q) => ({
  days: Number(q.days) || 30,
  attribution: q.attribution || null,
});

export default {
  name: "DealsPage",

  components: { ThingsToKnow, PageHeader, EmptyState },

  data() {
    return {
      DAY_CHOICES,
      items: [],
      total: 0,
      loading: false,
      error: "",
      filters: fromQuery(this.$route.query),
      options: { page: 1, itemsPerPage: 25 },
      headers: [
        { text: "Paid", value: "paidAt" },
        { text: "Reference", value: "reference" },
        { text: "Customer", value: "phone" },
        { text: "Amount", value: "amount", align: "end" },
        { text: "Did the bot help?", value: "attribution" },
        { text: "", value: "chat", align: "end" },
      ],
    };
  },

  computed: {
    attributionTabs() {
      const tabs = Object.entries(ATTRIBUTION).map(([value, a]) => ({
        value,
        label: ATTR_SHORT[value] || a.label,
        title: a.label,
      }));
      return [{ value: null, label: "All", title: "All payments" }, ...tabs];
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

  methods: {
    formatDate,
    formatMoney,
    kindLabel: (k) => DEAL_KINDS[k] || k || "Payment",
    attribution: (item) => ATTRIBUTION[item.attribution] || ATTRIBUTION.none,

    attrTone: (value) => ATTR_TONE[value] || "muted",

    setAttribution(value) {
      if (this.filters.attribution === value) return;
      this.filters.attribution = value;
      this.applyFilters();
    },

    applyFilters() {
      const query = {};
      if (this.filters.days !== 30) query.days = String(this.filters.days);
      if (this.filters.attribution) query.attribution = this.filters.attribution;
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
      if (this.filters.attribution) params.attribution = this.filters.attribution;
      try {
        const data = await listDeals(params);
        this.items = data.items || [];
        this.total = data.total || 0;
      } catch (err) {
        this.error = apiError(err, "Failed to load deals");
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped>
/* How a payment counts */
.note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 16px;
  padding: 12px 16px;
  border-radius: var(--radius-lg);
  background-color: var(--surface-2);
  color: var(--text-2);
  font-size: 14px;
  line-height: 1.5;
}

.note__icon {
  margin-top: 2px;
  color: var(--text-3) !important;
}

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

.tab__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.tab__dot.tone--good {
  background-color: var(--success);
}

.tab__dot.tone--info {
  background-color: var(--info);
}

.tab__dot.tone--violet {
  background-color: #7c3aed;
}

.tab__dot.tone--muted {
  background-color: var(--text-3);
}

.period {
  width: 190px;
  flex: 0 0 190px;
}

/* Table */
.list {
  overflow: hidden;
}

.deals ::v-deep tbody td {
  height: auto !important;
  padding-top: 14px !important;
  padding-bottom: 14px !important;
  vertical-align: top;
}

.ref {
  padding: 2px 8px;
  border-radius: 6px;
  background-color: var(--surface-2);
  color: var(--text);
  font-size: 13px;
}

.amount {
  color: var(--text);
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

.pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
}

.pill.tone--good {
  background-color: var(--success-soft);
  color: var(--success-text);
}

.pill.tone--info {
  background-color: var(--info-soft);
  color: var(--info-text);
}

.pill.tone--violet {
  background-color: rgba(124, 58, 237, 0.1);
  color: #6d28d9;
}

.theme--dark .pill.tone--violet {
  background-color: rgba(167, 139, 250, 0.16);
  color: #c4b5fd;
}

.pill.tone--muted {
  background-color: var(--surface-2);
  color: var(--text-2);
}

@media (max-width: 599px) {
  .period {
    width: 100%;
    flex-basis: 100%;
  }
}
</style>
