<template>
  <div>
    <ThingsToKnow feature="phone-line" />

    <!-- HEADER -->
    <div class="d-flex flex-wrap align-center mb-4">
      <div class="mr-4 mb-2">
        <h1 class="text-h6 font-weight-bold grey--text text--darken-4">
          Phone line
        </h1>
        <div class="text-body-2 grey--text text--darken-1">
          Choose how the AI sounds on calls, and try it from any phone with a test link.
        </div>
      </div>
    </div>

    <div v-if="loading" class="text-center py-12">
      <v-progress-circular indeterminate color="primary" />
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
              Outside these hours, a caller who asks for a person hears your team's hours and stays with the AI.
            </div>
          </template>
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

const DEFAULT_HOURS = { from: "09:00", to: "18:00" };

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
    dirty() {
      return !!this.form && JSON.stringify(toBody(this.form)) !== this.saved;
    },
  },

  async created() {
    this.perms = await loadMyPermissions().catch(() => []);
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

    reset() {
      this.render(this.line);
      this.saveError = "";
    },

    async save() {
      if (this.formDisabled || !this.dirty) return;
      this.saving = true;
      this.saveError = "";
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
