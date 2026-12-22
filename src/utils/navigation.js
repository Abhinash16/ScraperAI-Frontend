// The dashboard sidebar (documents/dashboard_ui_v1.md, section 3): sections
// grouped by what the user is doing, each opening its screens as tabs.
// Screens keep their existing routes; this only decides where they appear.
import apiClient from "@/service/axios";
import { can } from "@/utils/knowledge";

// A link target: a path plus the query values that must match for it to be
// the active one, e.g. { path: "/dashboard/integration", query: { section: "widget" } }.
const link = (path, query) => ({ path, ...(query ? { query } : {}) });

const startsWith = (prefix) => (route) =>
  route.path === prefix || route.path.startsWith(`${prefix}/`);

const queryIs = (path, key, values, fallback) => (route) =>
  route.path === path && [].concat(values).includes(route.query[key] || fallback);

const CHAT_INSIGHTS = ["/dashboard/chat/insights", "/dashboard/chat/chatbot-knowledge-score"];

// Keys of `badges` returned by loadAttentionCounts()
export const BADGE = {
  knowledgeBlockers: "knowledgeBlockers",
  unanswered: "unanswered",
};

export const NAV_GROUPS = [
  {
    id: "operate",
    items: [
      {
        id: "home",
        name: "Home",
        icon: "$house",
        tabs: [{ name: "Home", to: link("/dashboard"), match: (r) => r.path === "/dashboard" || r.path === "/dashboard/" }],
      },
      {
        id: "inbox",
        name: "Inbox",
        icon: "$inbox",
        description: "Conversations with your customers",
        tabs: [
          {
            name: "Inbox",
            to: link("/dashboard/chat"),
            permission: "chat:read",
            match: (r) => startsWith("/dashboard/chat")(r) && !CHAT_INSIGHTS.includes(r.path),
          },
          {
            name: "Reminders",
            to: link("/dashboard/reminders"),
            permission: "chat:read",
            match: startsWith("/dashboard/reminders"),
          },
        ],
      },
      {
        id: "sales",
        name: "Sales",
        icon: "$handshake",
        description: "Leads the bot found and the payments that followed",
        tabs: [
          {
            name: "Leads",
            to: link("/dashboard/leads"),
            permission: "chat:read",
            match: startsWith("/dashboard/leads"),
          },
          {
            name: "Follow-ups",
            to: link("/dashboard/follow-ups"),
            permission: "chat:read",
            match: startsWith("/dashboard/follow-ups"),
          },
          {
            name: "Deals",
            to: link("/dashboard/deals"),
            permission: "analytics:view",
            match: startsWith("/dashboard/deals"),
          },
        ],
      },
    ],
  },
  {
    id: "improve",
    title: "Improve",
    items: [
      {
        id: "knowledge",
        name: "Knowledge",
        icon: "$folder-open",
        badge: BADGE.knowledgeBlockers,
        badgeHint: "knowledge blockers to review",
        description: "Website pages, FAQs and notes the bot answers from",
        tabs: [
          {
            name: "Sources",
            to: link("/dashboard/knowledge"),
            permission: "knowledge:read",
            match: (r) =>
              startsWith("/dashboard/knowledge")(r) &&
              !startsWith("/dashboard/knowledge/issues")(r) &&
              !startsWith("/dashboard/knowledge/notices")(r),
          },
          {
            name: "Issues",
            to: link("/dashboard/knowledge/issues"),
            permission: "knowledge:read",
            match: startsWith("/dashboard/knowledge/issues"),
          },
          {
            name: "Notices",
            to: link("/dashboard/knowledge/notices"),
            permission: ["knowledge:read", "notices:manage"],
            match: startsWith("/dashboard/knowledge/notices"),
          },
          {
            name: "Setup",
            to: link("/dashboard/setup"),
            permission: "settings:manage",
            match: startsWith("/dashboard/setup"),
          },
        ],
      },
      {
        id: "unanswered",
        name: "Unanswered",
        icon: "$message-circle-question-mark",
        badge: BADGE.unanswered,
        badgeHint: "questions the bot couldn't answer",
        description: "Questions the bot couldn't answer yet",
        tabs: [
          {
            name: "Unanswered",
            to: link("/dashboard/knowledge-gap"),
            permission: "knowledge:read",
            match: startsWith("/dashboard/knowledge-gap"),
          },
        ],
      },
      {
        id: "bot",
        name: "Bot behaviour",
        icon: "$bot",
        description: "Persona, business facts, rules and escalation",
        tabs: [
          {
            name: "Bot Profile",
            to: link("/dashboard/bot-profile"),
            permission: "settings:manage",
            match: startsWith("/dashboard/bot-profile"),
          },
        ],
      },
      {
        id: "quality",
        name: "Test & quality",
        icon: "$flask-conical",
        description: "Try the bot and run answer-quality tests",
        tabs: [
          {
            name: "Try it",
            to: link("/dashboard/sandbox"),
            permission: "settings:manage",
            match: startsWith("/dashboard/sandbox"),
          },
          {
            name: "Test runs",
            to: link("/dashboard/quality"),
            permission: "settings:manage",
            match: startsWith("/dashboard/quality"),
          },
        ],
      },
      {
        id: "insights",
        name: "Insights",
        icon: "$chart-line",
        description: "Bot health and conversation analytics",
        tabs: [
          {
            name: "Bot health",
            to: link("/dashboard/bot-health"),
            permission: "analytics:view",
            match: startsWith("/dashboard/bot-health"),
          },
          {
            name: "Agents",
            to: link("/dashboard/agents"),
            permission: "analytics:view",
            match: startsWith("/dashboard/agents"),
          },
          {
            name: "Conversations",
            to: link("/dashboard/chat-analytics"),
            permission: "analytics:view",
            match: (r) => r.path === "/dashboard/chat-analytics" || r.path === "/dashboard/chat/insights",
          },
          {
            name: "Knowledge score",
            to: link("/dashboard/chat/chatbot-knowledge-score"),
            permission: "insight:read",
            match: startsWith("/dashboard/chat/chatbot-knowledge-score"),
          },
        ],
      },
    ],
  },
  {
    id: "connect",
    title: "Connect",
    items: [
      {
        id: "ai",
        name: "OpenAI & replies",
        icon: "$bot",
        description: "Your OpenAI key and automatic replies",
        tabs: [
          {
            name: "OpenAI & replies",
            to: link("/dashboard/integration", { section: "ai-provider" }),
            permission: "settings:manage",
            match: queryIs("/dashboard/integration", "section", "ai-provider"),
          },
        ],
      },
      {
        id: "channels",
        name: "Channels",
        icon: "$messages-square",
        description: "Website widget, WhatsApp, email and phone calls",
        tabs: [
          {
            name: "Website widget",
            to: link("/dashboard/integration", { section: "widget" }),
            permission: "settings:manage",
            match: queryIs("/dashboard/integration", "section", "widget", "widget"),
          },
          {
            name: "WhatsApp",
            to: link("/dashboard/integration", { section: "tellephant" }),
            permission: "settings:manage",
            match: queryIs("/dashboard/integration", "section", "tellephant"),
          },
          {
            name: "Email",
            to: link("/dashboard/email"),
            permission: "settings:manage",
            match: startsWith("/dashboard/email"),
          },
          {
            name: "Phone line",
            to: link("/dashboard/phone-line"),
            permission: "settings:manage",
            match: startsWith("/dashboard/phone-line"),
          },
        ],
      },
      {
        id: "data",
        name: "Data & integrations",
        icon: "$plug",
        description: "Products, customers, scraperDesk, webhooks and alerts",
        tabs: [
          {
            name: "Products",
            to: link("/dashboard/integration", { section: "api-config", tab: "product-api" }),
            permission: "settings:manage",
            match: (r) =>
              queryIs("/dashboard/integration", "section", "api-config")(r) && r.query.tab === "product-api",
          },
          {
            name: "Customers",
            to: link("/dashboard/integration", { section: "api-config", tab: "customer-api" }),
            permission: "settings:manage",
            match: (r) =>
              queryIs("/dashboard/integration", "section", "api-config")(r) && r.query.tab !== "product-api",
          },
          {
            name: "scraperDesk",
            to: link("/dashboard/scraperdesk"),
            permission: "settings:manage",
            match: startsWith("/dashboard/scraperdesk"),
          },
          {
            name: "Escalation & webhooks",
            to: link("/dashboard/integration", { section: "webhooks" }),
            permission: "settings:manage",
            match: queryIs("/dashboard/integration", "section", "webhooks"),
          },
          {
            name: "Alerts",
            to: link("/dashboard/alerts"),
            permission: "settings:manage",
            match: startsWith("/dashboard/alerts"),
          },
        ],
      },
      {
        id: "actions",
        name: "Actions",
        icon: "$credit-card",
        description: "Payment links the bot can send",
        tabs: [
          {
            name: "Actions",
            to: link("/dashboard/actions"),
            permission: "settings:manage",
            match: (r) =>
              startsWith("/dashboard/actions")(r) && !startsWith("/dashboard/actions/runs")(r),
          },
          {
            name: "What the bot did",
            to: link("/dashboard/actions/runs"),
            permission: "chat:read",
            match: startsWith("/dashboard/actions/runs"),
          },
        ],
      },
      {
        id: "branding",
        name: "Branding",
        icon: "$palette",
        description: "Your logo, colours, fonts, favicon and sign-in page",
        tabs: [
          {
            name: "Branding",
            to: link("/dashboard/branding"),
            permission: "settings:manage",
            match: startsWith("/dashboard/branding"),
          },
        ],
      },
    ],
  },
];

// Pinned to the bottom of the sidebar. Account and Team & security are not
// drawn there: they open from the avatar menu (and the search).
export const NAV_FOOTER = [
  {
    id: "guide",
    name: "Guide",
    icon: "$circle-help",
    tabs: [{ name: "Guide", to: link("/dashboard/documentation"), match: startsWith("/dashboard/documentation") }],
  },
  {
    id: "account",
    name: "Account",
    icon: "$circle-user",
    tabs: [
      {
        name: "Account",
        to: link("/dashboard/profile"),
        match: (r) => r.path === "/dashboard/profile" && r.query.section !== "security",
      },
    ],
  },
  {
    id: "team",
    name: "Team & security",
    icon: "$shield-user",
    description: "Members, roles, sign-in security and API keys",
    tabs: [
      {
        name: "Members",
        to: link("/dashboard/team", { tab: "members" }),
        permission: "user:manage",
        match: queryIs("/dashboard/team", "tab", "members"),
      },
      {
        name: "Roles",
        to: link("/dashboard/team", { tab: "roles" }),
        permission: "role:manage",
        match: queryIs("/dashboard/team", "tab", "roles"),
      },
      {
        name: "Security",
        to: link("/dashboard/profile", { section: "security" }),
        match: queryIs("/dashboard/profile", "section", "security"),
      },
      {
        name: "API keys",
        to: link("/dashboard/team", { tab: "api-keys" }),
        permission: "settings:manage",
        match: queryIs("/dashboard/team", "tab", "api-keys"),
      },
    ],
  },
];

const allows = (perms, permission) =>
  !permission || [].concat(permission).some((p) => can(perms, p));

// The item with only the tabs this user can open; null when none are left.
// While permissions load (`perms` null) only unrestricted tabs show.
export function visibleItem(item, perms) {
  const tabs = item.tabs.filter((t) => allows(perms || [], t.permission));
  return tabs.length ? { ...item, tabs, to: tabs[0].to } : null;
}

// Team & security for the avatar menu: only for people who can open one of
// its admin tabs. Everyone else reaches Security through Account.
export function teamMenuItem(perms) {
  const item = NAV_FOOTER.find((i) => i.id === "team");
  const tabs = item.tabs.filter((t) => t.permission && allows(perms || [], t.permission));
  return tabs.length ? { ...item, to: tabs[0].to } : null;
}

export function visibleGroups(perms) {
  return NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.map((i) => visibleItem(i, perms)).filter(Boolean),
  })).filter((g) => g.items.length);
}

// The sidebar item (with visible tabs) the current route belongs to
export function activeItem(route, perms) {
  const items = [...NAV_GROUPS.flatMap((g) => g.items), ...NAV_FOOTER];
  for (const raw of items) {
    if (!raw.tabs.some((t) => t.match(route))) continue;
    // Show the section even if this tab is hidden from the sidebar, so the
    // header still names where the user is.
    return visibleItem(raw, perms) || { ...raw, to: raw.tabs[0].to };
  }
  return null;
}

// Counts of things a person must act on, for sidebar badges and Home.
// Read-only; each count is skipped without permission and null on failure.
// Cached briefly so the layouts and Home share one set of requests.
const CACHE_MS = 30 * 1000;
let cached = null;

export function loadAttentionCounts(perms, { fresh = false } = {}) {
  const token = localStorage.getItem("user-token");
  if (!fresh && cached && cached.token === token && Date.now() - cached.at < CACHE_MS) {
    return cached.promise;
  }
  const canRead = can(perms, "knowledge:read");
  const promise = Promise.all([
    canRead
      ? apiClient
          .get("/knowledge/issues/summary")
          .then(({ data }) => data.data?.blocker || 0)
          .catch(() => null)
      : null,
    canRead
      ? apiClient
          .get("/knowledge/gaps", { params: { status: "pending", limit: 1, offset: 0 } })
          .then(({ data }) => data.data?.total || 0)
          .catch(() => null)
      : null,
  ]).then(([blockers, gaps]) => ({
    [BADGE.knowledgeBlockers]: blockers,
    [BADGE.unanswered]: gaps,
  }));
  cached = { token, at: Date.now(), promise };
  return promise;
}
