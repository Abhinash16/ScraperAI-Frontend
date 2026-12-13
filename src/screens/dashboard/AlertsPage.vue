<template>
  <div class="settings-page">
    <ThingsToKnow feature="alerts" />

    <!-- HEADER -->
    <div class="d-flex flex-wrap align-center mb-4">
      <div class="mr-4 mb-2">
        <h1 class="page-title">Alerts</h1>
        <div class="page-subtitle">
          Choose where the bot tells your team about serious complaints, customers who want a person, hot
          leads and problems: by email, on Slack, or both.
        </div>
      </div>
      <v-spacer />
      <v-chip v-if="settings" label :color="slackChip.color" :text-color="slackChip.text" class="font-weight-bold mb-2">
        <v-icon left size="14">$slack</v-icon>
        {{ slackChip.label }}
      </v-chip>
    </div>

    <!-- Loading: the page's shape, not a lone spinner -->
    <div v-if="loading" aria-busy="true" aria-label="Loading">
      <v-card v-for="n in 3" :key="n" outlined class="pa-4 mb-4">
        <v-skeleton-loader type="heading, list-item-two-line, actions" />
      </v-card>
    </div>

    <v-alert v-else-if="loadError" type="error" text rounded="lg" class="text-body-2">
      <div class="d-flex align-center flex-wrap">
        <span class="mr-4">{{ loadError }}</span>
        <v-spacer />
        <v-btn small outlined color="error" @click="load">
          <v-icon left size="14">$refresh-cw</v-icon>
          Try again
        </v-btn>
      </div>
    </v-alert>

    <template v-else>
      <!-- 1. DEFAULT ADDRESSES -->
      <v-card outlined rounded="lg" class="mb-4">
        <div class="d-flex align-start px-5 py-4">
          <v-avatar size="40" tile color="green lighten-5" class="rounded-lg mr-3 flex-shrink-0">
            <v-icon size="20" color="green darken-2">$mail</v-icon>
          </v-avatar>
          <div>
            <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">
              Default alert addresses
              <span v-if="emails.length" class="text-caption grey--text ml-1">
                ({{ emails.length }}/{{ MAX_ALERT_EMAILS }})
              </span>
            </div>
            <div class="text-caption grey--text text--darken-1">
              Email alerts go to these addresses, unless you choose other addresses for a kind below. Leave
              empty to use your account email<template v-if="settings.defaultEmail">
                (<strong>{{ settings.defaultEmail }}</strong>)</template
              >.
            </div>
          </div>
        </div>
        <v-divider />
        <div class="pa-5">
          <EmailListEditor
            ref="defaultEditor"
            v-model="emails"
            :max="MAX_ALERT_EMAILS"
            :disabled="savingEmails"
            :empty-text="settings.defaultEmail ? `No addresses yet: alerts go to ${settings.defaultEmail}.` : 'No addresses yet.'"
          />
          <v-alert v-if="emailsError" type="error" dense text rounded="lg" class="mt-4 mb-0 text-body-2">
            {{ emailsError }}
          </v-alert>
          <div class="d-flex align-center mt-4">
            <span v-if="emailsDirty" class="text-caption amber--text text--darken-3 font-weight-bold">
              Unsaved changes
            </span>
            <v-spacer />
            <v-btn v-if="emailsDirty" text class="mr-2" :disabled="savingEmails" @click="resetEmails">Discard</v-btn>
            <v-btn color="primary" depressed :disabled="!emailsDirty" :loading="savingEmails" @click="saveEmails">
              Save addresses
            </v-btn>
          </div>
        </div>
      </v-card>

      <!-- 2. SLACK -->
      <v-card outlined rounded="lg" class="mb-4">
        <div class="d-flex align-start px-5 py-4">
          <v-avatar size="40" tile color="purple lighten-5" class="rounded-lg mr-3 flex-shrink-0">
            <v-icon size="20" color="purple darken-2">$slack</v-icon>
          </v-avatar>
          <div>
            <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">Slack</div>
            <div class="text-caption grey--text text--darken-1">
              Post alerts into one Slack channel, so your team sees them where they already talk.
            </div>
          </div>
        </div>
        <v-divider />

        <div class="pa-5">
          <v-alert v-if="slack.lastError" type="error" text dense rounded="lg" class="text-body-2">
            <strong>Slack refused the last alert.</strong> {{ slack.lastError }}
            <span v-if="slack.lastErrorAt" class="d-block text-caption">{{ formatDate(slack.lastErrorAt) }}</span>
          </v-alert>

          <!-- Connected -->
          <template v-if="slack.connected && !replacing">
            <div class="d-flex flex-wrap align-center mb-1">
              <v-icon size="18" color="green darken-1" class="mr-2">$circle-check</v-icon>
              <span class="text-body-1 font-weight-bold mr-2">
                {{ slack.channel ? `#${slack.channel.replace(/^#/, "")}` : "Connected" }}
              </span>
            </div>
            <div class="text-caption grey--text text--darken-1 webhook">{{ slack.webhook }}</div>
            <div class="text-caption grey--text text--darken-1 mt-1">
              Connected {{ formatDate(slack.connectedAt) }} ·
              {{ slack.lastSentAt ? `last alert sent ${formatDate(slack.lastSentAt)}` : "no alerts sent yet" }}
            </div>

            <v-alert v-if="testResult" :type="testResult.ok ? 'success' : 'error'" text dense rounded="lg" class="text-body-2 mt-3 mb-0">
                {{ testResult.ok ? "Test message sent. Check your Slack channel." : testResult.error || "Slack didn't accept the test message." }}
              </v-alert>

            <div class="d-flex flex-wrap mt-4">
              <v-btn outlined color="primary" class="mr-2 mb-2" :loading="testing" @click="test(false)">
                <v-icon left size="16">$send</v-icon>
                Send test message
              </v-btn>
              <v-btn outlined class="mr-2 mb-2" @click="startReplace">
                <v-icon left size="16">$refresh-cw</v-icon>
                Replace
              </v-btn>
              <v-spacer />
              <v-btn outlined color="error" class="mb-2" @click="disconnectOpen = true">
                <v-icon left size="16">$unlink</v-icon>
                Disconnect
              </v-btn>
            </div>
          </template>

          <!-- Not connected, or replacing the webhook -->
          <template v-else>
            <div class="text-subtitle-2 font-weight-bold mb-2">How to connect</div>
            <ol class="steps text-body-2 mb-4">
              <li>
                In Slack, open <strong>Apps → Incoming WebHooks → Add to Slack</strong> and choose the channel
                for alerts.
              </li>
              <li>Copy the webhook URL (it starts with <code>https://hooks.slack.com/services/</code>).</li>
              <li>Paste it below, press <strong>Send test message</strong>, and when it shows up in Slack, press <strong>Connect</strong>.</li>
            </ol>

            <v-form @submit.prevent="connect">
              <v-row dense>
                <v-col cols="12" md="8">
                  <v-text-field
                    v-model.trim="slackForm.webhookUrl"
                    label="Webhook URL"
                    placeholder="https://hooks.slack.com/services/…"
                    :error-messages="urlError"
                    autocomplete="off"
                    outlined
                    dense
                    @input="urlError = ''"
                  />
                </v-col>
                <v-col cols="12" md="4">
                  <v-text-field
                    v-model.trim="slackForm.channel"
                    label="Channel name (optional)"
                    placeholder="alerts"
                    prefix="#"
                    hint="Only shown here, to remind you where alerts go."
                    persistent-hint
                    outlined
                    dense
                  />
                </v-col>
              </v-row>
              <SecretNotice class="mt-2" />

              <v-alert v-if="testResult" :type="testResult.ok ? 'success' : 'error'" text dense rounded="lg" class="text-body-2 mt-3 mb-0">
                {{ testResult.ok ? "Test message sent. Check your Slack channel." : testResult.error || "Slack didn't accept the test message." }}
              </v-alert>
              <v-alert v-if="slackError" type="error" dense text rounded="lg" class="mt-3 mb-0 text-body-2">
                {{ slackError }}
              </v-alert>

              <div class="d-flex flex-wrap mt-4">
                <v-btn outlined color="primary" class="mr-2 mb-2" :loading="testing" @click="test(true)">
                  <v-icon left size="16">$send</v-icon>
                  Send test message
                </v-btn>
                <v-btn type="submit" depressed color="primary" class="mr-2 mb-2" :loading="savingSlack">
                  <v-icon left size="16">$plug</v-icon>
                  Connect
                </v-btn>
                <v-btn v-if="replacing" text class="mb-2" :disabled="savingSlack" @click="cancelReplace">Cancel</v-btn>
              </div>
            </v-form>
          </template>
        </div>
      </v-card>

      <!-- 3. PER KIND -->
      <v-card outlined rounded="lg" class="mb-4">
        <div class="d-flex align-start px-5 py-4">
          <v-avatar size="40" tile color="amber lighten-5" class="rounded-lg mr-3 flex-shrink-0">
            <v-icon size="20" color="amber darken-2">$bell</v-icon>
          </v-avatar>
          <div>
            <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">What goes where</div>
            <div class="text-caption grey--text text--darken-1">
              Changes here are saved straight away.
            </div>
          </div>
        </div>
        <v-divider />

        <v-simple-table class="kinds-table">
          <thead>
            <tr>
              <th>Alert</th>
              <th class="text-center">Email</th>
              <th class="text-center">Slack</th>
              <th>Email goes to</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="kind in settings.kinds" :key="kind.key">
              <td class="py-3">
                <div class="text-body-2 font-weight-bold grey--text text--darken-4">{{ kind.label }}</div>
                <div class="text-caption grey--text text--darken-1">{{ kind.description }}</div>
                <div v-if="kind.emailFollowsBotProfile" class="text-caption primary--text mt-1">
                  Email follows Bot Profile → Sales ("Email my team when a lead turns hot") until you change it here.
                </div>
              </td>
              <td class="text-center">
                <v-switch
                  :input-value="kind.email"
                  color="success"
                  inset
                  hide-details
                  class="d-inline-flex mt-0 pt-0"
                  :disabled="!!savingKind[kind.key]"
                  :aria-label="`${kind.label}: email on or off`"
                  @change="saveKind(kind, { email: !!$event })"
                />
              </td>
              <td class="text-center">
                <v-tooltip bottom :disabled="slack.connected">
                  <template #activator="{ on, attrs }">
                    <span v-bind="attrs" class="d-inline-flex" v-on="on">
                      <v-switch
                        :input-value="slack.connected && kind.slack"
                        color="success"
                        inset
                        hide-details
                        class="mt-0 pt-0"
                        :disabled="!slack.connected || !!savingKind[kind.key]"
                        :aria-label="`${kind.label}: Slack on or off`"
                        @change="saveKind(kind, { slack: !!$event })"
                      />
                    </span>
                  </template>
                  Connect Slack above first
                </v-tooltip>
              </td>
              <td>
                <div class="text-caption grey--text text--darken-2 recipients">
                  <template v-if="kind.emails && kind.emails.length">{{ kind.emails.join(", ") }}</template>
                  <template v-else>Default addresses</template>
                </div>
                <v-btn x-small text color="primary" class="px-0" @click="openOverride(kind)">
                  {{ kind.emails && kind.emails.length ? "Change" : "Send to other addresses" }}
                </v-btn>
              </td>
            </tr>
          </tbody>
        </v-simple-table>
      </v-card>
    </template>

    <!-- Per-kind addresses -->
    <v-dialog v-model="override.open" max-width="520">
      <v-card v-if="override.kind" rounded="lg">
        <v-card-title class="text-subtitle-1 font-weight-bold">
          {{ override.kind.label }}: email addresses
        </v-card-title>
        <v-card-text>
          <div class="text-body-2 grey--text text--darken-1 mb-4">
            These addresses get this alert instead of your default addresses. Leave empty to use the defaults.
          </div>
          <EmailListEditor
            v-model="override.emails"
            :max="MAX_ALERT_EMAILS"
            :disabled="override.saving"
            empty-text="Empty: the default addresses get this alert."
          />
          <v-alert v-if="override.error" type="error" dense text rounded="lg" class="mt-4 mb-0 text-body-2">
            {{ override.error }}
          </v-alert>
        </v-card-text>
        <v-card-actions class="px-6 pb-4">
          <v-btn v-if="override.kind.emails && override.kind.emails.length" text :disabled="override.saving" @click="override.emails = []">
            Use the defaults
          </v-btn>
          <v-spacer />
          <v-btn outlined :disabled="override.saving" @click="override.open = false">Cancel</v-btn>
          <v-btn depressed color="primary" :loading="override.saving" @click="saveOverride">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <ConfirmDialog
      v-model="disconnectOpen"
      title="Disconnect Slack?"
      text="Alerts stop going to Slack. Email alerts carry on as they are."
      confirm-label="Disconnect"
      icon="$unlink"
      :loading="savingSlack"
      @confirm="disconnect"
    />
  </div>
</template>

<script>
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import SecretNotice from "@/components/SecretNotice.vue";
import ConfirmDialog from "@/components/team/ConfirmDialog.vue";
import EmailListEditor from "@/components/alerts/EmailListEditor.vue";
import { apiError, formatDate } from "@/utils/knowledge";
import {
  MAX_ALERT_EMAILS,
  SLACK_WEBHOOK_RE,
  getNotifications,
  testSlack,
  updateNotifications,
} from "@/utils/notifications";

const emptySlackForm = () => ({ webhookUrl: "", channel: "" });

export default {
  name: "AlertsPage",

  components: { ThingsToKnow, SecretNotice, ConfirmDialog, EmailListEditor },

  data: () => ({
    MAX_ALERT_EMAILS,
    settings: null,
    loading: true,
    loadError: "",

    emails: [],
    savingEmails: false,
    emailsError: "",

    replacing: false,
    slackForm: emptySlackForm(),
    urlError: "",
    slackError: "",
    testing: false,
    testResult: null,
    savingSlack: false,
    disconnectOpen: false,

    savingKind: {},
    override: { open: false, kind: null, emails: [], saving: false, error: "" },
  }),

  computed: {
    slack() {
      return this.settings?.slack || {};
    },
    emailsDirty() {
      const saved = this.settings?.emails || [];
      return saved.length !== this.emails.length || saved.some((e, i) => e !== this.emails[i]);
    },
    slackChip() {
      if (this.slack.connected && this.slack.lastError)
        return { label: "Slack: not delivering", color: "red lighten-5", text: "red darken-3" };
      if (this.slack.connected)
        return { label: "Slack connected", color: "green lighten-5", text: "green darken-3" };
      return { label: "Slack not connected", color: "grey lighten-3", text: "grey darken-2" };
    },
  },

  created() {
    this.load();
  },

  methods: {
    formatDate,

    async load() {
      this.loading = true;
      this.loadError = "";
      try {
        this.render(await getNotifications());
      } catch (err) {
        this.loadError = apiError(err, "We couldn't load your alert settings. Try again in a moment.");
      } finally {
        this.loading = false;
      }
    },

    // Unsaved default addresses survive a save of something else
    render(settings, { keepEmails = false } = {}) {
      this.settings = settings;
      if (!keepEmails) this.emails = [...(settings.emails || [])];
    },

    // --- Default addresses ---
    resetEmails() {
      this.emails = [...(this.settings.emails || [])];
      this.emailsError = "";
      this.$refs.defaultEditor?.clearDraft();
    },

    async saveEmails() {
      this.savingEmails = true;
      this.emailsError = "";
      try {
        this.render(await updateNotifications({ emails: this.emails }));
        this.$toast.success(this.emails.length ? "Alert addresses saved" : "Cleared. Alerts go to your account email");
      } catch (err) {
        this.emailsError = apiError(err, "Couldn't save the addresses.");
      } finally {
        this.savingEmails = false;
      }
    },

    // --- Slack ---
    startReplace() {
      this.replacing = true;
      this.slackForm = { webhookUrl: "", channel: this.slack.channel || "" };
      this.testResult = null;
      this.slackError = "";
      this.urlError = "";
    },

    cancelReplace() {
      this.replacing = false;
      this.slackForm = emptySlackForm();
      this.testResult = null;
      this.slackError = "";
      this.urlError = "";
    },

    checkUrl() {
      const url = this.slackForm.webhookUrl;
      if (!url) this.urlError = "Paste the webhook URL from Slack.";
      else if (!SLACK_WEBHOOK_RE.test(url))
        this.urlError = "That isn't a Slack webhook URL. It starts with https://hooks.slack.com/services/";
      return !this.urlError;
    },

    // withUrl: try the URL in the form; otherwise the saved webhook
    async test(withUrl) {
      if (withUrl && !this.checkUrl()) return;
      this.testing = true;
      this.testResult = null;
      try {
        this.testResult = await testSlack(withUrl ? this.slackForm.webhookUrl : undefined);
      } catch (err) {
        const fallback =
          err?.response?.status === 429
            ? "Wait a few seconds before sending another test."
            : "Couldn't send the test message. Try again.";
        this.testResult = { ok: false, error: apiError(err, fallback) };
      } finally {
        this.testing = false;
      }
    },

    async connect() {
      if (!this.checkUrl()) return;
      this.savingSlack = true;
      this.slackError = "";
      try {
        const channel = this.slackForm.channel.replace(/^#/, "");
        const body = { slack: { webhookUrl: this.slackForm.webhookUrl } };
        if (channel) body.slack.channel = channel;
        this.render(await updateNotifications(body), { keepEmails: true });
        this.$toast.success(this.replacing ? "Slack webhook replaced" : "Slack connected");
        this.replacing = false;
        this.slackForm = emptySlackForm();
        this.testResult = null;
      } catch (err) {
        this.slackError = apiError(err, "Couldn't connect Slack.");
      } finally {
        this.savingSlack = false;
      }
    },

    async disconnect() {
      this.savingSlack = true;
      try {
        this.render(await updateNotifications({ slack: null }), { keepEmails: true });
        this.testResult = null;
        this.$toast.success("Slack disconnected");
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't disconnect Slack."));
      } finally {
        this.savingSlack = false;
        this.disconnectOpen = false;
      }
    },

    // --- Per kind ---
    async saveKind(kind, change) {
      this.$set(this.savingKind, kind.key, true);
      const before = { email: kind.email, slack: kind.slack };
      Object.assign(kind, change);
      try {
        this.render(await updateNotifications({ kinds: { [kind.key]: change } }), { keepEmails: true });
      } catch (err) {
        Object.assign(kind, before);
        this.$toast.error(apiError(err, `Couldn't change "${kind.label}".`));
      } finally {
        this.$set(this.savingKind, kind.key, false);
      }
    },

    openOverride(kind) {
      this.override = { open: true, kind, emails: [...(kind.emails || [])], saving: false, error: "" };
    },

    async saveOverride() {
      const { kind, emails } = this.override;
      this.override.saving = true;
      this.override.error = "";
      try {
        this.render(await updateNotifications({ kinds: { [kind.key]: { emails } } }), { keepEmails: true });
        this.override.open = false;
        this.$toast.success(emails.length ? `"${kind.label}" addresses saved` : `"${kind.label}" uses the default addresses`);
      } catch (err) {
        this.override.error = apiError(err, "Couldn't save the addresses.");
      } finally {
        this.override.saving = false;
      }
    },
  },
};
</script>

<style scoped>
.steps {
  padding-left: 20px;
}

.steps li {
  margin-bottom: 6px;
}

.webhook {
  font-family: monospace;
  word-break: break-all;
}

.recipients {
  max-width: 260px;
  word-break: break-word;
}

.kinds-table td {
  vertical-align: top;
  padding-top: 12px !important;
}
</style>
