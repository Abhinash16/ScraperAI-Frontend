<template>
  <div class="settings-page">
    <ThingsToKnow feature="phone-line" />

    <!-- HEADER -->
    <div class="d-flex flex-wrap align-center mb-4">
      <div class="mr-4 mb-2">
        <h1 class="page-title">
          Phone line
        </h1>
        <div class="page-subtitle">
          Choose how the AI sounds on calls, and try it from any phone with a test link.
        </div>
      </div>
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

    <v-alert v-else-if="loadError" type="error" text rounded="lg">{{ loadError }}</v-alert>

    <template v-else>
      <v-alert v-if="!canEdit" type="info" text dense rounded="lg" class="mb-4">
        You can see these settings, but only people who can manage settings can change them.
      </v-alert>

      <!-- 1. PHONE NUMBER (coming soon) -->
      <v-card outlined rounded="lg" class="pa-4 mb-4">
        <div class="d-flex align-center mb-1">
          <v-icon class="mr-2" color="grey darken-1">$phone</v-icon>
          <span class="text-subtitle-1 font-weight-bold">Phone number</span>
          <v-chip x-small label color="amber lighten-4" text-color="amber darken-4" class="font-weight-bold ml-2">
            Coming soon
          </v-chip>
        </div>
        <div class="text-body-2 grey--text text--darken-1">
          Customers will be able to call your number and talk to the AI. Until then, use test links below.
        </div>
        <template v-if="hasLine">
          <div class="d-flex flex-wrap mt-3">
            <v-chip v-for="n in line.numbers" :key="n" label class="mr-2 mb-1">
              <v-icon left size="14">$phone</v-icon>
              {{ n }}
            </v-chip>
          </div>
          <div class="d-flex align-center text-body-2 mt-1">
            <v-icon size="16" :color="status.color" class="mr-1">{{ status.icon }}</v-icon>
            {{ status.text }}
          </div>
        </template>
      </v-card>

      <!-- 2. TEST LINKS -->
      <TestLinks :can-edit="canEdit" :languages="choices.languages" />

      <v-form :disabled="formDisabled" @submit.prevent="save">
        <!-- 3. WHEN THE AI ANSWERS (real calls only) -->
        <v-card outlined rounded="lg" class="pa-4 mb-4">
          <div class="d-flex align-center mb-1">
            <span class="text-subtitle-1 font-weight-bold">When the AI answers</span>
            <v-chip x-small label color="amber lighten-4" text-color="amber darken-4" class="font-weight-bold ml-2">
              Coming soon
            </v-chip>
          </div>
          <div class="text-caption grey--text text--darken-1 mb-3">
            For calls to your phone number. Test links ignore these hours.
          </div>

          <v-radio-group v-model="form.mode" class="mt-0" hide-details>
            <v-radio v-for="m in choices.modes" :key="m.value" :label="m.label" :value="m.value" />
          </v-radio-group>

          <div v-if="form.mode === 'schedule'" class="mt-4">
            <div class="text-body-2 mb-2">The AI answers between</div>
            <div class="d-flex flex-wrap align-center">
              <v-text-field v-model="form.hours.from" type="time" label="From" outlined dense hide-details class="time-field mr-3 mb-2" />
              <v-text-field v-model="form.hours.to" type="time" label="To" outlined dense hide-details class="time-field mb-2" />
            </div>
            <div class="text-caption grey--text">
              In your business's time zone (Bot Profile → Business facts). Hours can run past midnight,
              like 20:00 to 06:00. Outside them, calls go to your team.
            </div>
          </div>

          <v-divider class="my-4" />

          <div class="text-body-2 font-weight-medium mb-1">When a caller asks for a person</div>
          <v-switch
            v-model="form.alwaysHandOff"
            inset
            dense
            hide-details
            color="primary"
            class="mt-0 mb-2"
            label="Always hand the call to your team"
          />
          <template v-if="!form.alwaysHandOff">
            <div class="text-body-2 mb-2">Your team takes calls between</div>
            <div class="d-flex flex-wrap align-center">
              <v-text-field v-model="form.agentHours.from" type="time" label="From" outlined dense hide-details class="time-field mr-3 mb-2" />
              <v-text-field v-model="form.agentHours.to" type="time" label="To" outlined dense hide-details class="time-field mb-2" />
            </div>
            <div class="text-caption grey--text">
              <template v-if="form.callbackOn">
                Outside these hours, a caller who asks for a person hears your team's hours and is offered a call back.
              </template>
              <template v-else>
                Outside these hours, a caller who asks for a person hears your team's hours and stays with the AI.
              </template>
              Support hours in Bot Profile → Business facts → Contact, if set, are used instead when the bot tells
              customers when your team will call back.
            </div>

            <v-switch
              v-model="form.callbackOn"
              inset
              dense
              hide-details
              color="primary"
              class="mt-4"
              label="Offer a call back outside agent hours"
            />
            <div class="text-caption grey--text mt-1">
              The AI asks "Shall I ask them to call you back on this number?". On a yes, it raises a request
              with one of your request actions and sends the caller a WhatsApp message.
            </div>
            <div v-if="form.callbackOn" class="mt-3">
              <v-row dense>
                <v-col cols="12" sm="6">
                  <v-select
                    v-model="form.callback.action"
                    :items="actionItems"
                    label="Request action"
                    outlined
                    dense
                    :loading="actionsLoading"
                    :no-data-text="actionsError || 'You have no request actions yet (Actions page)'"
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="form.callback.template"
                    label="WhatsApp template name"
                    outlined
                    dense
                    hint="An approved template with no variables"
                    persistent-hint
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model="form.callback.language"
                    label="Template language"
                    outlined
                    dense
                    hint="Language code of the approved template, e.g. en"
                    persistent-hint
                  />
                </v-col>
              </v-row>

              <div class="text-body-2 mt-3 mb-1">Fixed inputs</div>
              <div class="text-caption grey--text mb-2">
                Sent with every call back request, e.g. type = sr-general. The caller's words are added as the
                description if the action has one.
              </div>
              <div v-for="row in form.callback.inputs" :key="row.id" class="d-flex align-center mb-2">
                <v-combobox
                  v-model="row.name"
                  :items="inputNames"
                  label="Input"
                  outlined
                  dense
                  hide-details
                  class="mr-2"
                />
                <v-combobox
                  v-model="row.value"
                  :items="inputChoices(row.name)"
                  label="Value"
                  outlined
                  dense
                  hide-details
                  class="mr-1"
                />
                <v-btn icon small aria-label="Remove input" @click="removeInput(row)">
                  <v-icon small>$trash-2</v-icon>
                </v-btn>
              </div>
              <v-btn small text color="primary" class="px-1" @click="addInput">
                <v-icon left small>$plus</v-icon>
                Add input
              </v-btn>
            </div>
          </template>
        </v-card>

        <!-- 3b. LINKS ON WHATSAPP -->
        <v-card outlined rounded="lg" class="pa-4 mb-4">
          <v-switch
            v-model="form.sendLinksOn"
            inset
            dense
            hide-details
            color="primary"
            class="mt-0"
            label="Send links on WhatsApp during calls"
          />
          <div class="text-caption grey--text mt-1">
            When a caller needs one of your pages, the AI sends it to them on WhatsApp instead of reading it out.
            Only pages in
            <router-link to="/dashboard/bot-profile?tab=facts">Bot Profile → Business facts</router-link>
            can be sent: your links, your website and each location's map link.
          </div>
          <v-row v-if="form.sendLinksOn" dense class="mt-3">
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="form.sendLinks.template"
                label="WhatsApp template name"
                outlined
                dense
                hint="An approved template with one variable: the link"
                persistent-hint
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="form.sendLinks.language"
                label="Template language"
                outlined
                dense
                hint="Language code of the approved template, e.g. en"
                persistent-hint
              />
            </v-col>
          </v-row>
        </v-card>

        <!-- 4. HOW IT SOUNDS (also used by test links) -->
        <v-card outlined rounded="lg" class="pa-4 mb-4">
          <div class="text-subtitle-1 font-weight-bold mb-3">How it sounds</div>
          <v-row dense>
            <v-col cols="12" sm="6">
              <v-select
                v-model="form.language"
                :items="choices.languages"
                item-text="label"
                item-value="value"
                label="Language"
                outlined
                dense
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-select
                v-model="form.voice"
                :items="voiceItems"
                item-text="text"
                item-value="value"
                label="Voice"
                outlined
                dense
                :no-data-text="'No voices are set up yet'"
                hint="Kannada, Telugu and Bengali are spoken in a matching Sarvam voice."
                persistent-hint
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-select
                v-model="form.preset"
                :items="choices.presets"
                item-text="label"
                item-value="value"
                label="Speaking style"
                outlined
                dense
              />
            </v-col>
          </v-row>

          <v-switch
            v-model="form.ambienceOn"
            inset
            dense
            hide-details
            color="primary"
            class="mt-0"
            label="Play a background sound under the AI's voice"
          />
          <div v-if="form.ambienceOn" class="mt-3">
            <v-row dense align="center">
              <v-col cols="12" sm="6">
                <v-select
                  v-model="form.ambience.sound"
                  :items="choices.sounds"
                  item-text="label"
                  item-value="value"
                  label="Sound"
                  outlined
                  dense
                  hide-details
                />
              </v-col>
              <v-col cols="12" sm="6">
                <div class="text-caption grey--text text--darken-1">
                  Volume: {{ volumeLabel }}
                </div>
                <v-slider
                  v-model="form.ambience.volume"
                  :min="0.3"
                  :max="3"
                  :step="0.1"
                  hide-details
                  class="mt-0"
                />
              </v-col>
            </v-row>
          </div>
        </v-card>

        <!-- 5. RECORDING -->
        <v-card outlined rounded="lg" class="pa-4 mb-4">
          <v-switch
            v-model="form.record"
            inset
            dense
            hide-details
            color="primary"
            class="mt-0"
            label="Store calls in the Inbox"
          />
          <div class="text-caption grey--text mt-1">
            Each call shows up in the Inbox with what was said and a short summary.
          </div>

          <v-switch
            v-model="form.callerSpeaksFirst"
            inset
            dense
            hide-details
            color="primary"
            class="mt-4"
            label="Caller speaks first"
          />
          <div class="text-caption grey--text mt-1">
            <template v-if="form.callerSpeaksFirst">
              The bot stays silent until the caller speaks. If they say hello, it greets them; if they ask a
              question, it answers straight away. If nobody speaks for 5 seconds, it greets them anyway.
            </template>
            <template v-else>
              The bot greets first with "Thank you for calling &lt;your company&gt;. How may I help you?"
            </template>
          </div>
        </v-card>

        <v-alert v-if="saveError" type="error" text dense rounded="lg" class="mb-3">{{ saveError }}</v-alert>

        <div v-if="canEdit" class="d-flex align-center">
          <v-btn
            type="submit"
            color="primary"
            depressed
            class="font-weight-bold"
            :loading="saving"
            :disabled="formDisabled || !dirty"
          >
            Save
          </v-btn>
          <v-btn v-if="dirty && !saving" text class="ml-2" @click="reset">Discard changes</v-btn>
          <span class="text-caption grey--text ml-3">Changes apply from the next call, test links included.</span>
        </div>
      </v-form>
    </template>
  </div>
</template>

<script>
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import TestLinks from "@/components/phoneLine/TestLinks.vue";
import { apiError, can, loadMyPermissions } from "@/utils/knowledge";
import { getVoiceLine, updateVoiceLine } from "@/utils/voiceLine";
import { isRequest, listActions } from "@/utils/actions";
import { newRow, pairsToRows } from "@/utils/integrationApi";

const DEFAULT_HOURS = { from: "09:00", to: "18:00" };
const TEMPLATE_NAME = /^[a-z0-9_]+$/;

// Fixed callback inputs: rows -> { name: value }; rows without a value are skipped
function inputsFromRows(rows) {
  const out = {};
  for (const r of rows || []) {
    const k = String(r.name || "").trim();
    const v = String(r.value || "").trim();
    if (k && v) out[k] = v;
  }
  return out;
}

// A reason a person can read, or "" when the form can be sent
function formError(form) {
  if (form.sendLinksOn && !TEMPLATE_NAME.test(form.sendLinks.template.trim()))
    return "Links on WhatsApp: the template name must be lowercase letters, numbers and underscores.";
  if (form.callbackOn) {
    if (!form.callback.action) return "Call back: choose the request action that raises it.";
    if (!TEMPLATE_NAME.test(form.callback.template.trim()))
      return "Call back: the template name must be lowercase letters, numbers and underscores.";
    const names = (form.callback.inputs || [])
      .filter((r) => String(r.value || "").trim())
      .map((r) => String(r.name || "").trim());
    if (names.some((n) => !n)) return "Call back: every fixed input needs a name.";
    const dup = names.find((n, i) => names.indexOf(n) !== i);
    if (dup) return `Call back: "${dup}" is listed more than once.`;
  }
  return "";
}

// Editable copy of the server state; the switches stand in for the nulls.
function toForm(line) {
  const defaultPreset = (line.choices?.presets || []).find((p) => p.default)?.value;
  return {
    mode: line.mode,
    hours: { ...(line.hours || DEFAULT_HOURS) },
    alwaysHandOff: !line.agentHours,
    agentHours: { ...(line.agentHours || DEFAULT_HOURS) },
    language: line.language,
    voice: line.voice,
    preset: line.preset || defaultPreset,
    ambienceOn: !!line.ambience,
    ambience: {
      sound: line.ambience?.sound || line.choices?.sounds?.[0]?.value || null,
      volume: line.ambience?.volume ?? 1,
    },
    record: !!line.record,
    callerSpeaksFirst: !!line.callerSpeaksFirst,
    sendLinksOn: !!line.sendLinks,
    sendLinks: {
      template: line.sendLinks?.template || "call_requested_link",
      language: line.sendLinks?.language || "en",
    },
    callbackOn: !!line.callback,
    callback: {
      action: line.callback?.action || null,
      inputs: line.callback ? pairsToRows(line.callback.inputs) : [newRow({ name: "type", value: "" })],
      template: line.callback?.template || "call_callback",
      language: line.callback?.language || "en",
    },
  };
}

function toBody(form) {
  return {
    mode: form.mode,
    // Hours are only required for a schedule; keep them untouched otherwise
    ...(form.mode === "schedule" ? { hours: { ...form.hours } } : {}),
    agentHours: form.alwaysHandOff ? null : { ...form.agentHours },
    language: form.language,
    voice: form.voice,
    preset: form.preset,
    ambience: form.ambienceOn
      ? { sound: form.ambience.sound, volume: Math.round(form.ambience.volume * 10) / 10 }
      : null,
    record: form.record,
    callerSpeaksFirst: form.callerSpeaksFirst,
    sendLinks: form.sendLinksOn
      ? { template: form.sendLinks.template.trim(), language: form.sendLinks.language.trim() || "en" }
      : null,
    // Kept while "always hand off" is on: the server only uses it outside agentHours
    callback: form.callbackOn
      ? {
          action: form.callback.action,
          inputs: inputsFromRows(form.callback.inputs),
          template: form.callback.template.trim(),
          language: form.callback.language.trim() || "en",
        }
      : null,
  };
}

export default {
  name: "PhoneLine",

  components: { ThingsToKnow, TestLinks },

  data: () => ({
    line: null,
    form: null,
    saved: "",
    perms: [],
    loading: true,
    loadError: "",
    saving: false,
    saveError: "",
    actions: [],
    actionsLoading: false,
    actionsError: "",
  }),

  computed: {
    canEdit() {
      return can(this.perms, "settings:manage");
    },
    hasLine() {
      return (this.line?.numbers || []).length > 0;
    },
    formDisabled() {
      // Not tied to a number any more: test links use these settings too
      return !this.canEdit || this.saving;
    },
    choices() {
      return {
        modes: [],
        languages: [],
        presets: [],
        voices: [],
        sounds: [],
        ...(this.line?.choices || {}),
      };
    },
    voiceItems() {
      return this.choices.voices.map((v) => ({
        value: v.value,
        text:
          (v.gender ? `${v.label} · ${v.gender}` : v.label) +
          (v.default ? " (default)" : ""),
      }));
    },
    volumeLabel() {
      const v = this.form.ambience.volume;
      if (v < 0.8) return "quieter";
      if (v <= 1.2) return "normal";
      return "louder";
    },
    status() {
      const line = this.line;
      if (line.answeringNow)
        return { icon: "$phone-call", color: "success", text: "The AI is answering calls now" };
      if (line.notAnsweringBecause === "outside_hours")
        return { icon: "$clock", color: "grey", text: "Outside the AI's hours: calls go to your team" };
      return { icon: "$phone", color: "grey", text: "Off: calls go to your team" };
    },
    // Request actions for the call back, plus the saved one if it's gone
    actionItems() {
      const items = this.actions.map((a) => ({ value: a.key, text: a.name ? `${a.name} (${a.key})` : a.key }));
      const saved = this.form?.callback.action;
      if (saved && !items.some((i) => i.value === saved)) items.push({ value: saved, text: `${saved} (not found)` });
      return items;
    },
    chosenAction() {
      return this.actions.find((a) => a.key === this.form?.callback.action) || null;
    },
    inputNames() {
      return (this.chosenAction?.inputs || []).map((i) => i.name).filter(Boolean);
    },
    dirty() {
      return !!this.form && JSON.stringify(toBody(this.form)) !== this.saved;
    },
  },

  async created() {
    this.perms = await loadMyPermissions().catch(() => []);
    this.loadActions();
    try {
      this.render(await getVoiceLine());
    } catch (err) {
      this.loadError = apiError(err, "Couldn't load your phone line settings.");
    } finally {
      this.loading = false;
    }
  },

  methods: {
    render(line) {
      this.line = line;
      this.form = toForm(line);
      this.saved = JSON.stringify(toBody(this.form));
    },

    async loadActions() {
      this.actionsLoading = true;
      try {
        this.actions = (await listActions()).filter(isRequest);
      } catch (err) {
        this.actionsError = apiError(err, "Couldn't load your actions.");
      } finally {
        this.actionsLoading = false;
      }
    },

    // An input's fixed choices, when the action lists them
    inputChoices(name) {
      const input = (this.chosenAction?.inputs || []).find((i) => i.name === name);
      return input?.enum || [];
    },

    addInput() {
      this.form.callback.inputs.push(newRow({ name: "", value: "" }));
    },

    removeInput(row) {
      this.form.callback.inputs = this.form.callback.inputs.filter((r) => r !== row);
    },

    reset() {
      this.render(this.line);
      this.saveError = "";
    },

    async save() {
      if (this.formDisabled || !this.dirty) return;
      this.saveError = formError(this.form);
      if (this.saveError) return;
      this.saving = true;
      try {
        this.render(await updateVoiceLine(toBody(this.form)));
        this.$toast.success("Phone line settings saved");
      } catch (err) {
        this.saveError = apiError(err, "Couldn't save your phone line settings.");
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>

<style scoped>
.time-field {
  max-width: 160px;
}
</style>
