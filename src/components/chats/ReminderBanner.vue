<template>
  <div v-if="items.length">
    <div v-for="item in items" :key="item._id" class="reminder-banner d-flex align-center px-4 py-2 text-body-2">
      <v-icon size="16" color="primary" class="mr-2 flex-shrink-0">$alarm-clock</v-icon>
      <span class="flex-grow-1">
        <span class="font-weight-bold">Reminder scheduled for {{ formatDue(item.dueAt) }}</span>
        <template v-if="item.about"> — {{ item.about }}</template>
        <span
          v-if="item.customerText"
          class="grey--text text--darken-1 d-none d-sm-inline"
          :title="item.customerText"
        >
          · they said “{{ item.customerText }}”
        </span>
      </span>
      <v-btn
        v-if="canCancel"
        x-small
        text
        color="error"
        class="ml-2 flex-shrink-0"
        :loading="cancelling === item._id"
        @click="cancel(item)"
      >
        Cancel
      </v-btn>
    </div>
    <v-divider />
  </div>
</template>

<script>
import { apiError, can, loadMyPermissions } from "@/utils/knowledge";
import { cancelReminder, formatDue, listReminders } from "@/utils/reminders";

// Scheduled reminders for one chat, shown above the messages. `refreshKey`
// changes when a message arrives (a new promise, or a reminder just sent).
export default {
  name: "ReminderBanner",

  props: {
    chatId: { type: String, required: true },
    refreshKey: { type: Number, default: 0 },
  },

  data: () => ({
    items: [],
    perms: null,
    cancelling: null,
    timer: null,
  }),

  computed: {
    canCancel() {
      return can(this.perms || [], "chat:reply");
    },
  },

  watch: {
    chatId: {
      immediate: true,
      handler() {
        this.items = [];
        this.load();
      },
    },
    // The bot schedules a reminder a few seconds after the customer's message
    refreshKey() {
      clearTimeout(this.timer);
      this.timer = setTimeout(this.load, 4000);
    },
  },

  created() {
    loadMyPermissions()
      .then((p) => (this.perms = p))
      .catch(() => {});
  },

  beforeDestroy() {
    clearTimeout(this.timer);
  },

  methods: {
    formatDue,

    async load() {
      const chatId = this.chatId;
      try {
        const data = await listReminders({ chatId, status: "scheduled", days: 90, limit: 5 });
        if (chatId === this.chatId) this.items = data.items || [];
      } catch {
        // Older backends have no reminders: show nothing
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
.reminder-banner {
  background: rgba(37, 99, 235, 0.07);
}
</style>
