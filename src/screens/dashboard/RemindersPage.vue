<template>
  <div>
    <ThingsToKnow feature="reminders" />

    <!-- HEADER -->
    <div class="d-flex flex-wrap align-center mb-4">
      <div class="mr-4 mb-2">
        <h1 class="text-h6 font-weight-bold grey--text text--darken-4">Reminders</h1>
        <div class="text-body-2 grey--text text--darken-1">
          Times WhatsApp customers asked to be contacted, like "message me tomorrow" or "I'll pay by
          evening", and what the bot sent them.
        </div>
      </div>
      <v-spacer />
      <v-btn v-if="canManageSettings" text color="primary" class="mb-2" to="/dashboard/bot-profile?tab=advanced">
        <v-icon left size="16">$settings</v-icon>
        Settings
      </v-btn>
      <v-btn text color="primary" class="mb-2" :loading="loading" @click="load">
        <v-icon left size="16">$refresh-cw</v-icon>
        Refresh
      </v-btn>
    </div>

    <!-- COUNTS (whole period; click to filter) -->
    <div class="d-flex flex-wrap mb-3">
      <v-chip
        v-for="c in countChips"
        :key="c.value"
        small
        label
        :outlined="filters.status !== c.value"
        :color="filters.status === c.value ? 'primary' : 'grey darken-1'"
        :text-color="filters.status === c.value ? 'white' : undefined"
        class="mr-2 mb-2 font-weight-medium"
        @click="toggleStatus(c.value)"
      >
        {{ c.label }}: {{ c.count }}
      </v-chip>
      <v-chip
        v-if="counts.replied"
        small
        label
        outlined
        color="success"
        class="mr-2 mb-2 font-weight-medium"
        title="Customers who replied after a reminder was sent"
      >
        Replied: {{ counts.replied }}
      </v-chip>
    </div>

    <!-- FILTERS -->
    <v-row dense class="mb-2">
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="filters.status"
          :items="statusItems"
          label="Status"
          outlined
          dense
          clearable
          hide-details
          @change="applyFilters"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="filters.days"
          :items="DAY_CHOICES"
          label="Period"
          outlined
          dense
          hide-details
          @change="applyFilters"
        />
      </v-col>
    </v-row>

    <v-alert v-if="error" type="error" text rounded="lg">{{ error }}</v-alert>

    <v-card outlined rounded="lg">
      <v-data-table
        :headers="headers"
        :items="items"
        :loading="loading"
        :server-items-length="total"
        :options.sync="options"
        :footer-props="{ 'items-per-page-options': [20, 50, 100] }"
        item-key="_id"
        disable-sort
        class="reminder-table"
      >
        <template #no-data>
          <div class="py-8 text-body-2 grey--text text--darken-1">
            No reminders in this period.
            <template v-if="canManageSettings">
              The bot sets reminders once they're switched on in
              <router-link to="/dashboard/bot-profile?tab=advanced">Bot behaviour → Advanced</router-link>.
            </template>
          </div>
        </template>

        <template #[`item.due`]="{ item }">
          <div class="text-body-2 text-no-wrap">{{ formatDue(item.dueAt) }}</div>
          <div v-if="item.sentAt" class="text-caption grey--text text--darken-1 text-no-wrap">
            Sent {{ formatDue(item.sentAt) }}
          </div>
          <v-chip
            v-if="item.sentEarly"
            x-small
            label
            color="amber lighten-5"
            text-color="amber darken-4"
            class="font-weight-bold mt-1"
            title="The time they asked for was after WhatsApp's 24-hour window, so it went out before the window closed, as an early heads-up"
          >
            Sent early
          </v-chip>
        </template>

        <template #[`item.customer`]="{ item }">
          <div class="text-body-2 text-no-wrap">{{ item.phone ? formatPhone(item.phone) : "Not known" }}</div>
          <v-btn
            x-small
            text
            color="primary"
            class="px-0"
            :to="`/dashboard/chat/${encodeURIComponent(item.chatId)}`"
          >
            Open chat
          </v-btn>
        </template>

        <template #[`item.about`]="{ item }">
          <div class="d-flex align-center flex-wrap">
            <span class="text-body-2 font-weight-medium grey--text text--darken-4 mr-2">{{ item.about || "—" }}</span>
            <v-chip v-if="item.kind" x-small label outlined class="mr-1">{{ kindLabel(item.kind) }}</v-chip>
          </div>
          <div v-if="item.customerText" class="text-caption grey--text text--darken-2 mt-1 quote">
            “{{ item.customerText }}”
          </div>
          <div v-if="item.text" class="sent-text text-body-2 mt-2">
            <div class="text-caption font-weight-bold grey--text text--darken-1">What the bot sent</div>
            {{ item.text }}
          </div>
        </template>

        <template #[`item.status`]="{ item }">
          <v-chip x-small label :color="reminderStatus(item.status).color" text-color="white" class="font-weight-bold">
            {{ reminderStatus(item.status).label }}
          </v-chip>
          <div v-if="reasonLabel(item)" class="text-caption grey--text text--darken-1 mt-1 reason">
            {{ reasonLabel(item) }}
          </div>
          <div v-if="item.repliedAt" class="text-caption success--text mt-1 text-no-wrap">
            <v-icon size="12" color="success">$check</v-icon>
            Replied {{ formatDue(item.repliedAt) }}
          </div>
        </template>

        <template #[`item.actions`]="{ item }">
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
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<script>
import ThingsToKnow from "@/components/ThingsToKnow.vue";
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

const DAY_CHOICES = [
  { value: 1, text: "Last 24 hours" },
  { value: 7, text: "Last 7 days" },
  { value: 30, text: "Last 30 days" },
  { value: 90, text: "Last 90 days" },
];

const fromQuery = (q) => ({
  status: REMINDER_STATUS[q.status] ? q.status : null,
  days: DAY_CHOICES.some((d) => d.value === Number(q.days)) ? Number(q.days) : 7,
});

export default {
  name: "RemindersPage",

  components: { ThingsToKnow },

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
      headers: [
        { text: "Due", value: "due", width: 170 },
        { text: "Customer", value: "customer", width: 170 },
        { text: "About", value: "about" },
        { text: "Status", value: "status", width: 230 },
        { text: "", value: "actions", align: "end", width: 90 },
      ],
    };
  },

  computed: {
    statusItems() {
      return Object.entries(REMINDER_STATUS).map(([value, s]) => ({ value, text: s.label }));
    },
    countChips() {
      return Object.entries(REMINDER_STATUS).map(([value, s]) => ({
        value,
        label: value === "expired" ? "Couldn't send" : s.label,
        count: this.counts[value] || 0,
      }));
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

    toggleStatus(value) {
      this.filters.status = this.filters.status === value ? null : value;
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
.quote,
.sent-text,
.reason {
  white-space: pre-wrap;
  max-width: 520px;
}
.sent-text {
  padding: 8px 12px;
  border-radius: var(--radius);
  background-color: var(--surface-2);
}
.reminder-table >>> td {
  vertical-align: top;
  padding-top: 10px !important;
  padding-bottom: 10px !important;
}
</style>
