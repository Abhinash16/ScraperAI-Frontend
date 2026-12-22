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
      <router-link to="/" class="login__brand" aria-label="Home">
        <AppLogo variant="wordmark" size="26" />
      </router-link>
      <router-link v-if="!company" to="/signup" class="ghost">Create account</router-link>
    </header>

    <!-- Hero -->
    <main class="login__main">
      <p v-if="!company" class="announce">
        <v-icon size="14" class="announce__spark">$sparkles</v-icon>
        AI support for WhatsApp and your website, answering from your own knowledge
      </p>
      <h1 class="headline">{{ heading.title }}</h1>
      <p class="lede">{{ heading.text }}</p>

      <!-- Glass card -->
      <div class="glass">
        <div v-if="snackbar && snackbarColor === 'error'" class="error-box" role="alert">
          <v-icon size="16" class="error-box__icon">$circle-alert</v-icon>
          <span>{{ snackbarText }}</span>
        </div>

        <!-- More companies use this email: prove it with a code to add them -->
        <div v-if="verify" class="verify">
          <template v-if="!verify.sent">
            <p class="verify__text">
              {{ otherCompanies }} also {{ verify.count === 1 ? "uses" : "use" }} this email.
              We'll email you a 6-digit code to check it's you, then you can open
              {{ verify.count === 1 ? "it" : "them" }} from this sign-in.
            </p>
            <button type="button" class="send" :disabled="verify.busy" @click="sendCode">
              <v-progress-circular v-if="verify.busy" indeterminate size="18" width="2" />
              <template v-else>
                Send code
                <v-icon size="16">$send</v-icon>
              </template>
            </button>
          </template>
          <v-form v-else @submit.prevent="confirmCode">
            <p class="verify__text">Enter the 6-digit code we sent to your email.</p>
            <label class="field-label" for="verify-code">Code</label>
            <v-text-field
              id="verify-code"
              v-model.trim="verify.code"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="6"
              placeholder="123456"
              outlined
              autofocus
              class="field"
            />
            <button type="submit" class="send" :disabled="verify.busy || verify.code.length < 6">
              <v-progress-circular v-if="verify.busy" indeterminate size="18" width="2" />
              <template v-else>
                Verify
                <v-icon size="16">$arrow-right</v-icon>
              </template>
            </button>
            <button type="button" class="back-link" :disabled="verify.busy" @click="sendCode">
              Send a new code
            </button>
          </v-form>
          <button type="button" class="back-link" :disabled="verify.busy" @click="skipVerify">
            Skip for now
          </button>
        </div>

        <!-- Choose an account: one email on several companies' teams -->
        <div v-else-if="choice" class="accounts">
          <button
            v-for="a in choice.accounts"
            :key="a.userId"
            type="button"
            class="account-row"
            :disabled="!!selecting"
            @click="selectAccount(a)"
          >
            <span class="account-row__avatar">{{ initialsOf(a.clientName) }}</span>
            <span class="account-row__text">
              <span class="account-row__name">{{ a.clientName || "Account" }}</span>
              <span class="account-row__role">{{ roleLabel(a.role) }}<template v-if="a.name"> · {{ a.name }}</template></span>
            </span>
            <v-progress-circular
              v-if="selecting === a.userId"
              indeterminate
              size="18"
              width="2"
              class="account-row__end"
            />
            <v-icon v-else size="16" class="account-row__end">$chevron-right</v-icon>
          </button>
          <button type="button" class="back-link" :disabled="!!selecting" @click="backToForm()">
            <v-icon size="14">$arrow-left</v-icon>
            Use a different sign-in
          </button>
        </div>

        <template v-if="!choice && !verify && googleReady">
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

        <v-form v-show="!choice && !verify" ref="form" v-model="valid" lazy-validation @submit.prevent="submit">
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

          <div class="field-label-row">
            <label class="field-label" for="login-password">Password</label>
            <router-link to="/forgot-password" class="field-link">Forgot password?</router-link>
          </div>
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
        <button v-if="company" type="button" class="glass-pill" @click="useDefaultLogin">
          Not {{ company }}?
        </button>
        <router-link v-else to="/signup" class="glass-pill">
          <v-icon size="16">$user-plus</v-icon>
          New to scraperAI? Create an account
        </router-link>
      </div>
    </main>

    <footer class="login__foot">© {{ year }} {{ company ? `${company} · Powered by scraperAI` : "scraperAI" }}</footer>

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
import apiClient from "@/service/axios";
import { prepareGoogle, renderGoogleButton } from "@/utils/googleSignIn";
import { isChooseResponse, roleLabel, storeLogin, takeHandedChoice } from "@/utils/accounts";
import { initialsOf } from "@/utils/team";
import { activeBrand, forgetLoginBrand, loadLoginBrand } from "@/utils/branding";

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

      // { selectionToken, accounts } when the email is on several teams
      choice: null,
      selecting: null,

      // { verificationToken, count, sent, code, busy, pending } when more
      // companies use this email and a code can add them
      verify: null,

      snackbar: false,
      snackbarText: "",
      snackbarColor: "success",
    };
  },

  computed: {
    // On a company's own sign-in page (/login?org=…): its name
    company() {
      const brand = activeBrand();
      return brand ? brand.name || brand.companyName : "";
    },

    otherCompanies() {
      const n = this.verify?.count || 0;
      if (n === 1) return "One more company";
      return n > 1 ? `${n} more companies` : "More companies";
    },

    heading() {
      if (this.verify) {
        return {
          title: "More companies found",
          text: "Your email is also on other teams. Verify it's you to see them all.",
        };
      }
      if (this.choice) {
        return {
          title: "Choose an account",
          text: "Your email is on more than one team. Pick the one to open.",
        };
      }
      return {
        title: "Welcome back",
        text: this.company ? `Sign in to ${this.company}.` : "Sign in to manage your chatbot.",
      };
    },

    year() {
      return new Date().getFullYear();
    },
  },

  created() {
    loadLoginBrand(this.$route.query.org);
    // Arriving from "set a new password" with several companies to pick from
    const handed = takeHandedChoice();
    if (handed) this.handleLogin(handed, { offerVerify: false });
  },

  mounted() {
    this.setUpGoogle();
  },

  methods: {
    roleLabel,
    initialsOf,

    useDefaultLogin() {
      forgetLoginBrand();
      if (this.$route.query.org) this.$router.replace("/login").catch(() => {});
    },

    // Shows the Google button only when a client ID is set and Google's
    // script loads; otherwise the page is just the email/password form.
    async setUpGoogle() {
      const ready = await prepareGoogle((credential) => this.signInWithGoogle(credential));
      if (!ready || this._isDestroyed) return;
      this.googleReady = true;
      await this.$nextTick();
      renderGoogleButton(this.$refs.googleButton);
    },

    async submit() {
      if (!this.$refs.form.validate()) return;

      this.loading = true;
      try {
        const response = await apiClient.post("/clients/login", {
          email: this.email,
          password: this.password,
        });
        this.handleLogin(response.data);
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
        this.handleLogin(response.data);
      } catch (error) {
        this.showError(
          error.response?.data?.message ||
            "Could not sign in with Google. Please try again."
        );
      } finally {
        this.googleLoading = false;
      }
    },

    // A login answer either signs in or, when the email is on several teams,
    // lists the accounts to choose from (no token yet).
    handleLogin(body, { offerVerify = true } = {}) {
      if (offerVerify && body?.verifyEmail?.verificationToken) {
        this.snackbar = false;
        this.verify = {
          verificationToken: body.verifyEmail.verificationToken,
          count: body.verifyEmail.count || 0,
          sent: false,
          code: "",
          busy: false,
          pending: body,
        };
        return;
      }
      if (isChooseResponse(body)) {
        this.snackbar = false;
        this.choice = { selectionToken: body.selectionToken, accounts: body.accounts };
        return;
      }
      this.finishLogin(body.token);
    },

    async sendCode() {
      if (!this.verify || this.verify.busy) return;
      this.verify.busy = true;
      this.snackbar = false;
      try {
        await apiClient.post("/auth/verify-email/send", {
          verificationToken: this.verify.verificationToken,
        });
        this.verify.sent = true;
        this.verify.code = "";
      } catch (error) {
        this.verifyFailed(error, "Couldn't send the code. Please try again.");
      } finally {
        if (this.verify) this.verify.busy = false;
      }
    },

    async confirmCode() {
      if (!this.verify || this.verify.busy || this.verify.code.length < 6) return;
      this.verify.busy = true;
      this.snackbar = false;
      try {
        const response = await apiClient.post("/auth/verify-email/confirm", {
          verificationToken: this.verify.verificationToken,
          code: this.verify.code,
        });
        this.verify = null;
        this.handleLogin(response.data, { offerVerify: false });
      } catch (error) {
        this.verifyFailed(error, "That code didn't work. Please try again.");
        if (this.verify) this.verify.busy = false;
      }
    },

    // 401: the verification itself expired (30 min) or was used: carry on
    // with what the login gave. 410 (code expired), 429 (too many) and 400
    // (wrong code) keep the step open so a new code can be sent.
    verifyFailed(error, fallback) {
      const status = error.response?.status;
      const message = error.response?.data?.message || fallback;
      if (status === 401) this.skipVerify();
      else if (status === 410 || status === 429) this.verify.code = "";
      this.showError(message);
    },

    // Continue with the companies this sign-in already proved
    skipVerify() {
      const pending = this.verify?.pending;
      this.verify = null;
      if (pending) this.handleLogin(pending, { offerVerify: false });
    },

    async selectAccount(account) {
      if (this.selecting || !this.choice) return;
      this.selecting = account.userId;
      this.snackbar = false;
      try {
        const response = await apiClient.post("/clients/login/select", {
          selectionToken: this.choice.selectionToken,
          userId: account.userId,
        });
        this.finishLogin(response.data.token);
      } catch (error) {
        const message =
          error.response?.data?.message || "Could not open that account. Please try again.";
        // 401: the choice expired or was used; sign in again
        if (error.response?.status === 401) this.backToForm(message);
        else this.showError(message);
      } finally {
        this.selecting = null;
      }
    },

    async backToForm(message) {
      this.choice = null;
      if (message) this.showError(message);
      else this.snackbar = false;
      // The Google button's element was removed with the chooser shown
      if (this.googleReady) {
        await this.$nextTick();
        renderGoogleButton(this.$refs.googleButton);
      }
    },

    // Same storage for every way of signing in.
    finishLogin(token) {
      storeLogin(token);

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
