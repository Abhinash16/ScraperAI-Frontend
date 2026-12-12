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

<style scoped src="./auth.css"></style>
