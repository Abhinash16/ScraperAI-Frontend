<template>
  <div class="settings-page">
    <ThingsToKnow feature="scraperdesk" />

    <!-- HEADER -->
    <div class="d-flex flex-wrap align-center mb-4">
      <div class="mr-4 mb-2">
        <h1 class="page-title">scraperDesk</h1>
        <div class="page-subtitle">
          Connect your scraperDesk so the bot can raise service requests (SRs) there, and every hand-over
          to your team becomes an SR.
        </div>
      </div>
      <v-spacer />
      <v-chip v-if="settings" label :color="status.color" :text-color="status.text" class="font-weight-bold mb-2">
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

    <!-- NOT AVAILABLE / COULDN'T LOAD: still say what scraperDesk is -->
    <template v-else-if="loadError">
      <v-card outlined rounded="lg" class="pa-5 mb-4">
        <div class="d-flex align-center mb-3">
          <v-avatar color="primary lighten-5" size="44" class="mr-3">
            <v-icon color="primary">$clipboard-list</v-icon>
          </v-avatar>
          <div>
            <div class="text-subtitle-1 font-weight-bold">
              {{ unavailable ? "scraperDesk isn't available on your account yet" : "We couldn't load your scraperDesk settings" }}
            </div>
            <div class="text-body-2 grey--text text--darken-1">
              {{ unavailable ? "We're switching it on. Try again in a little while, or write to info@on-track.in." : loadError }}
            </div>
          </div>
        </div>
        <DeskIntro />
        <div class="d-flex flex-wrap mt-4">
          <v-btn color="primary" depressed class="font-weight-bold mr-2 mb-2" :loading="loading" @click="load">
            <v-icon left size="16">$refresh-cw</v-icon>
            Try again
          </v-btn>
          <v-btn outlined color="primary" class="font-weight-bold mb-2" :href="DESK_URL" target="_blank" rel="noopener">
            View scraperDesk
            <v-icon right size="16">$external-link</v-icon>
          </v-btn>
        </div>
      </v-card>
    </template>

    <template v-else>
      <v-alert v-if="!canEdit" type="info" text dense rounded="lg" class="mb-4">
        You can see these settings, but only people who can manage settings can change them.
      </v-alert>

      <!-- NOT CONNECTED YET: what scraperDesk is -->
      <v-card v-if="!settings.apiKeyConfigured" outlined rounded="lg" class="pa-4 mb-4 intro-card">
        <div class="d-flex flex-wrap align-start">
          <div class="mr-4 mb-2 intro-text">
            <div class="text-subtitle-1 font-weight-bold mb-1">New to scraperDesk?</div>
            <DeskIntro />
          </div>
          <v-spacer />
          <v-btn outlined color="primary" class="font-weight-bold mb-2" :href="DESK_URL" target="_blank" rel="noopener">
            View scraperDesk
            <v-icon right size="16">$external-link</v-icon>
          </v-btn>
        </div>
      </v-card>

      <!-- 1. STEPS -->
      <v-card outlined rounded="lg" class="pa-4 mb-4">
        <div class="text-subtitle-1 font-weight-bold mb-2">How to connect</div>
        <ol class="steps text-body-2">
          <li>
            In <a :href="DESK_URL" target="_blank" rel="noopener">scraperDesk</a>, open
            <strong>API clients → New API client</strong>, choose the <strong>Manage tickets</strong> preset and
            copy the key (it starts with <code>srk_</code> and is shown only once).
          </li>
          <li>Paste it below and press <strong>Check</strong>.</li>
          <li>Choose what the bot does and the hand-over funnel, switch it on, and press <strong>Save</strong>.</li>
        </ol>
        <div class="d-flex align-start text-body-2 grey--text text--darken-2 mt-3">
          <v-icon size="16" color="primary" class="mr-2 mt-1">$info</v-icon>
          <span>
            One system raises the bot's service requests: your own request action if you have one, otherwise
            scraperDesk. Hand-overs always go to scraperDesk.
          </span>
        </div>
      </v-card>

      <v-form :disabled="formDisabled" @submit.prevent="save">
        <!-- 2. CONNECTION -->
        <v-card outlined rounded="lg" class="pa-4 mb-4">
          <div class="d-flex align-center mb-3">
            <v-icon class="mr-2" color="grey darken-1">$plug</v-icon>
            <span class="text-subtitle-1 font-weight-bold">Connection</span>
          </div>
          <v-row dense>
            <v-col cols="12" md="5">
              <v-text-field
                v-model.trim="form.url"
                label="scraperDesk address"
                :placeholder="DESK_URL"
                hint="Change it only if your business has its own scraperDesk address."
                persistent-hint
                outlined
                dense
              />
            </v-col>
            <v-col cols="12" md="7">
              <v-text-field
                v-model.trim="form.apiKey"
                label="API key"
                :placeholder="settings.apiKeyConfigured ? 'Key saved' : 'srk_…'"
                :hint="settings.apiKeyConfigured ? 'Key saved. Paste a new one only to replace it.' : 'The key from scraperDesk → API clients.'"
                persistent-hint
                :type="showKey ? 'text' : 'password'"
                :append-icon="showKey ? '$eye-off' : '$eye'"
                autocomplete="off"
                outlined
                dense
                @click:append="showKey = !showKey"
              />
            </v-col>
          </v-row>
          <SecretNotice class="mt-2 mb-3" />

          <div class="d-flex flex-wrap align-center">
            <v-btn
              outlined
              color="primary"
              class="font-weight-bold mr-3 mb-2"
              :loading="checking"
              :disabled="formDisabled"
              @click="check"
            >
              <v-icon left size="16">$refresh-cw</v-icon>
              Check
            </v-btn>
            <div v-if="checkResult" class="d-flex align-start text-body-2 mb-2 check-line">
              <v-icon size="18" class="mr-2 mt-n1" :color="checkResult.ok ? 'success' : 'error'">
                {{ checkResult.ok ? "$circle-check" : "$circle-x" }}
              </v-icon>
              <span :class="checkResult.ok ? 'success--text text--darken-1' : 'error--text'">{{ checkResult.message }}</span>
            </div>
          </div>

          <v-alert
            v-if="settings.lastError"
            type="warning"
            text
            dense
            rounded="lg"
            class="mt-3 mb-0 text-body-2"
          >
            Last problem<template v-if="settings.lastCheckedAt"> ({{ formatDate(settings.lastCheckedAt) }})</template>:
            {{ settings.lastError }}
          </v-alert>
        </v-card>

        <!-- 3. WHAT THE BOT DOES -->
        <v-card outlined rounded="lg" class="pa-4 mb-4">
          <div class="text-subtitle-1 font-weight-bold mb-3">What the bot does</div>

          <v-switch
            v-model="form.raiseFromChat"
            inset
            dense
            hide-details
            color="primary"
            class="mt-0"
            label="Raise SRs from chats"
          />
          <div class="text-caption grey--text text--darken-1 ml-12 mb-4">
            When a customer has a problem your team must handle, the bot offers to raise a service request.
            On a yes it raises it and tells the customer the SR code. It picks the funnel itself from your
            scraperDesk funnels.
          </div>
          <v-alert
            v-if="form.raiseFromChat && settings.raiseFromChatActive === false && settings.raiseFromChatNote"
            type="info"
            text
            dense
            rounded="lg"
            class="ml-12 mb-4 text-body-2"
          >
            {{ settings.raiseFromChatNote }}
            <div v-if="ownActions.length" class="mt-1">
              Your request action:
              <template v-for="(a, i) in ownActions">
                <router-link :key="a.key" to="/dashboard/actions">{{ a.name }}</router-link><span
                  v-if="i < ownActions.length - 1"
                  :key="`${a.key}-sep`"
                >, </span>
              </template>
            </div>
          </v-alert>

          <v-switch
            v-model="form.handoffEnabled"
            inset
            dense
            hide-details
            color="primary"
            class="mt-0"
            label="Hand-overs become SRs"
          />
          <div class="text-caption grey--text text--darken-1 ml-12 mb-2">
            When the bot hands a chat to a person (the customer asks for one, or a serious complaint), an SR is
            created with the latest messages. If the customer already has an open SR in that funnel, the
            hand-over is added to it instead.
          </div>
          <div v-if="form.handoffEnabled" class="ml-12 mb-2 funnel-field">
            <v-select
              v-model="form.handoffFunnel"
              :items="funnelItems"
              item-text="text"
              item-value="value"
              label="Hand-over funnel"
              :no-data-text="'Press Check to load your funnels'"
              outlined
              dense
              hide-details="auto"
              :hint="funnels.length ? '' : 'Press Check to load your scraperDesk funnels.'"
              persistent-hint
            />
          </div>

          <v-divider class="my-4" />

          <div class="text-body-2 font-weight-medium mb-1">Channels</div>
          <div class="text-caption grey--text text--darken-1 mb-2">
            Where the bot may raise SRs and send hand-overs.
          </div>
          <div v-for="c in DESK_CHANNELS" :key="c.value" class="mb-1">
            <v-checkbox
              v-model="form.channels"
              :value="c.value"
              dense
              hide-details
              class="mt-0"
            >
              <template #label>
                <v-icon size="16" class="mr-2">{{ c.icon }}</v-icon>
                {{ c.label }}
              </template>
            </v-checkbox>
            <div v-if="c.note" class="text-caption grey--text ml-8">{{ c.note }}</div>
          </div>
        </v-card>

        <!-- 4. ON / OFF + SAVE -->
        <v-card outlined rounded="lg" class="pa-4 mb-4">
          <v-switch
            v-model="form.enabled"
            inset
            dense
            hide-details
            color="success"
            class="mt-0"
            :label="form.enabled ? 'On: the bot uses scraperDesk' : 'Off: the bot doesn\'t use scraperDesk'"
          />
          <div class="text-caption grey--text mt-1">
            Saving with it on checks the key again. A key that can't be used is never switched on.
          </div>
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
          <v-btn v-if="dirty && !saving" text class="mr-2 mb-2" @click="reset">Discard changes</v-btn>
        </div>

        <section v-if="canEdit && settings.apiKeyConfigured" class="danger-zone" aria-label="Danger zone">
          <div class="danger-zone__title">Danger zone</div>
          <div class="danger-zone__row">
            <div class="danger-zone__text">
              Remove the saved key. The bot stops raising SRs and sending hand-overs to scraperDesk.
            </div>
            <v-btn
              outlined
              color="error"
              :disabled="formDisabled"
              @click="disconnectOpen = true"
            >
              <v-icon left size="16">$unlink</v-icon>
              Disconnect
            </v-btn>
          </div>
        </section>
      </v-form>
    </template>

    <ConfirmDialog
      v-model="disconnectOpen"
      title="Disconnect scraperDesk?"
      text="The saved key is removed and the bot stops raising SRs and sending hand-overs to scraperDesk. SRs already in scraperDesk stay there."
      confirm-label="Disconnect"
      icon="$unlink"
      :loading="saving"
      @confirm="disconnect"
    />
  </div>
</template>

<script>
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import SecretNotice from "@/components/SecretNotice.vue";
import ConfirmDialog from "@/components/team/ConfirmDialog.vue";
import { apiError, can, formatDate, loadMyPermissions } from "@/utils/knowledge";
import {
  DESK_CHANNELS,
  DESK_URL,
  checkDesk,
  getDeskSettings,
  updateDeskSettings,
} from "@/utils/scraperDesk";

// What scraperDesk is, for accounts that haven't connected it
const DeskIntro = {
  render(h) {
    const point = (text) => h("li", { class: "mb-1" }, text);
    return h("div", { class: "text-body-2 grey--text text--darken-2" }, [
      h(
        "p",
        { class: "mb-2" },
        "scraperDesk is the CRM desk of scraperAI, where your team works customers' service requests: complaints, breakdowns, refunds and callbacks. Each one is owned, followed up and closed, with its history kept.",
      ),
      h("ul", { class: "pl-5" }, [
        point("Once connected, the bot raises SRs there itself and tells the customer the SR code."),
        point("Every chat the bot hands to your team becomes an SR, so nothing gets lost."),
        point("You need a scraperDesk account. Write to info@on-track.in if you don't have one yet."),
      ]),
    ]);
  },
};

// Editable copy of the server state. The key field starts empty: the saved
// key is never sent back, and an empty field keeps it.
function toForm(s) {
  return {
    enabled: !!s.enabled,
    url: s.url || DESK_URL,
    apiKey: "",
    channels: [...(s.channels || [])],
    raiseFromChat: s.raiseFromChat !== false,
    handoffEnabled: s.handoff?.enabled !== false,
    handoffFunnel: s.handoff?.funnel || "",
  };
}

function toBody(form) {
  const body = {
    enabled: form.enabled,
    url: form.url,
    channels: [...form.channels].sort(),
    raiseFromChat: form.raiseFromChat,
    handoff: { enabled: form.handoffEnabled, funnel: form.handoffFunnel || "" },
  };
  if (form.apiKey) body.apiKey = form.apiKey;
  return body;
}

export default {
  name: "ScraperDeskPage",

  components: { ThingsToKnow, SecretNotice, ConfirmDialog, DeskIntro },

  data: () => ({
    DESK_URL,
    DESK_CHANNELS,
    settings: null,
    form: null,
    saved: "",
    perms: [],
    loading: true,
    loadError: "",
    unavailable: false,
    showKey: false,
    checking: false,
    checkResult: null,
    saving: false,
    saveError: "",
    disconnectOpen: false,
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
    ownActions() {
      return this.settings?.ownRequestActions || [];
    },
    // A successful check shows the desk's current funnels before saving
    funnels() {
      const fromCheck = this.checkResult?.ok ? this.checkResult.funnels || [] : [];
      return fromCheck.length ? fromCheck : this.settings?.funnels || [];
    },
    funnelItems() {
      const items = this.funnels.map((f) => ({
        value: f.slug,
        text: f.category ? `${f.name} · ${f.category}` : f.name,
      }));
      if (!items.length) return items;
      const first = items[0].text;
      return [{ value: "", text: `The first funnel (${first})` }, ...items];
    },
    status() {
      const s = this.settings;
      const org = s.org?.name;
      if (s.enabled && s.apiKeyConfigured)
        return {
          label: org ? `Connected to ${org}` : "Connected",
          icon: "$circle-check",
          color: "green lighten-5",
          text: "green darken-3",
        };
      if (s.apiKeyConfigured)
        return {
          label: org ? `Off · key saved for ${org}` : "Off · key saved",
          icon: "$pause",
          color: "grey lighten-3",
          text: "grey darken-2",
        };
      return { label: "Not connected", icon: "$unlink", color: "grey lighten-3", text: "grey darken-2" };
    },
  },

  async created() {
    this.perms = await loadMyPermissions().catch(() => []);
    await this.load();
  },

  methods: {
    formatDate,

    async load() {
      this.loading = true;
      this.loadError = "";
      this.unavailable = false;
      try {
        this.render(await getDeskSettings());
      } catch (err) {
        // 404: the connection isn't available on this server yet
        this.unavailable = err?.response?.status === 404;
        this.loadError = apiError(err, "Something went wrong. Try again in a moment.");
      } finally {
        this.loading = false;
      }
    },

    render(settings) {
      this.settings = settings;
      this.form = toForm(settings);
      this.saved = JSON.stringify(toBody(this.form));
      this.showKey = false;
    },

    reset() {
      this.render(this.settings);
      this.saveError = "";
    },

    async check() {
      this.checking = true;
      this.checkResult = null;
      try {
        const body = { url: this.form.url };
        if (this.form.apiKey) body.apiKey = this.form.apiKey;
        this.checkResult = await checkDesk(body);
      } catch (err) {
        this.checkResult = { ok: false, message: apiError(err, "Couldn't check the connection. Try again.") };
      } finally {
        this.checking = false;
      }
    },

    validate() {
      if (!this.form.channels.length) return "Choose at least one channel.";
      if (!this.form.url) return "Enter the scraperDesk address.";
      return "";
    },

    async save() {
      if (this.formDisabled || !this.dirty) return;
      this.saveError = this.validate();
      if (this.saveError) return;
      this.saving = true;
      try {
        const { settings, check } = await updateDeskSettings(toBody(this.form));
        if (check) this.checkResult = check;
        this.render(settings);
        this.$toast.success(settings.enabled ? "Saved. The bot uses scraperDesk now." : "Saved");
      } catch (err) {
        // A failed check while switching on: nothing was saved
        const check = err?.response?.data?.check;
        if (check) this.checkResult = check;
        this.saveError = apiError(err, "Couldn't save your scraperDesk settings.");
      } finally {
        this.saving = false;
      }
    },

    async disconnect() {
      this.saving = true;
      this.saveError = "";
      try {
        const { settings } = await updateDeskSettings({ apiKey: "" });
        this.checkResult = null;
        this.render(settings);
        this.$toast.success("scraperDesk disconnected");
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't disconnect scraperDesk."));
      } finally {
        this.saving = false;
        this.disconnectOpen = false;
      }
    },
  },
};
</script>

<style scoped>
.intro-card {
  background: linear-gradient(120deg, var(--surface-2), var(--surface-2));
}

.intro-text {
  max-width: 720px;
}

.steps {
  padding-left: 20px;
}

.steps li {
  margin-bottom: 6px;
}

.check-line {
  max-width: 640px;
}

.funnel-field {
  max-width: 420px;
}
</style>
