<template>
  <v-card outlined rounded="lg" class="mb-4">
    <div class="px-5 py-4">
      <div class="d-flex align-center">
        <v-icon size="18" color="primary" class="mr-2">$alarm-clock</v-icon>
        <span class="text-subtitle-1 font-weight-bold grey--text text--darken-4">Reminders on WhatsApp</span>
        <v-spacer />
        <v-chip x-small label outlined>Saved straight away, not part of the draft</v-chip>
      </div>
      <div class="text-body-2 grey--text text--darken-1 mt-1">
        When a customer says "contact me tomorrow" or "I'll pay by evening", the bot messages them
        at that time. Just before sending, it checks the chat again and doesn't send if it's no
        longer needed (they already paid, called it off, or are upset).
        <router-link to="/dashboard/reminders">See reminders</router-link>
      </div>
    </div>
    <v-divider />

    <div v-if="loading" class="pa-5">
      <v-skeleton-loader type="list-item-two-line" />
    </div>

    <v-alert v-else-if="loadError" type="error" text dense rounded="lg" class="ma-5 text-body-2">
      <div class="d-flex align-center flex-wrap">
        <span class="mr-4">{{ loadError }}</span>
        <v-spacer />
        <v-btn small outlined color="error" @click="load">Retry</v-btn>
      </div>
    </v-alert>

    <div v-else class="pa-5">
      <v-switch
        v-model="enabled"
        inset
        hide-details
        color="success"
        class="mt-0 pt-0"
        label="Send reminders at the time the customer named"
      />

      <div v-if="enabled" class="mt-4">
        <div class="text-body-2 font-weight-bold grey--text text--darken-4 mb-1">Send only between</div>
        <div class="d-flex align-center">
          <v-select
            v-model="from"
            :items="fromItems"
            label="From"
            outlined
            dense
            hide-details="auto"
            class="time-field"
            :rules="[hoursRule]"
          />
          <span class="mx-3 grey--text text--darken-1">and</span>
          <v-select
            v-model="to"
            :items="toItems"
            label="To"
            outlined
            dense
            hide-details="auto"
            class="time-field"
            :rules="[hoursRule]"
          />
        </div>
        <div class="text-caption grey--text text--darken-1 mt-1">
          In your business time zone (Business facts). WhatsApp only allows messages within 24 hours
          of the customer's last message, so a reminder due later goes out just before that, as an
          early heads-up.
        </div>
      </div>

      <v-alert v-if="error" type="error" text dense rounded="lg" class="mt-4 mb-0 text-body-2">{{ error }}</v-alert>

      <div class="d-flex align-center mt-4">
        <span v-if="dirty" class="text-caption grey--text">Not saved yet</span>
        <v-spacer />
        <v-btn v-if="dirty" text class="mr-2" :disabled="saving" @click="reset">Undo</v-btn>
        <v-btn color="primary" depressed :disabled="!dirty || !!hoursError" :loading="saving" @click="save">
          <v-icon left size="16">$check</v-icon>
          Save
        </v-btn>
      </div>
    </div>
  </v-card>
</template>

<script>
import { apiError } from "@/utils/knowledge";
import { REMINDER_DEFAULTS, fetchReminderSettings, saveReminderSettings } from "@/utils/reminders";

// "HH:00" choices; the saved value is kept even when it isn't on the hour
function hourItems(start, end, keep) {
  const items = [];
  for (let h = start; h <= end; h += 1) {
    const value = `${String(h).padStart(2, "0")}:00`;
    items.push({ value, text: h === 24 ? "Midnight" : value });
  }
  if (keep && !items.some((i) => i.value === keep)) items.push({ value: keep, text: keep });
  return items.sort((a, b) => a.value.localeCompare(b.value));
}

export default {
  name: "RemindersCard",

  data: () => ({
    saved: null, // { enabled, sendBetween: { from, to } }
    enabled: false,
    from: REMINDER_DEFAULTS.sendBetween.from,
    to: REMINDER_DEFAULTS.sendBetween.to,
    loading: true,
    loadError: "",
    saving: false,
    error: "",
  }),

  computed: {
    fromItems() {
      return hourItems(0, 23, this.from);
    },
    toItems() {
      return hourItems(1, 24, this.to);
    },
    hoursError() {
      if (!this.enabled) return "";
      return this.from < this.to ? "" : "The end time must be after the start time.";
    },
    dirty() {
      if (!this.saved) return false;
      return (
        this.enabled !== this.saved.enabled ||
        this.from !== this.saved.sendBetween.from ||
        this.to !== this.saved.sendBetween.to
      );
    },
  },

  created() {
    this.load();
  },

  methods: {
    hoursRule() {
      return this.hoursError || true;
    },

    apply(data) {
      const between = data?.sendBetween || {};
      this.saved = {
        enabled: !!data?.enabled,
        sendBetween: {
          from: between.from || REMINDER_DEFAULTS.sendBetween.from,
          to: between.to || REMINDER_DEFAULTS.sendBetween.to,
        },
      };
      this.reset();
    },

    reset() {
      this.error = "";
      this.enabled = this.saved.enabled;
      this.from = this.saved.sendBetween.from;
      this.to = this.saved.sendBetween.to;
    },

    async load() {
      this.loading = true;
      this.loadError = "";
      try {
        this.apply(await fetchReminderSettings());
      } catch (err) {
        this.loadError = apiError(err, "Couldn't load the reminder settings.");
      } finally {
        this.loading = false;
      }
    },

    async save() {
      this.saving = true;
      this.error = "";
      try {
        const body = { enabled: this.enabled, sendBetween: { from: this.from, to: this.to } };
        this.apply((await saveReminderSettings(body)) || body);
        this.$toast.success(this.saved.enabled ? "Reminders are on" : "Reminders are off");
      } catch (err) {
        this.error = apiError(err, "Couldn't save the reminder settings.");
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>

<style scoped>
.time-field {
  max-width: 140px;
}
</style>
