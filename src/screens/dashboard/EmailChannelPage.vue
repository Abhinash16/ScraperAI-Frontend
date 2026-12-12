<template>
  <div class="settings-page">
    <ThingsToKnow feature="email" />

    <!-- HEADER -->
    <div class="d-flex flex-wrap align-center mb-4">
      <div class="mr-4 mb-2">
        <h1 class="page-title">Email</h1>
        <div class="page-subtitle">
          Forward your support inbox to us and the bot answers customers' emails in the same thread, with
          the same knowledge, account checks, requests and hand-overs as WhatsApp and your website.
        </div>
      </div>
      <v-spacer />
      <v-chip v-if="settings && settings.available" label :color="status.color" :text-color="status.text" class="font-weight-bold mb-2">
        <v-icon left size="14">{{ status.icon }}</v-icon>
        {{ status.label }}
      </v-chip>
    </div>

    <!-- Loading: the page's shape, not a lone spinner -->
    <div v-if="loading" aria-busy="true" aria-label="Loading">
      <v-card outlined class="pa-4 mb-4">
        <v-skeleton-loader type="list-item-avatar-two-line" />
      </v-card>
      <v-card outlined class="pa-4">
        <v-skeleton-loader type="heading, list-item-two-line, list-item-two-line, actions" />
      </v-card>
    </div>

    <!-- COULDN'T LOAD -->
    <v-card v-else-if="loadError" outlined rounded="lg" class="pa-5 mb-4">
      <div class="text-subtitle-1 font-weight-bold mb-1">We couldn't load your email settings</div>
      <div class="text-body-2 grey--text text--darken-1 mb-3">{{ loadError }}</div>
      <v-btn color="primary" depressed class="font-weight-bold" @click="load">
        <v-icon left size="16">$refresh-cw</v-icon>
        Try again
      </v-btn>
    </v-card>

    <!-- NOT AVAILABLE ON THE SERVER -->
    <v-card v-else-if="!settings.available" outlined rounded="lg" class="pa-5 mb-4">
      <div class="d-flex align-center">
        <v-avatar color="orange lighten-5" size="44" class="mr-3">
          <v-icon color="orange darken-2">$mail</v-icon>
        </v-avatar>
        <div>
          <div class="text-subtitle-1 font-weight-bold">Email isn't available yet</div>
          <div class="text-body-2 grey--text text--darken-1">
            We're switching it on. Try again in a little while, or write to info@on-track.in.
          </div>
        </div>
      </div>
    </v-card>

    <template v-else>
      <v-alert v-if="!canEdit" type="info" text dense rounded="lg" class="mb-4">
        You can see these settings, but only people who can manage settings can change them.
      </v-alert>

      <v-alert v-if="settings.lastError" type="warning" text dense rounded="lg" class="mb-4 text-body-2">
        <div class="font-weight-bold">The last reply couldn't be sent</div>
        {{ settings.lastError }}
        <div class="text-caption mt-1">This clears the next time you save.</div>
      </v-alert>

      <!-- 1. FORWARDING ADDRESS + STATUS -->
      <v-card outlined rounded="lg" class="pa-4 mb-4">
        <div class="d-flex align-center mb-1">
          <v-icon class="mr-2" color="grey darken-1">$mail</v-icon>
          <span class="text-subtitle-1 font-weight-bold">Your forwarding address</span>
        </div>
        <div class="text-body-2 grey--text text--darken-1 mb-3">
          Forward your support address to this. It's what you paste into Gmail or Outlook.
        </div>
        <div class="d-flex flex-wrap align-center">
          <v-text-field
            :value="settings.forwardingAddress || ''"
            readonly
            outlined
            dense
            hide-details
            class="forwarding-field mr-2 mb-2"
            aria-label="Forwarding address"
            @focus="$event.target.select()"
          />
          <v-btn color="primary" depressed class="font-weight-bold mb-2" :disabled="!settings.forwardingAddress" @click="copy(settings.forwardingAddress)">
            <v-icon left size="16">$copy</v-icon>
            Copy
          </v-btn>
        </div>

        <div class="d-flex flex-wrap align-center text-body-2 mt-2">
          <v-icon size="16" class="mr-2" :color="settings.lastInboundAt ? 'success' : 'grey'">
            {{ settings.lastInboundAt ? "$circle-check" : "$clock" }}
          </v-icon>
          <span v-if="settings.lastInboundAt" :title="formatDate(settings.lastInboundAt)">
            Forwarding works. Last email received {{ timeAgo(settings.lastInboundAt) }}.
          </span>
          <span v-else class="grey--text text--darken-1">No emails received yet.</span>
          <v-btn text small color="primary" class="ml-2" :loading="refreshing" @click="refresh">
            <v-icon left size="14">$refresh-cw</v-icon>
            Refresh
          </v-btn>
        </div>
      </v-card>

      <!-- GMAIL'S CONFIRMATION -->
      <v-card v-if="confirmation" outlined rounded="lg" class="pa-4 mb-4 confirm-card">
        <div class="d-flex align-center mb-2">
          <v-icon class="mr-2" color="primary">$shield-check</v-icon>
          <span class="text-subtitle-1 font-weight-bold">Confirm forwarding in Gmail</span>
          <v-spacer />
          <span class="text-caption grey--text text--darken-1" :title="formatDate(confirmation.at)">
            Arrived {{ timeAgo(confirmation.at) }}
          </span>
        </div>
        <div v-if="confirmationLink" class="text-body-2 mb-2">
          Open this link to confirm forwarding:
          <div class="mt-1">
            <a :href="confirmationLink" target="_blank" rel="noopener noreferrer" class="confirm-link">{{ confirmationLink }}</a>
          </div>
        </div>
        <div v-if="confirmation.code" class="text-body-2">
          Or enter this code in Gmail:
          <span class="confirm-code ml-1">{{ confirmation.code }}</span>
          <v-btn icon x-small class="ml-1" aria-label="Copy the code" @click="copy(confirmation.code)">
            <v-icon size="14">$copy</v-icon>
          </v-btn>
        </div>
        <div v-if="!confirmationLink && !confirmation.code" class="text-body-2 grey--text text--darken-1">
          Gmail's confirmation email arrived but had no link or code we could read. Add the address in Gmail
          again to get a new one.
        </div>
      </v-card>

      <!-- 2. SETUP STEPS -->
      <v-card outlined rounded="lg" class="pa-4 mb-4">
        <div class="text-subtitle-1 font-weight-bold mb-2">How to set it up</div>
        <ol class="steps text-body-2">
          <li>Copy the forwarding address above.</li>
          <li>
            <strong>Gmail:</strong> Settings → <strong>Forwarding and POP/IMAP</strong> →
            <strong>Add a forwarding address</strong> → paste it. Gmail sends a confirmation: it appears on
            this page within a minute (press Refresh). Open the link, or enter the code, to confirm.
          </li>
          <li>
            <strong>To test safely:</strong> leave <strong>Disable forwarding</strong> on, and create a Gmail
            filter <strong>From: your own address</strong> → <strong>Forward it to</strong> the forwarding
            address. Only your test emails reach the bot.
          </li>
          <li>
            <strong>When you're happy:</strong> choose <strong>Forward a copy of incoming mail to</strong> the
            forwarding address and keep Gmail's copy in the Inbox.
          </li>
        </ol>
        <div class="text-body-2 mt-2">
          <strong>Outlook / Microsoft 365:</strong> create a rule <strong>Redirect to</strong> the forwarding
          address. Use <em>Redirect</em>, not <em>Forward</em>: a forward makes the email look like it came from
          you.
        </div>
        <div class="email-notes mt-4">
          <div class="email-notes__title">
            <v-icon size="16" class="mr-2">$info</v-icon>
            Good to know
          </div>
          <ul class="email-notes__list">
            <li>
              Answer email customers from the ScraperAI Inbox, not from Gmail: the bot doesn't see replies sent
              from Gmail.
            </li>
            <li>
              The bot doesn't reply to emails that aren't from customers (job applications, vendor or partnership
              pitches, marketing, automated notifications): the chat says why, so you can reply yourself.
            </li>
            <li>Sign-in and verification-code emails (like "Your one-time password") are never answered or stored.</li>
            <li>An emergency email (a breakdown, an accident) gets your helpline number first.</li>
          </ul>
        </div>
      </v-card>

      <v-form ref="form" :disabled="formDisabled" @submit.prevent="save">
        <!-- 3. REPLIES -->
        <v-card outlined rounded="lg" class="pa-4 mb-4">
          <div class="text-subtitle-1 font-weight-bold mb-3">Replies</div>
          <v-row dense>
            <v-col cols="12" md="6">
              <v-text-field
                v-model.trim="form.supportAddress"
                label="Your support address"
                placeholder="support@yourcompany.com"
                hint="Needed to switch on. Customers' replies go back to it, and it's never answered by the bot."
                persistent-hint
                type="email"
                outlined
                dense
                :rules="[emailRule]"
              />
            </v-col>
            <v-col cols="12" md="6">
              <v-text-field
                v-model.trim="form.fromName"
                label="Name customers see"
                :placeholder="companyName || 'Your company name'"
                hint="Empty: your company name."
                persistent-hint
                outlined
                dense
                counter="100"
                maxlength="100"
              />
            </v-col>
            <v-col cols="12" md="6" class="mt-2">
              <v-text-field
                v-model.trim="form.copyRepliesTo"
                label="Copy replies to"
                placeholder="Optional"
                hint="Every reply (the bot's and your team's) is also sent here as a hidden copy, so your inbox shows the whole conversation. Usually your support address."
                persistent-hint
                type="email"
                outlined
                dense
                :rules="[emailRule]"
              />
            </v-col>
            <v-col cols="12" md="6" class="mt-2 d-flex align-start">
              <v-btn
                text
                small
                color="primary"
                class="mt-1"
                :disabled="formDisabled || !form.supportAddress || form.copyRepliesTo === form.supportAddress"
                @click="form.copyRepliesTo = form.supportAddress"
              >
                <v-icon left size="14">$copy</v-icon>
                Use my support address
              </v-btn>
            </v-col>
            <v-col cols="12" class="mt-2">
              <v-combobox
                v-model="form.ignoreSenders"
                label="Never answer these senders"
                hint="Domains or addresses, e.g. your own company's domain, so staff emails aren't answered. Their emails aren't stored either. Type one and press Enter."
                persistent-hint
                placeholder="yourcompany.com"
                multiple
                small-chips
                deletable-chips
                append-icon=""
                outlined
                dense
                :rules="[ignoreSendersRule]"
                :delimiters="[',', ' ']"
              />
            </v-col>
          </v-row>
        </v-card>

        <!-- 4. ACCOUNT CHECK -->
        <v-card outlined rounded="lg" class="pa-4 mb-4">
          <div class="text-subtitle-1 font-weight-bold mb-1">Finding the customer's account</div>
          <div class="text-body-2 grey--text text--darken-1 mb-3">
            An email address alone proves nothing. The bot asks for the customer's registered mobile number,
            and, unless your Customer API has this email address on that account, one detail below.
          </div>
          <v-combobox
            v-model="form.accountDetails"
            label="Account details"
            hint="What customers can quote, besides their registered mobile, to prove the account. Type one and press Enter."
            persistent-hint
            multiple
            small-chips
            deletable-chips
            append-icon=""
            outlined
            dense
            :rules="[accountDetailsRule]"
            :delimiters="[',']"
            class="mb-2"
          />

          <v-expansion-panels flat class="advanced mt-2">
            <v-expansion-panel>
              <v-expansion-panel-header class="px-0 text-body-2 font-weight-bold">
                Advanced: which fields count as proof
              </v-expansion-panel-header>
              <v-expansion-panel-content>
                <div class="text-body-2 grey--text text--darken-1 mb-3">
                  Field names in your Customer API's answer that count as proof, e.g. <code>id</code> for a
                  booking ID. Empty: any ID-like value. Use it to leave out weak details, like a vehicle number
                  printed on the vehicle.
                </div>
                <v-combobox
                  v-model="form.proofFields"
                  label="Proof fields"
                  hint="Up to 10. Letters, numbers and _ only."
                  persistent-hint
                  multiple
                  small-chips
                  deletable-chips
                  append-icon=""
                  outlined
                  dense
                  :rules="[proofFieldsRule]"
                  :delimiters="[',', ' ']"
                />
              </v-expansion-panel-content>
            </v-expansion-panel>
          </v-expansion-panels>
        </v-card>

        <!-- 5. ON / OFF + SAVE -->
        <v-card outlined rounded="lg" class="pa-4 mb-4">
          <v-switch
            v-model="form.enabled"
            inset
            dense
            hide-details
            color="success"
            class="mt-0"
            :label="form.enabled ? 'On: the bot answers customers\' emails' : 'Off: emails are received but not answered'"
          />
          <div class="text-caption grey--text mt-1">Needs your support address.</div>
        </v-card>

        <v-alert v-if="saveError" type="error" text dense rounded="lg" class="mb-3">{{ saveError }}</v-alert>

        <div v-if="canEdit" class="d-flex flex-wrap align-center">
          <v-btn
            type="submit"
            color="primary"
            depressed
            class="font-weight-bold mr-2 mb-2"
            :loading="saving"
            :disabled="formDisabled || !dirty"
          >
            Save
          </v-btn>
          <v-btn v-if="dirty && !saving" text class="mb-2" @click="reset">Discard changes</v-btn>
        </div>
      </v-form>
    </template>
  </div>
</template>

<script>
import apiClient from "@/service/axios";
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import { apiError, can, formatDate } from "@/utils/knowledge";
import {
  ACCOUNT_DETAILS_MAX,
  ACCOUNT_DETAIL_MAX,
  DEFAULT_ACCOUNT_DETAILS,
  PROOF_FIELDS_MAX,
  PROOF_FIELD_PATTERN,
  IGNORE_SENDERS_MAX,
  SENDER_PATTERN,
  normalizeSender,
  getEmailChannel,
  safeLink,
  timeAgo,
  updateEmailChannel,
} from "@/utils/emailChannel";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (list) => (list || []).map((v) => String(v).trim()).filter(Boolean);

function toForm(s) {
  return {
    enabled: !!s.enabled,
    supportAddress: s.supportAddress || "",
    fromName: s.fromName || "",
    copyRepliesTo: s.copyRepliesTo || "",
    ignoreSenders: [...(s.ignoreSenders || [])],
    accountDetails: [...(s.accountDetails || DEFAULT_ACCOUNT_DETAILS)],
    proofFields: [...(s.proofFields || [])],
  };
}

// Empty text goes as null ("not set"); no proof fields = null (any ID-like value)
function toBody(form) {
  const proof = clean(form.proofFields);
  return {
    enabled: form.enabled,
    supportAddress: form.supportAddress || null,
    fromName: form.fromName || null,
    copyRepliesTo: form.copyRepliesTo || null,
    ignoreSenders: [...new Set((form.ignoreSenders || []).map(normalizeSender).filter(Boolean))],
    accountDetails: clean(form.accountDetails),
    proofFields: proof.length ? proof : null,
  };
}

export default {
  name: "EmailChannelPage",

  components: { ThingsToKnow },

  data: () => ({
    settings: null,
    form: null,
    saved: "",
    perms: [],
    companyName: "",
    loading: true,
    loadError: "",
    refreshing: false,
    saving: false,
    saveError: "",
  }),

  computed: {
    canEdit() {
      return can(this.perms, "settings:manage");
    },
    formDisabled() {
      return !this.canEdit || this.saving;
    },
    dirty() {
      return !!this.form && JSON.stringify(toBody(this.form)) !== this.saved;
    },
    confirmation() {
      return this.settings?.forwardingConfirmation || null;
    },
    confirmationLink() {
      return safeLink(this.confirmation?.link);
    },
    status() {
      const s = this.settings;
      if (s.enabled)
        return { label: "On", icon: "$circle-check", color: "green lighten-5", text: "green darken-3" };
      return { label: "Off", icon: "$pause", color: "grey lighten-3", text: "grey darken-2" };
    },
  },

  async created() {
    await Promise.all([this.loadUser(), this.load()]);
  },

  methods: {
    formatDate,
    timeAgo,

    async loadUser() {
      try {
        const { data } = await apiClient.get("/clients/currentUser");
        this.perms = data.data?.user?.roleId?.permissions || [];
        this.companyName = data.data?.user?.name || "";
      } catch {
        this.perms = [];
      }
    },

    async load() {
      this.loading = true;
      this.loadError = "";
      try {
        this.render(await getEmailChannel());
      } catch (err) {
        this.loadError = apiError(err, "Something went wrong. Try again in a moment.");
      } finally {
        this.loading = false;
      }
    },

    // Picks up Gmail's confirmation and the last email received, keeping
    // unsaved changes
    async refresh() {
      this.refreshing = true;
      try {
        const settings = await getEmailChannel();
        if (this.dirty) this.settings = settings;
        else this.render(settings);
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't refresh. Try again."));
      } finally {
        this.refreshing = false;
      }
    },

    render(settings) {
      this.settings = settings;
      this.form = toForm(settings);
      this.saved = JSON.stringify(toBody(this.form));
    },

    reset() {
      this.render(this.settings);
      this.saveError = "";
    },

    async copy(text) {
      try {
        await navigator.clipboard.writeText(text);
        this.$toast.success("Copied");
      } catch {
        this.$toast.error("Couldn't copy. Select the text and copy it yourself.");
      }
    },

    emailRule(v) {
      return !v || EMAIL_PATTERN.test(v) || "Enter an email address";
    },

    accountDetailsRule(list) {
      const items = clean(list);
      if (items.length > ACCOUNT_DETAILS_MAX) return `Up to ${ACCOUNT_DETAILS_MAX} details`;
      if (items.some((d) => d.length > ACCOUNT_DETAIL_MAX))
        return `Each detail up to ${ACCOUNT_DETAIL_MAX} characters`;
      return true;
    },

    ignoreSendersRule(list) {
      const items = (list || []).map(normalizeSender).filter(Boolean);
      if (items.length > IGNORE_SENDERS_MAX) return `Up to ${IGNORE_SENDERS_MAX} senders`;
      const bad = items.find((v) => !SENDER_PATTERN.test(v));
      return !bad || `"${bad}" isn't an email address or a domain`;
    },

    proofFieldsRule(list) {
      const items = clean(list);
      if (items.length > PROOF_FIELDS_MAX) return `Up to ${PROOF_FIELDS_MAX} fields`;
      if (items.some((f) => !PROOF_FIELD_PATTERN.test(f))) return "Letters, numbers and _ only";
      return true;
    },

    async save() {
      if (this.formDisabled || !this.dirty) return;
      this.saveError = "";
      if (!this.$refs.form.validate()) {
        this.saveError = "Fix the highlighted fields first.";
        return;
      }
      if (this.form.enabled && !this.form.supportAddress) {
        this.saveError = "Enter your support address to switch email on.";
        return;
      }
      this.saving = true;
      try {
        const settings = await updateEmailChannel(toBody(this.form));
        this.render(settings);
        this.$toast.success(settings.enabled ? "Saved. The bot answers your emails now." : "Saved");
      } catch (err) {
        this.saveError =
          err?.response?.status === 409 && !err?.response?.data?.message
            ? "Email isn't available yet."
            : apiError(err, "Couldn't save your email settings.");
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>

<style scoped>
.email-notes {
  padding: 12px 16px;
  border-radius: var(--radius);
  background: var(--surface-2);
}
.email-notes__title {
  display: flex;
  align-items: center;
  margin-bottom: 4px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text);
}
.email-notes__title .v-icon {
  color: var(--accent) !important;
}
.email-notes__list {
  margin: 0;
  padding-left: 20px;
  font-size: 14px;
  line-height: 1.55;
  color: var(--text-2);
}
.email-notes__list li + li {
  margin-top: 4px;
}

.forwarding-field {
  max-width: 520px;
  font-family: var(--font-mono);
}

.confirm-card {
  border-color: var(--v-primary-base) !important;
  background: var(--surface-2);
}

.confirm-link {
  word-break: break-all;
}

.confirm-code {
  font-family: var(--font-mono);
  font-size: 1.1rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.steps {
  padding-left: 20px;
}

.steps li {
  margin-bottom: 6px;
}

.advanced >>> .v-expansion-panel-content__wrap {
  padding: 0;
}
</style>
