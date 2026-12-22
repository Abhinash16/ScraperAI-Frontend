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
      <!-- Loading the invite -->
      <template v-if="state === 'loading'">
        <h1 class="headline">Your invite</h1>
        <div class="glass glass--center">
          <v-progress-circular indeterminate size="28" width="3" color="primary" />
        </div>
      </template>

      <!-- Bad, used, cancelled or expired link -->
      <template v-else-if="state === 'closed'">
        <h1 class="headline">This invite can't be used</h1>
        <p class="lede">{{ closedMessage }}</p>
        <div class="pills">
          <router-link to="/login" class="glass-pill">
            <v-icon size="16">$arrow-right</v-icon>
            Go to sign in
          </router-link>
        </div>
      </template>

      <!-- The invite -->
      <template v-else>
        <h1 class="headline">Join {{ invite.companyName || "the team" }}</h1>
        <p class="lede">
          <template v-if="invite.invitedBy">{{ invite.invitedBy }} invited you to join</template>
          <template v-else>You're invited to join</template>
          {{ invite.companyName || "their team" }}<template v-if="invite.role"> as {{ roleLabel(invite.role) }}</template>.
        </p>

        <div class="glass">
          <div v-if="error" class="error-box" role="alert">
            <v-icon size="16" class="error-box__icon">$circle-alert</v-icon>
            <span>
              {{ error }}
              <router-link v-if="showSignInLink" to="/login">Go to sign in</router-link>
            </span>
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
            <div class="or-divider" role="separator">
              <span>{{ hasAccount ? "or use your password" : "or set a password" }}</span>
            </div>
          </template>

          <v-form ref="form" @submit.prevent="acceptWithPassword">
            <label class="field-label" for="join-email">Email</label>
            <v-text-field
              id="join-email"
              :value="invite.email"
              type="email"
              outlined
              readonly
              class="field"
              :hint="hasAccount ? 'You already have a scraperAI login with this email.' : 'The invite is for this email.'"
              persistent-hint
            />

            <p v-if="choosingForExisting" class="join-note">
              You already have a scraperAI login with this email. Choose one password
              for all your companies, or continue with Google.
            </p>

            <template v-if="!hasAccount && !choosingForExisting">
              <label class="field-label mt-2" for="join-name">Your name</label>
              <v-text-field
                id="join-name"
                v-model.trim="name"
                autocomplete="name"
                placeholder="Your name"
                outlined
                class="field"
              />
            </template>

            <div class="field-label-row" :class="{ 'mt-2': hasAccount }">
              <label class="field-label" for="join-password">
                {{ hasAccount ? "Your password" : "Choose a password" }}
              </label>
              <router-link
                v-if="hasAccount"
                :to="{ path: '/forgot-password', query: { email: invite.email } }"
                class="field-link"
              >
                Forgot password?
              </router-link>
            </div>
            <v-text-field
              id="join-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              :autocomplete="hasAccount ? 'current-password' : 'new-password'"
              :placeholder="hasAccount ? 'Your password' : 'At least 8 characters'"
              outlined
              class="field"
              :append-icon="showPassword ? '$eye-off' : '$eye'"
              :rules="passwordRules"
              @click:append="showPassword = !showPassword"
            />

            <button type="submit" class="send" :disabled="saving || googleLoading">
              <v-progress-circular v-if="saving" indeterminate size="18" width="2" />
              <template v-else>
                {{ hasAccount ? "Sign in and join" : `Join ${invite.companyName || "the team"}` }}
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
import apiClient from "@/service/axios";
import { prepareGoogle, renderGoogleButton } from "@/utils/googleSignIn";
import { roleLabel, storeLogin } from "@/utils/accounts";
import { setVisitorBrand } from "@/utils/branding";

// /join?token=…: the link in an invite email. Public; the token is the key.
export default {
  name: "JoinPage",

  components: { AppLogo },

  data: () => ({
    state: "loading", // loading | open | closed
    invite: {},
    closedMessage: "",

    name: "",
    password: "",
    showPassword: false,
    saving: false,
    error: "",
    showSignInLink: false,

    googleReady: false,
    googleLoading: false,
  }),

  computed: {
    // The email already has a login with one password: sign in to join.
    // A login without one yet (older accounts, Google-only) chooses one here:
    // the invite proves the email, so it becomes the password for every company.
    hasAccount() {
      return this.invite.hasAccount === true && this.invite.hasPassword === true;
    },

    choosingForExisting() {
      return this.invite.hasAccount === true && this.invite.hasPassword !== true;
    },

    passwordRules() {
      return this.hasAccount
        ? [(v) => !!v || "Enter your password"]
        : [(v) => (v || "").length >= 8 || "Use at least 8 characters"];
    },

    token() {
      return String(this.$route.query.token || "");
    },

    year() {
      return new Date().getFullYear();
    },
  },

  created() {
    // Not the look of a sign-in page opened before; the invite's comes with it
    setVisitorBrand(null);
  },

  mounted() {
    this.load();
  },

  methods: {
    roleLabel,

    close(message) {
      this.state = "closed";
      this.closedMessage = message;
    },

    async load() {
      if (!this.token) return this.close("This invite link isn't complete. Open the link from the email again.");
      try {
        const { data } = await apiClient.get(`/invites/${encodeURIComponent(this.token)}`);
        const invite = data.data || {};
        setVisitorBrand(invite.branding ? { ...invite.branding, companyName: invite.companyName } : null);
        if (invite.status !== "pending") {
          return this.close(invite.message || "This invite can no longer be used. Ask for a new invite.");
        }
        this.invite = invite;
        this.name = invite.name || "";
        this.state = "open";
        if (invite.googleEnabled) this.setUpGoogle();
      } catch (err) {
        if (err?.response?.status === 404) {
          this.close("This invite link isn't valid. Ask for a new invite.");
        } else {
          this.close(err?.response?.data?.message || "Couldn't load the invite. Check your connection and try again.");
        }
      }
    },

    async setUpGoogle() {
      const ready = await prepareGoogle((credential) => this.acceptWithGoogle(credential));
      if (!ready || this._isDestroyed) return;
      this.googleReady = true;
      await this.$nextTick();
      renderGoogleButton(this.$refs.googleButton, "continue_with");
    },

    acceptWithPassword() {
      if (!this.$refs.form.validate()) return;
      this.accept({ password: this.password }, "saving");
    },

    acceptWithGoogle(credential) {
      if (!credential) return;
      this.accept({ credential }, "googleLoading");
    },

    async accept(body, flag) {
      if (this.saving || this.googleLoading) return;
      this[flag] = true;
      this.error = "";
      this.showSignInLink = false;
      try {
        const { data } = await apiClient.post(`/invites/${encodeURIComponent(this.token)}/accept`, {
          ...body,
          ...(this.name && !this.invite.hasAccount ? { name: this.name } : {}),
        });
        storeLogin(data.token);
        // A full load, so the dashboard starts fresh with the new account
        window.location.assign("/dashboard");
      } catch (err) {
        const status = err?.response?.status;
        const message = err?.response?.data?.message || "Couldn't join. Please try again.";
        if (status === 410 || status === 404) this.close(message);
        else {
          this.error = message;
          this.showSignInLink = status === 409;
        }
        this[flag] = false;
      }
    },
  },
};
</script>

<style scoped src="./auth.css"></style>
<style scoped>
.join-note {
  margin: 12px 0 4px;
  color: var(--ink-muted);
  font-size: 14px;
  line-height: 21px;
}

.glass--center {
  display: flex;
  justify-content: center;
  padding: 40px;
}
</style>
