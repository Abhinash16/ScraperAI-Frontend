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
      <router-link to="/login" class="ghost">Sign in</router-link>
    </header>

    <!-- Hero -->
    <main class="login__main">
      <p class="announce">
        <v-icon size="14" class="announce__spark">$sparkles</v-icon>
        AI support for WhatsApp and your website, answering from your own knowledge
      </p>
      <h1 class="headline">Create your account</h1>
      <p class="lede">Set up your AI assistant in a few minutes.</p>

      <!-- Glass card -->
      <div class="glass glass--wide">
        <div v-if="snackbar && snackbarColor === 'error'" class="error-box" role="alert">
          <v-icon size="16" class="error-box__icon">$circle-alert</v-icon>
          <span>{{ snackbarText }}</span>
        </div>

        <v-form ref="form" v-model="valid" lazy-validation @submit.prevent="submit">
          <v-row dense>
            <v-col cols="12" sm="6">
              <label class="field-label" for="signup-name">Full name</label>
              <v-text-field
                id="signup-name"
                v-model="name"
                autocomplete="name"
                autofocus
                placeholder="Your name"
                outlined
                class="field"
                :rules="[(v) => !!v || 'Enter your name']"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <label class="field-label" for="signup-company">Company</label>
              <v-text-field
                id="signup-company"
                v-model="company"
                autocomplete="organization"
                placeholder="Company name"
                outlined
                class="field"
                :rules="[(v) => !!v || 'Enter your company']"
              />
            </v-col>
            <v-col cols="12">
              <label class="field-label" for="signup-email">Work email</label>
              <v-text-field
                id="signup-email"
                v-model="email"
                type="email"
                autocomplete="email"
                placeholder="you@company.com"
                outlined
                class="field"
                :rules="[(v) => /.+@.+\..+/.test(v) || 'Enter a valid email']"
              />
            </v-col>
            <v-col cols="12">
              <label class="field-label" for="signup-password">Password</label>
              <v-text-field
                id="signup-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                placeholder="Create a password"
                hint="We recommend 8 or more characters with letters and numbers."
                outlined
                class="field"
                :append-icon="showPassword ? '$eye-off' : '$eye'"
                :rules="[(v) => !!v || 'Create a password']"
                @click:append="showPassword = !showPassword"
              />
            </v-col>
            <v-col cols="4" sm="3">
              <label class="field-label" for="signup-code">Code</label>
              <v-select
                id="signup-code"
                v-model="countryCode"
                :items="countryCodes"
                outlined
                class="field"
                aria-label="Country code"
              />
            </v-col>
            <v-col cols="8" sm="9">
              <label class="field-label" for="signup-phone">Phone</label>
              <v-text-field
                id="signup-phone"
                v-model="phone"
                type="tel"
                inputmode="numeric"
                autocomplete="tel-national"
                maxlength="10"
                placeholder="10-digit number"
                outlined
                class="field"
                :rules="phoneRules"
                @input="phone = phone.replace(/\D/g, '')"
              />
            </v-col>
          </v-row>

          <button type="submit" class="send" :disabled="loading">
            <v-progress-circular v-if="loading" indeterminate size="18" width="2" />
            <template v-else>
              Create account
              <v-icon size="16">$arrow-right</v-icon>
            </template>
          </button>

          <p class="terms">
            By creating an account, you agree to our
            <a href="#" @click.prevent>Privacy Policy</a>.
          </p>
        </v-form>
      </div>

      <!-- Glass pill under the card -->
      <div class="pills">
        <router-link to="/login" class="glass-pill">
          <v-icon size="16">$circle-user</v-icon>
          Already have an account? Sign in
        </router-link>
      </div>
    </main>

    <footer class="login__foot">© {{ new Date().getFullYear() }} scraperAI</footer>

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
import AppLogo from "@/components/AppLogo.vue";
import apiClient from "@/service/axios";

export default {

  components: { AppLogo },
  data() {
    return {
      valid: false,
      loading: false,

      name: "",
      company: "",
      email: "",
      password: "",
      phone: "",
      phoneRules: [
        (v) => !!v || "Phone number is required",
        (v) => /^\d{10}$/.test(v) || "Phone number must be exactly 10 digits",
      ],
      countryCode: "+91",

      countryCodes: ["+91", "+1", "+44", "+61", "+81", "+86", "+49", "+33"],

      snackbar: false,
      snackbarText: "",
      snackbarColor: "success",

      showPassword: false,
    };
  },

  methods: {
    async submit() {
      if (!this.$refs.form.validate()) return;

      this.loading = true;

      try {
        await apiClient.post("/clients/signup", {
          name: this.name,
          company: this.company,
          email: this.email,
          password: this.password,
          phone: `${this.countryCode}${this.phone}`,
        });

        this.snackbarText = "Account created. Please sign in.";
        this.snackbarColor = "success";
        this.snackbar = true;
        this.$router.push("/login");

        this.$refs.form.reset();
      } catch (error) {
        this.snackbarText =
          error.response?.data?.message || "Signup failed. Try again.";
        this.snackbarColor = "error";
        this.snackbar = true;
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped src="./auth.css"></style>
