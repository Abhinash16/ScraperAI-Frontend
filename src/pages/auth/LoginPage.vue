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

export default {

  components: { AppLogo },
  data() {
    return {
      valid: false,
      email: "",
      password: "",
      showPassword: false,
      loading: false,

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

  methods: {
    async submit() {
      if (!this.$refs.form.validate()) return;

      this.loading = true;

      try {
        const response = await apiClient.post("/clients/login", {
          email: this.email,
          password: this.password,
        });

        const token = response.data.token;

        setAuthToken(token);
        localStorage.setItem("user-token", token);

        this.snackbarText = "Login successfully!";
        this.snackbarColor = "success";
        this.snackbar = true;

        // Small delay for better UX
        setTimeout(() => {
          this.$router.push("/dashboard");
        }, 700);
      } catch (error) {
        this.snackbarText =
          error.response?.data?.message ||
          "Invalid credentials. Please try again.";
        this.snackbarColor = "error";
        this.snackbar = true;
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped>
/* Login page styled after DESIGN.md: pale blue sky, one frosted glass card,
   Montserrat headline over DM Sans, cobalt only on the sign-in action. */
.login {
  --primary: #4176e6;
  --primary-hover: #3566cf;
  --primary-ring: rgba(65, 118, 230, 0.2);
  --navy: #152443;
  --sky: #becfea;
  --canvas: #f9f8f8;
  --glass: rgba(235, 242, 249, 0.72);
  --pill-fill: rgba(233, 238, 247, 0.72);
  --ink: #1e232c;
  --ink-strong: #121c31;
  --ink-muted: #575757;
  --ink-soft: #81858c;
  --pill-border: #c3ccd9;

  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow: hidden;
  background-color: var(--canvas);
  color: var(--ink);
  font-family: "DM Sans Variable", "DM Sans", ui-sans-serif, system-ui, sans-serif;
  font-size: 16px;
  line-height: 1.6;
}

/* Sky */
.login__sky {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: linear-gradient(180deg, #dfe8f6 0%, #eef3fa 45%, var(--canvas) 85%);
}

.cloud {
  position: absolute;
  border-radius: 50%;
  background: var(--sky);
  filter: blur(80px);
  opacity: 0.9;
}

.cloud--1 {
  top: -12%;
  left: -8%;
  width: 52vw;
  height: 46vh;
}

.cloud--2 {
  top: 4%;
  right: -12%;
  width: 46vw;
  height: 52vh;
  opacity: 0.75;
}

.cloud--3 {
  top: 34%;
  left: 28%;
  width: 40vw;
  height: 30vh;
  background: #d3def1;
  opacity: 0.8;
}

.grid {
  position: absolute;
  inset: 0;
  background-image: linear-gradient(rgba(21, 36, 67, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(21, 36, 67, 0.045) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: linear-gradient(180deg, #000 0%, rgba(0, 0, 0, 0.6) 55%, transparent 90%);
  -webkit-mask-image: linear-gradient(180deg, #000 0%, rgba(0, 0, 0, 0.6) 55%, transparent 90%);
}

/* Top bar */
.login__bar {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 1136px;
  margin: 0 auto;
  padding: 20px 24px;
}

.login__brand {
  display: inline-flex;
  text-decoration: none;
}

.ghost {
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 100px;
  color: var(--ink-strong) !important;
  font-size: 15px;
  text-decoration: none;
  transition: background-color 160ms ease, border-color 160ms ease;
}

.ghost:hover {
  border-color: var(--pill-border);
  background-color: rgba(255, 255, 255, 0.5);
}

/* Hero */
.login__main {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px 48px;
  text-align: center;
}

.announce {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 620px;
  margin: 0 0 16px;
  color: var(--ink-soft);
  font-size: 15px;
  line-height: 24px;
}

.announce__spark {
  flex-shrink: 0;
  color: var(--primary) !important;
}

.headline {
  margin: 0;
  color: var(--navy);
  font-family: Montserrat, ui-sans-serif, system-ui, sans-serif;
  font-size: 50px;
  font-weight: 400;
  line-height: 1.3;
  letter-spacing: 0;
}

.lede {
  margin: 8px 0 32px;
  color: var(--ink-muted);
  font-size: 16px;
}

/* Glass card */
.glass {
  width: 100%;
  max-width: 440px;
  padding: 28px 28px 24px;
  border: 2px solid rgba(0, 0, 0, 0.06);
  border-radius: 24px;
  background-color: var(--glass);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  text-align: left;
}

.field-label {
  display: block;
  margin-bottom: 6px;
  color: var(--ink);
  font-size: 14px;
  font-weight: 500;
  line-height: 21px;
}

/* Fields: white, rounded, cobalt focus ring */
.glass ::v-deep .field .v-input__slot {
  min-height: 48px !important;
  border-radius: 12px !important;
  background-color: rgba(255, 255, 255, 0.85) !important;
}

.glass ::v-deep .field fieldset {
  border-color: var(--pill-border) !important;
  border-radius: 12px !important;
}

.glass ::v-deep .field.v-input--is-focused fieldset {
  border-width: 1px !important;
  border-color: var(--primary) !important;
  box-shadow: 0 0 0 3px var(--primary-ring) !important;
}

.glass ::v-deep .field.error--text fieldset {
  border-color: #dc2626 !important;
}

.glass ::v-deep .field input {
  color: var(--ink);
  font-family: inherit;
  font-size: 16px;
}

.glass ::v-deep .field input::placeholder {
  color: var(--ink-soft);
}

.glass ::v-deep .field .v-input__append-inner .v-icon {
  color: var(--ink-soft) !important;
}

.glass ::v-deep .field .v-messages {
  font-family: inherit;
  font-size: 13px;
}

/* Sign in: the one cobalt action */
.send {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 46px;
  margin-top: 4px;
  border-radius: 100px;
  background-color: var(--primary);
  color: #fff;
  font-family: inherit;
  font-size: 15px;
  font-weight: 500;
  transition: background-color 160ms ease, opacity 160ms ease;
}

.send:hover:not(:disabled) {
  background-color: var(--primary-hover);
}

.send:disabled {
  opacity: 0.75;
  cursor: default;
}

.send:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 3px;
}

.send .v-icon,
.send ::v-deep .v-progress-circular {
  color: #fff !important;
}

.error-box {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 18px;
  padding: 10px 12px;
  border-radius: 12px;
  background-color: rgba(220, 38, 38, 0.08);
  color: #b91c1c;
  font-size: 14px;
  line-height: 21px;
}

.error-box__icon {
  margin-top: 2px;
  color: inherit !important;
}

/* Glass pill under the card */
.pills {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
}

.glass-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 20px;
  border: 1px solid var(--pill-border);
  border-radius: 100px;
  background-color: var(--pill-fill);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  color: var(--ink) !important;
  font-size: 15px;
  font-weight: 500;
  text-decoration: none;
  transition: background-color 160ms ease, border-color 160ms ease;
}

.glass-pill:hover {
  border-color: #aebbcf;
  background-color: rgba(255, 255, 255, 0.8);
}

.glass-pill .v-icon {
  color: inherit !important;
}

.ghost:focus-visible,
.glass-pill:focus-visible,
.login__brand:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

/* Footer */
.login__foot {
  position: relative;
  z-index: 1;
  padding: 24px;
  color: var(--ink-muted);
  font-size: 14px;
  text-align: center;
}

@media (max-width: 640px) {
  .login__main {
    padding-top: 24px;
  }
  .headline {
    font-size: 36px;
  }
  .announce {
    font-size: 14px;
  }
  .glass {
    padding: 22px 18px 18px;
    border-radius: 20px;
  }
  .glass-pill {
    font-size: 14px;
  }
}
</style>
