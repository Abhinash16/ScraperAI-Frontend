<template>
  <div class="login">
    <!-- Sky: soft blue cloud field over a faint grid -->
    <div class="login__sky" aria-hidden="true">
      <span class="cloud cloud--1" />
      <span class="cloud cloud--2" />
      <span class="cloud cloud--3" />
      <span class="grid" />
    </div>

    <!-- Top bar -->
    <header class="login__bar">
      <router-link to="/" class="login__brand" aria-label="scraperAI home">
        <AppLogo variant="wordmark" size="26" />
      </router-link>
      <router-link to="/signup" class="ghost">Create account</router-link>
    </header>

    <!-- Hero -->
    <main class="login__main">
      <p class="announce">
        <v-icon size="14" class="announce__spark">$sparkles</v-icon>
        AI support for WhatsApp and your website, answering from your own knowledge
      </p>
      <h1 class="headline">Welcome back</h1>
      <p class="lede">Sign in to manage your chatbot.</p>

      <!-- Glass card -->
      <div class="glass">
        <div v-if="snackbar && snackbarColor === 'error'" class="error-box" role="alert">
          <v-icon size="16" class="error-box__icon">$circle-alert</v-icon>
          <span>{{ snackbarText }}</span>
        </div>

        <template v-if="googleReady">
          <div class="google-wrap" :class="{ 'google-wrap--busy': googleLoading }">
            <div ref="googleButton" class="google-btn" />
            <v-progress-circular
              v-if="googleLoading"
              indeterminate
              size="18"
              width="2"
              class="google-wrap__spinner"
            />
          </div>
          <div class="or-divider" role="separator"><span>or</span></div>
        </template>

        <v-form ref="form" v-model="valid" lazy-validation @submit.prevent="submit">
          <label class="field-label" for="login-email">Email</label>
          <v-text-field
            id="login-email"
            v-model="email"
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

          <label class="field-label" for="login-password">Password</label>
          <v-text-field
            id="login-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="Your password"
            outlined
            class="field"
            :append-icon="showPassword ? '$eye-off' : '$eye'"
            :rules="[(v) => !!v || 'Enter your password']"
            @click:append="showPassword = !showPassword"
          />

          <button type="submit" class="send" :disabled="loading">
            <v-progress-circular v-if="loading" indeterminate size="18" width="2" />
            <template v-else>
              Sign in
              <v-icon size="16">$arrow-right</v-icon>
            </template>
          </button>
        </v-form>
      </div>

      <!-- Glass pill under the card -->
      <div class="pills">
        <router-link to="/signup" class="glass-pill">
          <v-icon size="16">$user-plus</v-icon>
          New to scraperAI? Create an account
        </router-link>
      </div>
    </main>

    <footer class="login__foot">© {{ year }} scraperAI</footer>

    <v-snackbar
      :value="snackbar && snackbarColor === 'success'"
      color="success"
      timeout="3000"
      top
      right
      @input="snackbar = $event"
    >
      {{ snackbarText }}
    </v-snackbar>
  </div>
</template>

<script>
import "@fontsource/montserrat/400.css";
import "@fontsource-variable/dm-sans";
import AppLogo from "@/components/AppLogo.vue";
import apiClient, { setAuthToken } from "@/service/axios";

const GOOGLE_CLIENT_ID = process.env.VUE_APP_GOOGLE_CLIENT_ID || "";
const GSI_SRC = "https://accounts.google.com/gsi/client";

// Loads Google Identity Services once per page; later calls reuse it.
let gsiPromise = null;
function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gsiPromise = null;
        script.remove();
        reject(new Error("Google sign-in could not be loaded"));
      };
      document.head.appendChild(script);
    });
  }
  return gsiPromise;
}

export default {

  components: { AppLogo },
  data() {
    return {
      valid: false,
      email: "",
      password: "",
      showPassword: false,
      loading: false,
      googleReady: false,
      googleLoading: false,

      snackbar: false,
      snackbarText: "",
      snackbarColor: "success",
    };
  },

  computed: {
    year() {
      return new Date().getFullYear();
    },
  },

  mounted() {
    this.setUpGoogle();
  },

  methods: {
    // Shows the Google button only when a client ID is set and Google's
    // script loads; otherwise the page is just the email/password form.
    async setUpGoogle() {
      if (!GOOGLE_CLIENT_ID) return;
      try {
        await loadGoogleIdentity();
      } catch (e) {
        return;
      }
      if (this._isDestroyed) return;

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: ({ credential }) => this.signInWithGoogle(credential),
      });
      this.googleReady = true;
      await this.$nextTick();
      if (!this.$refs.googleButton) return;
      window.google.accounts.id.renderButton(this.$refs.googleButton, {
        theme: "outline",
        size: "large",
        text: "signin_with",
        width: 320,
      });
    },

    async submit() {
      if (!this.$refs.form.validate()) return;

      this.loading = true;
      try {
        const response = await apiClient.post("/clients/login", {
          email: this.email,
          password: this.password,
        });
        this.finishLogin(response.data.token);
      } catch (error) {
        this.showError(
          error.response?.data?.message ||
            "Invalid credentials. Please try again."
        );
      } finally {
        this.loading = false;
      }
    },

    // The credential goes to the backend as is; the page never reads it.
    async signInWithGoogle(credential) {
      if (!credential || this.googleLoading || this.loading) return;

      this.googleLoading = true;
      this.snackbar = false;
      try {
        const response = await apiClient.post("/clients/login/google", {
          credential,
        });
        this.finishLogin(response.data.token);
      } catch (error) {
        this.showError(
          error.response?.data?.message ||
            "Could not sign in with Google. Please try again."
        );
      } finally {
        this.googleLoading = false;
      }
    },

    // Same storage for both ways of signing in.
    finishLogin(token) {
      setAuthToken(token);
      localStorage.setItem("user-token", token);

      this.snackbarText = "Login successfully!";
      this.snackbarColor = "success";
      this.snackbar = true;

      // Small delay for better UX
      setTimeout(() => {
        this.$router.push("/dashboard");
      }, 700);
    },

    showError(message) {
      this.snackbarText = message;
      this.snackbarColor = "error";
      this.snackbar = true;
    },
  },
};
</script>

<style scoped src="./auth.css"></style>
