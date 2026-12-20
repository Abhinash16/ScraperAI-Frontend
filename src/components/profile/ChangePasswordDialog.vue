<template>
  <v-dialog :value="value" max-width="440" @input="close">
    <v-card rounded="lg">
      <div class="d-flex align-center pa-5">
        <v-avatar size="44" tile color="primary lighten-5" class="rounded-lg mr-4 flex-shrink-0">
          <v-icon size="22" color="primary">$key-round</v-icon>
        </v-avatar>
        <div class="flex-grow-1">
          <div class="text-h6 font-weight-bold grey--text text--darken-4">
            {{ hasPassword ? "Change password" : "Set a password" }}
          </div>
          <div class="text-caption grey--text text--darken-1">
            One password for every company you're on.
          </div>
        </div>
      </div>
      <v-divider />

      <v-card-text class="pa-5">
        <v-form ref="form" @submit.prevent="save">
          <v-text-field
            v-if="hasPassword"
            v-model="current"
            label="Current password"
            :type="show ? 'text' : 'password'"
            autocomplete="current-password"
            outlined
            dense
            :error-messages="errors.current"
            @input="errors.current = ''"
          />
          <v-text-field
            v-model="next"
            label="New password"
            :type="show ? 'text' : 'password'"
            autocomplete="new-password"
            outlined
            dense
            hint="At least 8 characters"
            persistent-hint
            :append-icon="show ? '$eye-off' : '$eye'"
            :error-messages="errors.next"
            @input="errors.next = ''"
            @click:append="show = !show"
          />
          <div v-if="hasPassword" class="text-caption mt-3">
            Forgot it?
            <router-link :to="{ path: '/forgot-password', query: email ? { email } : {} }">
              Get a reset link by email
            </router-link>
          </div>
          <v-alert v-if="errors.general" type="error" text dense rounded="lg" class="text-body-2 mt-4 mb-0">
            {{ errors.general }}
          </v-alert>
        </v-form>
      </v-card-text>

      <v-divider />
      <v-card-actions class="px-5 py-3">
        <v-spacer />
        <v-btn text :disabled="saving" @click="close">Cancel</v-btn>
        <v-btn color="primary" depressed :loading="saving" :disabled="!canSave" @click="save">
          {{ hasPassword ? "Change password" : "Set password" }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import apiClient from "@/service/axios";

// Your own password: the one login you use for every company. Google-only
// people (no password yet) set one without a current password.
export default {
  name: "ChangePasswordDialog",

  props: {
    value: Boolean,
    hasPassword: { type: Boolean, default: true },
    email: { type: String, default: "" },
  },

  data: () => ({
    current: "",
    next: "",
    show: false,
    saving: false,
    errors: { current: "", next: "", general: "" },
  }),

  computed: {
    canSave() {
      return this.next.length >= 8 && (!this.hasPassword || !!this.current);
    },
  },

  watch: {
    value(open) {
      if (!open) return;
      this.current = "";
      this.next = "";
      this.show = false;
      this.errors = { current: "", next: "", general: "" };
    },
  },

  methods: {
    close() {
      if (!this.saving) this.$emit("input", false);
    },

    async save() {
      if (!this.canSave || this.saving) return;
      this.saving = true;
      this.errors = { current: "", next: "", general: "" };
      try {
        await apiClient.post("/clients/me/password", {
          ...(this.hasPassword ? { currentPassword: this.current } : {}),
          newPassword: this.next,
        });
        this.$emit("saved");
        this.$emit("input", false);
      } catch (err) {
        const status = err?.response?.status;
        const message = err?.response?.data?.message || "Couldn't save the password";
        if (status === 400 && /current/i.test(message)) this.errors.current = message;
        else if (status === 400) this.errors.next = message;
        else this.errors.general = message;
      } finally {
        this.saving = false;
      }
    },
  },
};
</script>
