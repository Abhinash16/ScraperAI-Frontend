<template>
  <div class="login">
    <div class="login__sky" aria-hidden="true">
      <span class="cloud cloud--1" />
      <span class="cloud cloud--2" />
      <span class="cloud cloud--3" />
      <span class="grid" />
    </div>

    <header class="login__bar">
      <router-link to="/" class="login__brand" aria-label="Home">
        <AppLogo variant="wordmark" size="26" />
      </router-link>
      <router-link to="/login" class="ghost">Sign in</router-link>
    </header>

    <main class="login__main">
      <h1 class="headline">{{ sent ? "Check your email" : "Forgot your password?" }}</h1>
      <p class="lede">
        {{
          sent
            ? message
            : "Enter your email and we'll send you a link to set a new password."
        }}
      </p>

      <div v-if="!sent" class="glass">
        <div v-if="error" class="error-box" role="alert">
          <v-icon size="16" class="error-box__icon">$circle-alert</v-icon>
          <span>{{ error }}</span>
        </div>

        <v-form ref="form" @submit.prevent="submit">
          <label class="field-label" for="forgot-email">Email</label>
          <v-text-field
            id="forgot-email"
            v-model.trim="email"
            type="email"
            autocomplete="email"
            autofocus
            placeholder="you@company.com"
            outlined
            class="field"
            :rules="[
              (v) => !!v || 'Enter your email',
              (v) => /.+@.+\..+/.test(v) || 'Enter a valid email',
            ]"
          />
          <button type="submit" class="send" :disabled="loading">
            <v-progress-circular v-if="loading" indeterminate size="18" width="2" />
            <template v-else>
              Send reset link
              <v-icon size="16">$send</v-icon>
            </template>
          </button>
        </v-form>
      </div>

      <div class="pills">
        <router-link to="/login" class="glass-pill">
          <v-icon size="16">$arrow-left</v-icon>
          Back to sign in
        </router-link>
      </div>
    </main>

    <footer class="login__foot">© {{ year }} scraperAI</footer>
  </div>
</template>

<script>
import "@fontsource/montserrat/400.css";
import "@fontsource-variable/dm-sans";
import AppLogo from "@/components/AppLogo.vue";
import { loadLoginBrand } from "@/utils/branding";
import apiClient from "@/service/axios";

// Asks for a reset link. The answer is the same whether or not the email has
// a login, so the page never says which emails exist.
export default {
  name: "ForgotPasswordPage",

  components: { AppLogo },

  data: () => ({
    email: "",
    loading: false,
    sent: false,
    message: "",
    error: "",
  }),

  computed: {
    year() {
      return new Date().getFullYear();
    },
  },

  created() {
    loadLoginBrand(this.$route.query.org);
    if (this.$route.query.email) this.email = String(this.$route.query.email);
  },

  methods: {
    async submit() {
      if (!this.$refs.form.validate() || this.loading) return;
      this.loading = true;
      this.error = "";
      try {
        const { data } = await apiClient.post("/auth/forgot-password", { email: this.email });
        this.message =
          data?.message ||
          `If ${this.email} has a scraperAI login, a link to set a new password is on its way. It works for 1 hour.`;
        this.sent = true;
      } catch (err) {
        this.error = err?.response?.data?.message || "Couldn't send the link. Please try again.";
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped src="./auth.css"></style>
