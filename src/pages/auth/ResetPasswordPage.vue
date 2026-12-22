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
      <template v-if="state === 'loading'">
        <h1 class="headline">Set a new password</h1>
        <div class="glass glass--center">
          <v-progress-circular indeterminate size="28" width="3" color="primary" />
        </div>
      </template>

      <template v-else-if="state === 'closed'">
        <h1 class="headline">This link can't be used</h1>
        <p class="lede">{{ closedMessage }}</p>
        <div class="pills">
          <router-link to="/forgot-password" class="glass-pill">
            <v-icon size="16">$send</v-icon>
            Send a new link
          </router-link>
        </div>
      </template>

      <template v-else>
        <h1 class="headline">Set a new password</h1>
        <p class="lede">
          For {{ email }}. It's the one password for every company you're on.
        </p>

        <div class="glass">
          <div v-if="error" class="error-box" role="alert">
            <v-icon size="16" class="error-box__icon">$circle-alert</v-icon>
            <span>{{ error }}</span>
          </div>

          <v-form ref="form" @submit.prevent="submit">
            <label class="field-label" for="reset-password">New password</label>
            <v-text-field
              id="reset-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="At least 8 characters"
              autofocus
              outlined
              class="field"
              :append-icon="showPassword ? '$eye-off' : '$eye'"
              :rules="[(v) => (v || '').length >= 8 || 'Use at least 8 characters']"
              @click:append="showPassword = !showPassword"
            />
            <button type="submit" class="send" :disabled="saving">
              <v-progress-circular v-if="saving" indeterminate size="18" width="2" />
              <template v-else>
                Save and sign in
                <v-icon size="16">$arrow-right</v-icon>
              </template>
            </button>
          </v-form>
        </div>
      </template>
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
import { LOGIN_CHOICE_KEY, isChooseResponse, storeLogin } from "@/utils/accounts";

// /reset-password?token=…: the link from the "Forgot password" email.
// Saving signs the person in; with several companies it goes on to
// "Choose an account" on the login page.
export default {
  name: "ResetPasswordPage",

  components: { AppLogo },

  created() {
    loadLoginBrand(this.$route.query.org);
  },

  data: () => ({
    state: "loading", // loading | open | closed
    email: "",
    closedMessage: "",
    password: "",
    showPassword: false,
    saving: false,
    error: "",
  }),

  computed: {
    token() {
      return String(this.$route.query.token || "");
    },

    year() {
      return new Date().getFullYear();
    },
  },

  mounted() {
    this.load();
  },

  methods: {
    close(message) {
      this.state = "closed";
      this.closedMessage = message;
    },

    async load() {
      if (!this.token) return this.close("This link isn't complete. Open the link from the email again.");
      try {
        const { data } = await apiClient.get(`/auth/reset-password/${encodeURIComponent(this.token)}`);
        const info = data.data || {};
        if (info.status && info.status !== "pending") {
          return this.close(info.message || "This link has already been used or has expired.");
        }
        this.email = info.email || "";
        this.state = "open";
      } catch (err) {
        this.close(err?.response?.data?.message || "This link isn't valid. Ask for a new one.");
      }
    },

    async submit() {
      if (!this.$refs.form.validate() || this.saving) return;
      this.saving = true;
      this.error = "";
      try {
        const { data } = await apiClient.post(`/auth/reset-password/${encodeURIComponent(this.token)}`, {
          password: this.password,
        });
        if (isChooseResponse(data)) {
          // Several companies: pick one on the login page
          sessionStorage.setItem(LOGIN_CHOICE_KEY, JSON.stringify(data));
          this.$router.replace("/login");
          return;
        }
        storeLogin(data.token);
        window.location.assign("/dashboard");
      } catch (err) {
        const status = err?.response?.status;
        const message = err?.response?.data?.message || "Couldn't save the password. Please try again.";
        if (status === 410 || status === 404) this.close(message);
        else this.error = message;
        this.saving = false;
      }
    },
  },
};
</script>

<style scoped src="./auth.css"></style>
<style scoped>
.glass--center {
  display: flex;
  justify-content: center;
  padding: 40px;
}
</style>
