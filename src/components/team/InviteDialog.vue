<template>
  <v-dialog :value="value" max-width="520" scrollable @input="close">
    <v-card rounded="lg">
      <div class="d-flex align-center pa-5">
        <v-avatar size="44" tile color="primary lighten-5" class="rounded-lg mr-4 flex-shrink-0">
          <v-icon size="22" color="primary">{{ sent ? "$send" : "$mail" }}</v-icon>
        </v-avatar>
        <div class="flex-grow-1 overflow-hidden">
          <div class="text-h6 font-weight-bold grey--text text--darken-4">
            {{ sent ? sentTitle : "Invite someone" }}
          </div>
          <div class="text-caption grey--text text--darken-1">
            {{ sent ? sent.invite.email : "They'll get an email with a link that works for 7 days." }}
          </div>
        </div>
        <v-btn icon aria-label="Close" :disabled="saving" @click="close"><v-icon>$x</v-icon></v-btn>
      </div>
      <v-divider />

      <!-- After sending: the link, to copy and send yourself if needed -->
      <v-card-text v-if="sent" class="pa-5">
        <v-alert
          v-if="!sent.emailSent"
          type="warning"
          text
          dense
          rounded="lg"
          class="text-body-2"
        >
          The email wasn't sent<template v-if="sent.invite.emailError">: {{ sent.invite.emailError }}</template>.
          Copy the link below and send it to them yourself.
        </v-alert>
        <p v-else class="text-body-2 grey--text text--darken-2">
          The link works once, for 7 days. You can also copy it and send it yourself.
        </p>
        <div class="d-flex align-center">
          <v-text-field
            :value="sent.link"
            label="Invite link"
            outlined
            dense
            readonly
            hide-details
            class="mr-2"
            @focus="$event.target.select()"
          />
          <v-btn outlined color="primary" @click="copyLink">
            <v-icon left size="14">{{ copied ? "$check" : "$copy" }}</v-icon>
            {{ copied ? "Copied" : "Copy link" }}
          </v-btn>
        </div>
      </v-card-text>

      <v-card-text v-else class="pa-5">
        <v-form ref="form" @submit.prevent="send">
          <v-text-field
            v-model.trim="form.email"
            label="Email"
            type="email"
            outlined
            dense
            autocomplete="off"
            autofocus
            :error-messages="errors.email"
            @input="errors.email = ''"
          />
          <v-text-field
            v-model.trim="form.name"
            label="Name (optional)"
            outlined
            dense
            autocomplete="off"
          />
          <v-select
            v-model="form.roleId"
            :items="roleItems"
            label="Role"
            outlined
            dense
            :hint="roleItems.some((r) => r.disabled) ? 'You can only give roles with permissions you have.' : ''"
            persistent-hint
          />
          <v-alert v-if="errors.general" type="error" text dense rounded="lg" class="text-body-2 mt-4 mb-0">
            {{ errors.general }}
          </v-alert>
        </v-form>
      </v-card-text>

      <v-divider />
      <v-card-actions class="px-5 py-3">
        <v-spacer />
        <template v-if="sent">
          <v-btn color="primary" depressed @click="close">Done</v-btn>
        </template>
        <template v-else>
          <v-btn text :disabled="saving" @click="close">Cancel</v-btn>
          <v-btn color="primary" depressed :loading="saving" :disabled="!canSend" @click="send">
            <v-icon left size="14">$send</v-icon>
            Send invite
          </v-btn>
        </template>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import apiClient from "@/service/axios";
import { apiError, withinLevel } from "@/utils/team";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Invite by email. Opened with `result` (from "Send again"), it shows the
// new link straight away.
export default {
  name: "InviteDialog",

  props: {
    value: Boolean,
    roles: { type: Array, default: () => [] },
    myPermissions: { type: Array, default: () => [] },
    // { data: invite, emailSent, link } to show instead of the form
    result: { type: Object, default: null },
  },

  data: () => ({
    form: { email: "", name: "", roleId: null },
    errors: { email: "", general: "" },
    saving: false,
    sent: null,
    copied: false,
  }),

  computed: {
    roleItems() {
      return this.roles
        .filter((r) => r.name !== "system")
        .map((r) => ({
          text: r.name,
          value: r._id,
          disabled: r.assignable === false || !withinLevel(r.permissions, this.myPermissions),
        }));
    },

    canSend() {
      return EMAIL.test(this.form.email) && !!this.form.roleId;
    },

    sentTitle() {
      return this.sent?.emailSent ? `Invite sent to ${this.sent.invite.email}` : "Invite created";
    },
  },

  watch: {
    value(open) {
      if (!open) return;
      this.form = { email: "", name: "", roleId: null };
      this.errors = { email: "", general: "" };
      this.copied = false;
      this.sent = this.result ? this.toSent(this.result) : null;
    },
  },

  methods: {
    toSent(body) {
      return { invite: body.data || {}, emailSent: !!body.emailSent, link: body.link || "" };
    },

    close() {
      if (this.saving) return;
      this.$emit("input", false);
    },

    async send() {
      if (!this.canSend || this.saving) return;
      this.saving = true;
      this.errors = { email: "", general: "" };
      try {
        const { data } = await apiClient.post("/users/invites", {
          email: this.form.email,
          roleId: this.form.roleId,
          ...(this.form.name ? { name: this.form.name } : {}),
        });
        this.sent = this.toSent(data);
        this.$emit("sent", data.data);
      } catch (err) {
        const status = err?.response?.status;
        const message = apiError(err, "Could not send the invite");
        if (status === 409) this.errors.email = message || "Already on your team";
        else this.errors.general = message;
      } finally {
        this.saving = false;
      }
    },

    async copyLink() {
      try {
        await navigator.clipboard.writeText(this.sent.link);
        this.copied = true;
        setTimeout(() => (this.copied = false), 2000);
      } catch {
        this.$toast.error("Couldn't copy. Select the link and copy it.");
      }
    },
  },
};
</script>
