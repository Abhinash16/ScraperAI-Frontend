<template>
  <div class="settings-page">
    <ThingsToKnow feature="alerts" />

    <!-- HEADER -->
    <div class="d-flex flex-wrap align-center mb-4">
      <div class="mr-4 mb-2">
        <h1 class="page-title">Alerts</h1>
        <div class="page-subtitle">
          Choose who hears about serious complaints, customers who want a person, hot leads and problems:
          by email, in a Slack channel, or both. Each kind can go to a different team.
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

      <!-- 2. SLACK CHANNELS -->
      <v-card outlined rounded="lg" class="mb-4">
        <div class="d-flex align-start px-5 py-4">
          <v-avatar size="40" tile color="purple lighten-5" class="rounded-lg mr-3 flex-shrink-0">
            <v-icon size="20" color="purple darken-2">$slack</v-icon>
          </v-avatar>
          <div class="flex-grow-1">
            <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">
              Slack channels
              <span v-if="channels.length" class="text-caption grey--text ml-1">
                ({{ channels.length }}/{{ maxChannels }})
              </span>
            </div>
            <div class="text-caption grey--text text--darken-1">
              Connect a channel for each team, like one for customer service and one for your tech person.
              Then choose below which alerts go to which channel.
            </div>
          </div>
          <v-btn
            v-if="channels.length && channels.length < maxChannels"
            depressed
            color="primary"
            class="ml-3 flex-shrink-0"
            @click="openChannelDialog('add')"
          >
            <v-icon left size="16">$plus</v-icon>
            Add channel
          </v-btn>
        </div>
        <v-divider />

        <div class="pa-5">
          <v-alert
            v-if="removedNote"
            type="info"
            text
            dense
            rounded="lg"
            dismissible
            class="text-body-2"
            @input="removedNote = ''"
          >
            {{ removedNote }}
          </v-alert>

          <!-- No channels yet -->
          <div v-if="!channels.length" class="text-center py-4">
            <div class="text-body-2 grey--text text--darken-1 mb-3">
              No Slack channel connected yet. Alerts go by email only.
            </div>
            <v-btn depressed color="primary" @click="openChannelDialog('add')">
              <v-icon left size="16">$plus</v-icon>
              Connect a Slack channel
            </v-btn>
          </div>

          <!-- Channels -->
          <v-sheet
            v-for="ch in channels"
            :key="ch.id"
            outlined
            rounded="lg"
            class="px-4 py-3 mb-3"
          >
            <div class="d-flex flex-wrap align-start">
              <div class="mr-4 mb-2 channel-info">
                <div class="d-flex align-center">
                  <v-icon size="16" :color="ch.lastError ? 'error' : 'green darken-1'" class="mr-2">
                    {{ ch.lastError ? "$circle-alert" : "$circle-check" }}
                  </v-icon>
                  <span class="text-body-1 font-weight-bold">#{{ ch.name }}</span>
                </div>
                <div class="text-caption grey--text text--darken-1 webhook">{{ ch.webhook }}</div>
                <div class="text-caption grey--text text--darken-1">
                  Connected {{ formatDate(ch.connectedAt) }} ·
                  {{ ch.lastSentAt ? `last alert sent ${formatDate(ch.lastSentAt)}` : "no alerts sent yet" }}
                </div>
                <div v-if="kindsFor(ch.id).length" class="text-caption grey--text text--darken-2 mt-1">
                  Gets: {{ kindsFor(ch.id).join(", ") }}
                </div>
              </div>
              <v-spacer />
              <div class="d-flex flex-wrap">
                <v-btn small outlined color="primary" class="mr-2 mb-2" :loading="testingId === ch.id" @click="testChannel(ch)">
                  <v-icon left size="14">$send</v-icon>
                  Test
                </v-btn>
                <v-btn small outlined class="mr-2 mb-2" @click="openChannelDialog('rename', ch)">
                  <v-icon left size="14">$pencil</v-icon>
                  Rename
                </v-btn>
                <v-btn small outlined class="mr-2 mb-2" @click="openChannelDialog('replace', ch)">
                  <v-icon left size="14">$refresh-cw</v-icon>
                  Replace
                </v-btn>
                <v-btn small outlined color="error" class="mb-2" @click="removing = ch">
                  <v-icon left size="14">$trash-2</v-icon>
                  Remove
                </v-btn>
              </div>
            </div>

            <v-alert v-if="ch.lastError" type="error" text dense rounded="lg" class="text-body-2 mt-1 mb-0">
              <strong>Slack refused the last alert.</strong> {{ ch.lastError }}
              <span v-if="ch.lastErrorAt" class="d-block text-caption">{{ formatDate(ch.lastErrorAt) }}</span>
            </v-alert>
            <v-alert
              v-if="testResults[ch.id]"
              :type="testResults[ch.id].ok ? 'success' : 'error'"
              text
              dense
              rounded="lg"
              class="text-body-2 mt-2 mb-0"
            >
              {{ testText(testResults[ch.id]) }}
            </v-alert>
          </v-sheet>

          <div v-if="channels.length >= maxChannels" class="text-caption grey--text">
            You've connected the most channels you can ({{ maxChannels }}). Remove one to add another.
          </div>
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
              <th>Slack</th>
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
              <td class="slack-cell">
                <v-tooltip bottom :disabled="!!channels.length">
                  <template #activator="{ on, attrs }">
                    <div v-bind="attrs" v-on="on">
                      <v-select
                        :value="slackValue(kind)"
                        :items="slackItems"
                        outlined
                        dense
                        hide-details
                        :loading="!!savingKind[kind.key]"
                        :disabled="!channels.length || !!savingKind[kind.key]"
                        :aria-label="`${kind.label}: Slack channel`"
                        @change="pickSlack(kind, $event)"
                      />
                    </div>
                  </template>
                  Connect a Slack channel above first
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

    <!-- Add / rename / replace a channel -->
    <v-dialog v-model="channelDialog.open" max-width="600">
      <v-card v-if="channelDialog.open" rounded="lg">
        <v-card-title class="text-subtitle-1 font-weight-bold">{{ channelDialogTitle }}</v-card-title>
        <v-card-text>
          <ol v-if="channelDialog.mode !== 'rename'" class="steps text-body-2 mb-4">
            <li>
              In Slack, open <strong>Apps → Incoming WebHooks → Add to Slack</strong> and choose the channel.
            </li>
            <li>Copy the webhook URL (it starts with <code>https://hooks.slack.com/services/</code>).</li>
            <li>
              Paste it below and press <strong>Send test message</strong>. When it shows up in Slack, press
              <strong>{{ channelDialog.mode === "add" ? "Add" : "Save" }}</strong>.
            </li>
          </ol>

          <v-form @submit.prevent="saveChannel">
            <v-text-field
              v-if="channelDialog.mode !== 'rename'"
              v-model.trim="channelDialog.webhookUrl"
              label="Webhook URL"
              placeholder="https://hooks.slack.com/services/…"
              :error-messages="channelDialog.urlError"
              autocomplete="off"
              outlined
              dense
              @input="channelDialog.urlError = ''"
            />
            <v-text-field
              v-if="channelDialog.mode !== 'replace'"
              v-model.trim="channelDialog.name"
              label="Channel name"
              placeholder="cs-alerts"
              prefix="#"
              hint="The Slack channel's name, to tell your channels apart here."
              persistent-hint
              :error-messages="channelDialog.nameError"
              outlined
              dense
              @input="channelDialog.nameError = ''"
            />
            <SecretNotice v-if="channelDialog.mode !== 'rename'" class="mt-3" />
          </v-form>

          <v-alert
            v-if="channelDialog.testResult"
            :type="channelDialog.testResult.ok ? 'success' : 'error'"
            text
            dense
            rounded="lg"
            class="text-body-2 mt-3 mb-0"
          >
            {{ testText(channelDialog.testResult) }}
          </v-alert>
          <v-alert v-if="channelDialog.error" type="error" dense text rounded="lg" class="mt-3 mb-0 text-body-2">
            {{ channelDialog.error }}
          </v-alert>
        </v-card-text>
        <v-card-actions class="px-6 pb-4">
          <v-btn
            v-if="channelDialog.mode !== 'rename'"
            outlined
            color="primary"
            :loading="channelDialog.testing"
            :disabled="channelDialog.saving"
            @click="testNewWebhook"
          >
            <v-icon left size="16">$send</v-icon>
            Send test message
          </v-btn>
          <v-spacer />
          <v-btn outlined :disabled="channelDialog.saving" @click="channelDialog.open = false">Cancel</v-btn>
          <v-btn depressed color="primary" :loading="channelDialog.saving" @click="saveChannel">
            {{ channelDialog.mode === "add" ? "Add" : "Save" }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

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
      :value="!!removing"
      :title="removing ? `Remove #${removing.name}?` : 'Remove channel?'"
      :text="removeText"
      confirm-label="Remove"
      icon="$trash-2"
      :loading="savingChannel"
      @input="!$event && (removing = null)"
      @confirm="removeChannel"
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
  addSlackChannel,
  getNotifications,
  removeSlackChannel,
  testSlack,
  testSlackChannel,
  updateNotifications,
  updateSlackChannel,
} from "@/utils/notifications";

const OFF = "off";
const BAD_URL = "That isn't a Slack webhook URL. It starts with https://hooks.slack.com/services/";

const closedChannelDialog = () => ({
  open: false,
  mode: "add", // add | rename | replace
  channel: null,
  webhookUrl: "",
  name: "",
  urlError: "",
  nameError: "",
  testing: false,
  testResult: null,
  saving: false,
  error: "",
});

// A failed test request (429, 404…) reads like a refused test
function testFailure(err) {
  const fallback =
    err?.response?.status === 429
      ? "Wait a few seconds before sending another test."
      : "Couldn't send the test message. Try again.";
  return { ok: false, error: apiError(err, fallback) };
}

function urlProblem(url) {
  if (!url) return "Paste the webhook URL from Slack.";
  return SLACK_WEBHOOK_RE.test(url) ? "" : BAD_URL;
}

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

    channelDialog: closedChannelDialog(),
    testingId: null,
    testResults: {},
    removing: null,
    savingChannel: false,
    removedNote: "",

    savingKind: {},
    override: { open: false, kind: null, emails: [], saving: false, error: "" },
  }),

  computed: {
    channels() {
      return this.settings?.slackChannels || [];
    },
    maxChannels() {
      return this.settings?.maxSlackChannels || 5;
    },
    slackItems() {
      return [
        { text: "Off", value: OFF },
        ...this.channels.map((c) => ({ text: `#${c.name}`, value: c.id })),
      ];
    },
    emailsDirty() {
      const saved = this.settings?.emails || [];
      return saved.length !== this.emails.length || saved.some((e, i) => e !== this.emails[i]);
    },
    slackChip() {
      const n = this.channels.length;
      const failing = this.channels.filter((c) => c.lastError).length;
      if (failing)
        return {
          label: failing === 1 ? "Slack: 1 channel not delivering" : `Slack: ${failing} channels not delivering`,
          color: "red lighten-5",
          text: "red darken-3",
        };
      if (n)
        return {
          label: n === 1 ? "Slack: 1 channel" : `Slack: ${n} channels`,
          color: "green lighten-5",
          text: "green darken-3",
        };
      return { label: "Slack not connected", color: "grey lighten-3", text: "grey darken-2" };
    },
    channelDialogTitle() {
      const { mode, channel } = this.channelDialog;
      if (mode === "rename") return `Rename #${channel.name}`;
      if (mode === "replace") return `Replace the webhook for #${channel.name}`;
      return "Connect a Slack channel";
    },
    removeText() {
      if (!this.removing) return "";
      const kinds = this.kindsFor(this.removing.id);
      if (!kinds.length || this.channels.length === 1)
        return "Alerts stop going to this channel. Email alerts carry on as they are.";
      return `${kinds.join(", ")} will stop going to Slack until you pick another channel. Email alerts carry on as they are.`;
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

    testText(r) {
      return r.ok ? "Test message sent. Check your Slack channel." : r.error || "Slack didn't accept the test message.";
    },

    // Labels of the kinds whose Slack alerts go to this channel
    kindsFor(id) {
      return (this.settings?.kinds || [])
        .filter((k) => k.slack && k.slackChannel === id)
        .map((k) => k.label);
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

    // --- Slack channels ---
    openChannelDialog(mode, channel = null) {
      this.channelDialog = {
        ...closedChannelDialog(),
        open: true,
        mode,
        channel,
        name: mode === "rename" ? channel.name : "",
      };
    },

    async testNewWebhook() {
      const d = this.channelDialog;
      d.urlError = urlProblem(d.webhookUrl);
      if (d.urlError) return;
      d.testing = true;
      d.testResult = null;
      try {
        d.testResult = await testSlack(d.webhookUrl);
      } catch (err) {
        d.testResult = testFailure(err);
      } finally {
        d.testing = false;
      }
    },

    async saveChannel() {
      const d = this.channelDialog;
      const name = d.name.replace(/^#/, "");
      d.urlError = d.mode === "rename" ? "" : urlProblem(d.webhookUrl);
      d.nameError = d.mode !== "replace" && !name ? "Enter the channel's name." : "";
      if (d.urlError || d.nameError) return;
      d.saving = true;
      d.error = "";
      try {
        let settings;
        if (d.mode === "add") settings = await addSlackChannel({ webhookUrl: d.webhookUrl, name });
        else if (d.mode === "rename") settings = await updateSlackChannel(d.channel.id, { name });
        else settings = await updateSlackChannel(d.channel.id, { webhookUrl: d.webhookUrl });
        this.render(settings, { keepEmails: true });
        if (d.channel) this.$delete(this.testResults, d.channel.id);
        const messages = {
          add: `#${name} connected. Choose below which alerts go there.`,
          rename: "Channel renamed",
          replace: "Webhook replaced",
        };
        this.$toast.success(messages[d.mode]);
        d.open = false;
      } catch (err) {
        d.error = apiError(err, "Couldn't save the channel.");
      } finally {
        d.saving = false;
      }
    },

    async testChannel(ch) {
      this.testingId = ch.id;
      this.$delete(this.testResults, ch.id);
      try {
        this.$set(this.testResults, ch.id, await testSlackChannel(ch.id));
        // The result is kept like an alert's: refresh lastSentAt / lastError
        this.render(await getNotifications(), { keepEmails: true });
      } catch (err) {
        if (!this.testResults[ch.id]) this.$set(this.testResults, ch.id, testFailure(err));
      } finally {
        this.testingId = null;
      }
    },

    async removeChannel() {
      const ch = this.removing;
      const before = this.kindsFor(ch.id);
      this.savingChannel = true;
      try {
        const settings = await removeSlackChannel(ch.id);
        this.render(settings, { keepEmails: true });
        this.$delete(this.testResults, ch.id);
        // While other channels remain, kinds that went to it come back switched off
        const off = (settings.kinds || [])
          .filter((k) => before.includes(k.label) && !k.slack)
          .map((k) => k.label);
        this.removedNote = off.length
          ? `${off.join(" and ")} won't go to Slack until you pick another channel.`
          : "";
        this.$toast.success(`#${ch.name} removed`);
        this.removing = null;
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't remove the channel."));
      } finally {
        this.savingChannel = false;
      }
    },

    // --- Per kind ---
    slackValue(kind) {
      return kind.slack && kind.slackChannel ? kind.slackChannel : OFF;
    },

    pickSlack(kind, value) {
      if (value === OFF) this.saveKind(kind, { slack: false });
      else this.saveKind(kind, { slack: true, slackChannel: value });
    },

    async saveKind(kind, change) {
      this.$set(this.savingKind, kind.key, true);
      const before = { email: kind.email, slack: kind.slack, slackChannel: kind.slackChannel };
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

.channel-info {
  min-width: 0;
  max-width: 520px;
}

.recipients {
  max-width: 260px;
  word-break: break-word;
}

.slack-cell {
  min-width: 170px;
}

.kinds-table td {
  vertical-align: top;
  padding-top: 12px !important;
}
</style>
