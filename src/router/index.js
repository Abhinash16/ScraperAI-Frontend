import Vue from "vue";
import VueRouter from "vue-router";
import LandingPage from "@/pages/landing/LandingPage";
import LoginPage from "@/pages/auth/LoginPage";
import SignupPage from "@/pages/auth/SignupPage";

Vue.use(VueRouter);

// Define the routes
const routes = [
  { path: "/", component: LandingPage },
  { path: "/login", component: LoginPage },
  { path: "/signup", component: SignupPage },
  // Invite link from email (public)
  { path: "/join", component: () => import("../pages/auth/JoinPage.vue") },
  // "Forgot password" and the link it emails (public)
  { path: "/forgot-password", component: () => import("../pages/auth/ForgotPasswordPage.vue") },
  { path: "/reset-password", component: () => import("../pages/auth/ResetPasswordPage.vue") },
  {
    path: "/dashboard",
    component: () => import("../layouts/DashboardLayout.vue"),
    children: [
      // {
      //   path: "/",
      //   component: () => import("../screens/dashboard/CompanyInsights.vue"),
      // },
      {
        path: "/",
        component: () => import("../screens/dashboard/DasboardHome.vue"),
      },
      {
        path: "profile",
        component: () => import("../screens/dashboard/MyProfile.vue"),
        meta: { tab: 0 },
      },
      {
        path: "knowledge",
        component: () =>
          import("../screens/dashboard/knowledge/KnowledgeSources.vue"),
        meta: { permission: "knowledge:read" },
      },
      {
        path: "setup",
        component: () => import("../screens/dashboard/setup/SetupPage.vue"),
        meta: { permission: "settings:manage" },
      },
      {
        path: "quality",
        component: () => import("../screens/dashboard/quality/QualityPage.vue"),
        meta: { permission: "settings:manage" },
      },
      {
        path: "quality/runs/:runId",
        component: () => import("../screens/dashboard/quality/QualityRun.vue"),
        meta: { permission: "settings:manage" },
      },
      {
        path: "knowledge/notices",
        component: () =>
          import("../screens/dashboard/knowledge/KnowledgeNotices.vue"),
        meta: { permission: ["knowledge:read", "notices:manage"] },
      },
      {
        path: "knowledge/issues",
        component: () =>
          import("../screens/dashboard/knowledge/KnowledgeIssues.vue"),
        meta: { permission: "knowledge:read" },
      },
      {
        path: "knowledge/:sourceId",
        component: () =>
          import("../screens/dashboard/knowledge/KnowledgeSource.vue"),
        meta: { permission: "knowledge:read" },
      },
      // Replaced by Knowledge (Track K)
      { path: "sitemap", redirect: "/dashboard/knowledge" },
      { path: "page-list", redirect: "/dashboard/knowledge" },
      { path: "scraped-pages", redirect: "/dashboard/knowledge" },
      { path: "content-chunks", redirect: "/dashboard/knowledge" },
      {
        path: "integration",
        component: () => import("../screens/dashboard/IntegrationPage.vue"),
        meta: { hideTab: true },
      },
      {
        path: "security",
        redirect: "/dashboard/profile?section=security",
      },

      {
        path: "sandbox",
        component: () => import("../screens/dashboard/TryChat.vue"),
        meta: { permission: "settings:manage" },
      },
      { path: "try-chat", redirect: "/dashboard/sandbox" },
      {
        path: "actions",
        component: () => import("../screens/dashboard/actions/ActionsPage.vue"),
        meta: { permission: "settings:manage" },
      },
      {
        path: "actions/runs",
        component: () => import("../screens/dashboard/actions/ActionRuns.vue"),
        meta: { permission: "chat:read" },
      },
      {
        // "new" (optionally ?preset=extend|booking) or an action id
        path: "actions/:id",
        component: () => import("../screens/dashboard/actions/ActionEditor.vue"),
        meta: { permission: "settings:manage" },
      },
      {
        path: "scraperdesk",
        component: () => import("../screens/dashboard/ScraperDeskPage.vue"),
        meta: { permission: "settings:manage" },
      },
      {
        path: "email",
        component: () => import("../screens/dashboard/EmailChannelPage.vue"),
        meta: { permission: "settings:manage" },
      },
      {
        path: "alerts",
        component: () => import("../screens/dashboard/AlertsPage.vue"),
        meta: { permission: "settings:manage" },
      },
      {
        path: "branding",
        component: () => import("../screens/dashboard/BrandingPage.vue"),
        meta: { permission: "settings:manage" },
      },
      {
        path: "phone-line",
        component: () => import("../screens/dashboard/PhoneLine.vue"),
        meta: { permission: "settings:manage" },
      },
      {
        path: "bot-profile",
        component: () => import("../screens/dashboard/BotProfile.vue"),
        meta: { permission: "settings:manage" },
      },

      { path: "opportunity-analysis", redirect: "/dashboard/chat-analytics" },
      // {
      //   path: "chatbot-knowledge-score",
      //   component: () =>
      //     import("../screens/dashboard/insights/ChatbotKnowledgeScore.vue"),
      // },

      {
        path: "knowledge-gap",
        name: "KnowledgeGapList",
        component: () =>
          import("../screens/dashboard/knowledgeGap/KnowledgeGapList.vue"),
      },
      {
        path: "knowledge-gap/:id",
        name: "KnowledgeGap",
        component: () =>
          import("../screens/dashboard/knowledgeGap/KnowledgeGapView.vue"),
      },

      {
        path: "whatsapp-bot",
        redirect: "/dashboard/integration?section=tellephant",
      },
      {
        path: "widget",
        redirect: "/dashboard/integration?section=widget",
      },
      {
        path: "documentation",
        name: "documentation",
        component: () => import("../screens/dashboard/DocumentationPage.vue"),
      },
      {
        path: "bot-health",
        component: () => import("../screens/dashboard/BotHealth.vue"),
        meta: { permission: "analytics:view" },
      },
      {
        path: "leads",
        component: () => import("../screens/dashboard/sales/LeadsPage.vue"),
        meta: { permission: "chat:read" },
      },
      {
        path: "reminders",
        component: () => import("../screens/dashboard/RemindersPage.vue"),
        meta: { permission: "chat:read" },
      },
      {
        path: "follow-ups",
        component: () => import("../screens/dashboard/sales/FollowUpsPage.vue"),
        meta: { permission: "chat:read" },
      },
      {
        path: "deals",
        component: () => import("../screens/dashboard/sales/DealsPage.vue"),
        meta: { permission: "analytics:view" },
      },
      {
        path: "agents",
        component: () => import("../screens/dashboard/insights/AgentReports.vue"),
        meta: { permission: "analytics:view" },
      },
      {
        path: "chat-analytics",
        name: "Chat Analytics",
        component: () => import("../screens/dashboard/AnalyticsDashboard.vue"),
      },
      {
        path: "team",
        name: "Team",
        component: () => import("../screens/dashboard/TeamManagement.vue"),
        meta: {
          // settings:manage for the API keys tab
          permission: ["user:manage", "role:manage", "settings:manage"],
        },
      },
      { path: "user-list", redirect: "/dashboard/team" },

      // Section names from the sidebar (utils/navigation.js); the screens
      // keep their existing paths.
      { path: "inbox", redirect: "/dashboard/chat" },
      { path: "unanswered", redirect: "/dashboard/knowledge-gap" },
      { path: "bot-behaviour", redirect: "/dashboard/bot-profile" },
      { path: "test", redirect: "/dashboard/sandbox" },
      { path: "insights", redirect: "/dashboard/bot-health" },
      { path: "channels", redirect: "/dashboard/integration?section=widget" },
      {
        path: "data",
        redirect: "/dashboard/integration?section=api-config&tab=product-api",
      },
      { path: "account", redirect: "/dashboard/profile" },

      // Inbox. Under this route (not a layout of its own) so moving between
      // the Inbox and other pages keeps the same shell and sidebar mounted.
      {
        path: "chat",
        component: () => import("../screens/dashboard/ChatList.vue"),
      },
      {
        path: "chat/insights",
        component: () => import("../screens/dashboard/AnalyticsDashboard.vue"),
      },
      {
        path: "chat/chatbot-knowledge-score",
        component: () =>
          import("../screens/dashboard/insights/ChatbotKnowledgeScore.vue"),
      },
      {
        path: "chat/whatsapp-bot",
        redirect: "/dashboard/integration?section=tellephant",
      },
      {
        path: "chat/:chatId",
        component: () => import("../screens/dashboard/ChatView.vue"),
        // ChatView takes the chat id as a prop (the Inbox passes it directly)
        props: true,
      },
    ],
    meta: { requiresAuth: true }, // Indicate that this route requires authentication
  },

  // The forms module was removed; send old links to the dashboard
  { path: "/dashboard/forms*", redirect: "/dashboard" },

  // Call analysis was removed; send old links to the dashboard
  { path: "/dashboard/call-batches", redirect: "/dashboard" },
  { path: "/call-analysis/report/:id", redirect: "/dashboard" },
  { path: "/batch-analysis/:id", redirect: "/dashboard" },

  // Anything else (keep this last)
  {
    path: "*",
    component: () => import("@/pages/NotFoundPage.vue"),
  },
];

const router = new VueRouter({
  mode: "history",
  routes,

  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition; // browser back/forward
    } else {
      return { x: 0, y: 0 }; // always go top
    }
  },
});

// Define a function to check if the user is logged in
function isAuthenticated() {
  // Check if a token is present in local storage (or any other logic you use to verify authentication)
  return !!localStorage.getItem("user-token");
}

import apiClient from "@/service/axios";

// Add a global beforeEach guard
let currentUser = null; // cache

router.beforeEach(async (to, from, next) => {
  if (to.matched.some((record) => record.meta.requiresAuth)) {
    // This route requires authentication, check if logged in
    if (!isAuthenticated()) {
      alert("You need to be logged in to access this page.");
      return next({
        path: "/login",
        query: { redirect: to.fullPath },
      });
    } else {
      // ✅ ADD THIS BLOCK ONLY
      try {
        if (to.meta.permission) {
          // fetch user only once
          if (!currentUser) {
            const { data } = await apiClient.get("/clients/currentUser");
            currentUser = data.data;
          }

          const permissions = currentUser?.user?.roleId?.permissions || [];

          // meta.permission may be one key or a list (any of them)
          const required = [].concat(to.meta.permission);
          const hasAccess =
            permissions.includes("*") ||
            required.some((p) => permissions.includes(p));

          if (!hasAccess) {
            return next("/dashboard"); // ❌ block
          }
        }

        next(); // ✅ continue
      } catch (err) {
        next("/login");
      }
    }
  } else {
    next();
  }
});

export default router;
