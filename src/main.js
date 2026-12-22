import Vue from "vue";
import App from "./App.vue";
import vuetify from "./plugins/vuetify";
import router from "./router";
import VueMoment from "vue-moment";
import { initializeAuth } from "./utils/initAuth";
import { applyTheme } from "./utils/theme";
import { initBranding } from "./utils/branding";
// DESIGN.md fonts: DM Sans (interface), Montserrat 400 (display)
import "@fontsource-variable/dm-sans";
import "@fontsource/montserrat/400.css";
import "./styles/tokens.css";
import "./styles/app.css";
import "./styles/dark.css";
import Toast from "vue-toastification";
import "vue-toastification/dist/index.css";
initializeAuth();
// The company's own colours, fonts, favicon and title, as last seen here
initBranding(vuetify.framework.theme);
// Before the first paint, so dark mode doesn't flash light
applyTheme(vuetify.framework.theme, window.location.pathname);

Vue.config.productionTip = false;
Vue.use(VueMoment);

new Vue({
  vuetify,
  router,
  render: (h) => h(App),
}).$mount("#app");

Vue.use(Toast, {
  position: "bottom-right",
  timeout: 3000,
  hideProgressBar: true,
  draggable: false,
  icon: true,
});
