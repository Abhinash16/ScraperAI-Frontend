<template>
  <v-card outlined rounded="lg" class="pa-4 mb-4">
    <div class="d-flex flex-wrap align-center mb-1">
      <div class="text-subtitle-1 font-weight-bold mr-2">Test links</div>
      <v-spacer />
      <v-btn v-if="canEdit && !showForm" color="primary" depressed small class="font-weight-bold" @click="openForm">
        <v-icon left size="16">$plus</v-icon>
        Create test link
      </v-btn>
    </div>
    <div class="text-body-2 grey--text text--darken-1 mb-1">
      Try the phone AI from any phone: open the link, press Call and talk. Earphones work best.
    </div>
    <div class="text-caption grey--text text--darken-1 mb-4">
      Anyone with the link can call, so share it only with people you trust. Calls show in the Inbox marked
      Test. By default they run in sandbox: the AI never sends real payment links or raises real requests.
    </div>

    <!-- CREATE -->
    <v-card v-if="showForm" outlined rounded="lg" class="pa-4 mb-4">
      <v-form @submit.prevent="create">
        <v-row dense>
          <v-col cols="12" sm="6">
            <v-text-field v-model="form.label" label="Who is it for?" placeholder="e.g. Ravi from sales" outlined dense />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model="form.phone"
              :label="form.liveActions ? 'Caller\'s phone number' : 'Caller\'s phone number (optional)'"
              placeholder="+919876543210"
              outlined
              dense
              persistent-hint
              :hint="
                form.liveActions
                  ? 'Needed for real actions: bookings, requests and WhatsApp messages are made for this number.'
                  : 'The AI treats the caller as this customer and can look up their bookings. Leave empty for an unknown caller.'
              "
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-select
              v-model="form.language"
              :items="languageItems"
              item-text="label"
              item-value="value"
              label="Language"
              outlined
              dense
            />
          </v-col>
          <v-col cols="6" sm="4">
            <v-text-field v-model.number="form.days" type="number" min="1" max="30" label="Valid for (days)" outlined dense />
          </v-col>
          <v-col cols="6" sm="4">
            <v-text-field v-model.number="form.minutes" type="number" min="1" max="300" label="Minutes" outlined dense />
          </v-col>
        </v-row>
        <v-checkbox
          v-model="form.liveActions"
          dense
          hide-details
          class="mt-0 mb-2"
          label="Create real bookings and service requests"
        />
        <v-alert v-if="form.liveActions" type="warning" text dense rounded="lg" class="mb-3">
          Calls on this link create real payment links, bookings and service requests in your system and send
          WhatsApp messages to this number.
        </v-alert>
        <v-alert v-if="createError" type="error" text dense rounded="lg" class="mb-3">{{ createError }}</v-alert>
        <div class="d-flex">
          <v-btn type="submit" color="primary" depressed class="font-weight-bold" :loading="creating">Create link</v-btn>
          <v-btn text class="ml-2" :disabled="creating" @click="showForm = false">Cancel</v-btn>
        </div>
      </v-form>
    </v-card>

    <!-- JUST CREATED -->
    <v-alert v-if="created" type="success" text rounded="lg" class="mb-4" dismissible @input="created = null">
      <div class="font-weight-bold mb-1">Your test link is ready</div>
      <code class="link-url d-block mb-2">{{ created.url }}</code>
      <v-btn small outlined color="success" class="mr-2" @click="copy(created)">
        <v-icon left size="14">$copy</v-icon>
        Copy
      </v-btn>
      <v-btn small outlined color="success" :href="shareUrl(created)" target="_blank" rel="noopener">
        <v-icon left size="14">$whatsapp</v-icon>
        Share on WhatsApp
      </v-btn>
    </v-alert>

    <!-- LIST -->
    <div v-if="loading" class="text-center py-6">
      <v-progress-circular indeterminate color="primary" size="24" />
    </div>
    <v-alert v-else-if="loadError" type="error" text dense rounded="lg">{{ loadError }}</v-alert>
    <div v-else-if="!links.length" class="text-body-2 grey--text py-2">No test links yet.</div>
    <v-simple-table v-else dense>
      <thead>
        <tr>
          <th>Who it's for</th>
          <th>Status</th>
          <th>Used</th>
          <th>Calls</th>
          <th>Expires</th>
          <th />
        </tr>
      </thead>
      <tbody>
        <tr v-for="l in links" :key="l.id">
          <td class="py-2">
            <div class="d-flex align-center">
              <span class="font-weight-medium mr-2">{{ l.label || "Test link" }}</span>
              <v-chip
                x-small
                label
                :color="l.liveActions ? 'orange lighten-4' : 'grey lighten-3'"
                :text-color="l.liveActions ? 'orange darken-4' : 'grey darken-2'"
                class="font-weight-bold"
              >
                {{ l.liveActions ? "Real actions" : "Sandbox" }}
              </v-chip>
            </div>
            <div class="text-caption grey--text">
              {{ l.phone || "Unknown caller" }}<template v-if="l.language"> · {{ languageLabel(l.language) }}</template>
            </div>
          </td>
          <td>
            <v-chip x-small label :color="statusOf(l).color" :text-color="statusOf(l).text" class="font-weight-bold">
              {{ statusOf(l).label }}
            </v-chip>
          </td>
          <td class="text-no-wrap">{{ minutes(l.minutesUsed) }} of {{ l.minutesLimit }} min</td>
          <td>
            {{ l.calls || 0 }}
            <div v-if="l.lastCallAt" class="text-caption grey--text text-no-wrap">last {{ formatDate(l.lastCallAt) }}</div>
          </td>
          <td class="text-no-wrap">{{ formatDate(l.expiresAt) }}</td>
          <td class="text-right text-no-wrap">
            <template v-if="l.status === 'active'">
              <v-btn icon small title="Copy link" @click="copy(l)"><v-icon size="16">$copy</v-icon></v-btn>
              <v-btn icon small title="Share on WhatsApp" :href="shareUrl(l)" target="_blank" rel="noopener">
                <v-icon size="16">$whatsapp</v-icon>
              </v-btn>
              <v-btn
                v-if="canEdit"
                text
                small
                color="error"
                :loading="revoking === l.id"
                @click="pendingRevoke = l"
              >
                Turn off
              </v-btn>
            </template>
          </td>
        </tr>
      </tbody>
    </v-simple-table>

    <ConfirmDialog
      :value="!!pendingRevoke"
      title="Turn off this test link?"
      text="Anyone who has the link won't be able to call the bot with it any more."
      confirm-label="Turn off"
      icon="$ban"
      @input="pendingRevoke = null"
      @confirm="confirmRevoke"
    />
  </v-card>
</template>

<script>
import { apiError, formatDate } from "@/utils/knowledge";
import ConfirmDialog from "@/components/team/ConfirmDialog.vue";
import {
  TEST_LINK_STATUS,
  createTestLink,
  listTestLinks,
  revokeTestLink,
  whatsappShareUrl,
} from "@/utils/voiceLine";

const blankForm = () => ({ label: "", phone: "", language: null, days: 7, minutes: 60, liveActions: false });

export default {
  name: "TestLinks",

  components: { ConfirmDialog },

  props: {
    canEdit: { type: Boolean, default: false },
    // choices.languages from the phone line settings
    languages: { type: Array, default: () => [] },
  },

  data: () => ({
    links: [],
    loading: true,
    loadError: "",
    showForm: false,
    form: blankForm(),
    creating: false,
    createError: "",
    created: null,
    revoking: null,
    // Link waiting for the turn-off confirmation
    pendingRevoke: null,
  }),

  computed: {
    languageItems() {
      return [{ value: null, label: "Same as the phone line" }, ...this.languages];
    },
  },

  created() {
    this.load();
  },

  methods: {
    formatDate,
    shareUrl: whatsappShareUrl,

    statusOf(l) {
      return TEST_LINK_STATUS[l.status] || TEST_LINK_STATUS.expired;
    },

    languageLabel(value) {
      return this.languages.find((l) => l.value === value)?.label || value;
    },

    minutes(value) {
      return Math.round((value || 0) * 10) / 10;
    },

    async load() {
      this.loading = true;
      try {
        this.links = await listTestLinks();
        this.loadError = "";
      } catch (err) {
        this.loadError = apiError(err, "Couldn't load your test links.");
      } finally {
        this.loading = false;
      }
    },

    openForm() {
      this.form = blankForm();
      this.createError = "";
      this.showForm = true;
    },

    async create() {
      const f = this.form;
      if (f.liveActions && !f.phone.trim()) {
        this.createError = "Real actions need a phone: bookings, requests and WhatsApp messages are made for that number.";
        return;
      }
      this.creating = true;
      this.createError = "";
      const body = {
        ...(f.label.trim() ? { label: f.label.trim() } : {}),
        ...(f.phone.trim() ? { phone: f.phone.trim() } : {}),
        ...(f.language ? { language: f.language } : {}),
        ...(f.days ? { days: f.days } : {}),
        ...(f.minutes ? { minutes: f.minutes } : {}),
        ...(f.liveActions ? { liveActions: true } : {}),
      };
      try {
        const link = await createTestLink(body);
        this.links = [link, ...this.links.filter((l) => l.id !== link.id)];
        this.created = link;
        this.showForm = false;
      } catch (err) {
        this.createError = apiError(err, "Couldn't create the test link.");
      } finally {
        this.creating = false;
      }
    },

    async copy(link) {
      try {
        await navigator.clipboard.writeText(link.url);
        this.$toast.success("Link copied");
      } catch {
        this.$toast.error("Couldn't copy. Select the link and copy it yourself.");
      }
    },

    confirmRevoke() {
      const link = this.pendingRevoke;
      this.pendingRevoke = null;
      if (link) this.revoke(link);
    },

    async revoke(link) {
      this.revoking = link.id;
      try {
        await revokeTestLink(link.id);
        this.$toast.success("Test link turned off");
      } catch (err) {
        // 404 means it was already off; the reload shows that
        if (err?.response?.status !== 404)
          this.$toast.error(apiError(err, "Couldn't turn the link off."));
      } finally {
        this.revoking = null;
        if (this.created?.id === link.id) this.created = null;
        this.load();
      }
    },
  },
};
</script>

<style scoped>
.link-url {
  word-break: break-all;
  white-space: normal;
}
</style>
