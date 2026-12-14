<template>
  <div class="login">
    <div class="login__sky" aria-hidden="true">
      <span class="cloud cloud--1" />
      <span class="cloud cloud--2" />
      <span class="cloud cloud--3" />
      <span class="grid" />
    </div>

    <header class="login__bar">
      <router-link to="/" class="login__brand" aria-label="scraperAI home">
        <AppLogo variant="wordmark" size="26" />
      </router-link>
    </header>

    <main class="login__main">
      <p class="announce">Error 404</p>
      <h1 class="headline">Page not found</h1>
      <p class="lede">
        The page you're looking for doesn't exist or has moved.
      </p>

      <div class="not-found__actions">
        <router-link :to="home.to" class="send">
          {{ home.label }}
          <v-icon size="16">$arrow-right</v-icon>
        </router-link>
      </div>

      <div class="pills">
        <button type="button" class="glass-pill" @click="goBack">
          <v-icon size="16">$arrow-left</v-icon>
          Go back
        </button>
      </div>
    </main>

    <footer class="login__foot">© {{ year }} scraperAI</footer>
  </div>
</template>

<script>
import "@fontsource/montserrat/400.css";
import "@fontsource-variable/dm-sans";
import AppLogo from "@/components/AppLogo.vue";

export default {
  components: { AppLogo },

  computed: {
    year() {
      return new Date().getFullYear();
    },
    // Signed-in users go back to their dashboard; everyone else to the landing page
    home() {
      return localStorage.getItem("user-token")
        ? { to: "/dashboard", label: "Go to dashboard" }
        : { to: "/", label: "Go to home page" };
    },
  },

  methods: {
    goBack() {
      if (window.history.length > 1) this.$router.back();
      else this.$router.push(this.home.to);
    },
  },
};
</script>

<style scoped src="./auth/auth.css"></style>

<style scoped>
.not-found__actions {
  width: 100%;
  max-width: 280px;
}

.not-found__actions .send {
  color: #fff !important;
  text-decoration: none;
}

.glass-pill {
  font: inherit;
  cursor: pointer;
}
</style>
