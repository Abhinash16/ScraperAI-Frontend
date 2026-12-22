# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```
npm install       # install dependencies
npm run serve     # dev server with hot reload (vue-cli-service serve)
npm run build     # production build to dist/ (vue-cli-service build)
npm run lint      # eslint --fix via vue-cli-service lint
```

There is no test suite/framework configured in this project.

Requires a `.env.development` (or `.env.production`) file with:
```
VUE_APP_API_BASE_URL=http://localhost:4000/api
```

Deployment is via Firebase Hosting (`firebase.json` / `.firebaserc`, project `scraperai-in`), serving the `dist/` build with SPA rewrites to `index.html`.

## Architecture

This is a **Vue 2** SPA (Options API, `vue-cli-service`, Vuetify 2 for UI) — not Vue 3/Composition API. Path alias `@` maps to `src/` (see `jsconfig.json`).

There is **no Vuex/Pinia store**. State is managed per-component (component `data()`), with cross-cutting concerns (auth token) handled via `localStorage` + a shared axios instance rather than a central store.

### Auth flow

- `src/service/axios.js` creates the single shared axios instance (`apiClient`), reading `VUE_APP_API_BASE_URL`. It exposes `setAuthToken()` which sets/clears the `Authorization: Bearer` header, and an interceptor that force-logs-out (clears token, redirects to `/login`) on any 401 response.
- `src/utils/initAuth.js#initializeAuth()` runs once in `main.js` at boot to restore the token from `localStorage` (`user-token`) into axios.
- `src/router/index.js` has a global `router.beforeEach` guard: routes with `meta.requiresAuth` check `localStorage.getItem("user-token")`, redirecting to `/login` if absent. Routes can additionally set `meta.permission` (e.g. `"user:manage"`), which is checked against `currentUser.user.roleId.permissions` (fetched once and cached in a module-level variable) fetched from `/clients/currentUser`; `"*"` grants all permissions.

### Routing / layout structure

All dashboard screens are children of the one `/dashboard` route in `src/router/index.js`, so they share a single layout (and one `AppShell`: rail, sidebar, top bar) that stays mounted while you move between pages. Don't give a section its own parent route or layout: switching between two parents remounts the shell and reloads the sidebar.

- `DashboardLayout.vue` — every dashboard page: home, the Inbox (`/dashboard/chat/*`: chat list, chat view, chat insights), profile, Knowledge (sources, items, issues), knowledge gaps, Bot Profile, sandbox, Quality, Setup, integrations, the Guide (`DocumentationPage.vue`), insights, chat analytics and Team. Its `sideNavs` data is not rendered; navigation is the tiles on the dashboard home (`DasboardHome.vue`).

Screens live under `src/screens/dashboard/**`, with subfolders per section (`knowledge/`, `knowledgeGap/`, `quality/`, `setup/`, `insights/`, `Chats/`). Their building blocks live in matching `src/components/` folders (`knowledge/`, `quality/`, `setup/`, `integrations/`, `team/`, `profile/`, `sandbox/`), and per-feature helpers in `src/utils/` (`knowledge.js`, `quality.js`, `setup.js`, `team.js`, …). Top-level marketing/auth pages (landing, login, signup) live in `src/pages/`.

Dashboard routes are lazy-loaded via dynamic `import()`. Old URLs of removed screens (`page-list`, `scraped-pages`, `sitemap`, `content-chunks`, `forms`, call analysis) redirect to their replacements.

### Feature areas (backend contract)

These screens follow the backend's API on the `feat/w0-widget-sessions` branch of `Scraper AI - BE/ScraperAI-backend`. Responses are `{ success, data }`, and 400/409 messages are written for clients, so show them as is (`apiError()` in `utils/knowledge.js`).

- **Knowledge** (`/api/knowledge`; `knowledge:read|write|publish|delete`) — sources (website, FAQs, notes, "Learned from chats") → items → chunks. Website pages are imported once; nothing re-scrapes on a timer. Items are checked on publish (contradictions, duplicates, private data) and can end up `needs_review` or held; issues live at `/dashboard/knowledge/issues`. Imports and indexing finish in the background, so the screens poll while items are busy.
- **Bot Profile** (`/api/clients/bot-profile`) — draft → publish with versions. The sandbox tests the draft.
- **Quality** (`/api/eval`, `settings:manage`) — test questions and graded runs compared with a baseline.
- **Setup** (`/api/setup`, `settings:manage`) — go-live wizard. New sources are staged (invisible to live chats) until a switch-over. The sandbox and test runs take `knowledgeMode: "live" | "staging"`.
- **Sales** (backend `feat/sales-leads`) — Bot Profile `profile.sales` (Sales tab; only with role `support_sales`), Leads (`/api/leads`, `chat:read`), Deals (`/api/leads/deals`) and Agent reports (`/api/analytics/agents`, both `analytics:view`); stage labels and helpers in `utils/leads.js`. Conversations carry `lead` (shown by `components/leads/LeadBadge.vue` in the Inbox).
- **Phone line** (`/api/clients/voice-line`, `settings:manage`) — `screens/dashboard/PhoneLine.vue` under Channels: when the AI answers calls (mode, hours, team hours) and how it sounds. `numbers` are read only (set by Scraper AI) and real numbers are "coming soon". Test links (`/api/voice/test-links`, `components/phoneLine/TestLinks.vue`) let anyone with the link call the bot; their calls land in the Inbox as `testcall_<linkId>`, `test: true`.
- **Products** (`/api/products`, `settings:manage`) — `components/integrations/ProductsSetup.vue` on the Integrations page (`tab=product-api`): prices come from an uploaded file, a Google Sheet (`live.google`, read every 15 min; `live.sync.error` = a held change) or the product API (`ProductApiSettings.vue`), one at a time (`source`). An upload is a draft (check columns, rows to fix) → `/dashboard/sandbox?products=draft` tests it (`productData: "draft"`) → publish with the `draftId` shown. Contract: backend `documentation/api/products.md`.
- **scraperDesk** (`/api/clients/scraperdesk`, `settings:manage`) — `screens/dashboard/ScraperDeskPage.vue` under Data & integrations: key + Check (`/check`, saves nothing; show its `message` as is), raise SRs from chats, hand-overs become SRs (funnel), channels, on/off; `apiKey: ""` disconnects. The action it writes has `managedBy: "scraperdesk"` (`isDeskManaged()` in `utils/scraperDesk.js`): read only on the Actions pages (409 `managed`).
- **Branding** (`/api/clients/branding`, `settings:manage`) — `screens/dashboard/BrandingPage.vue` under Connect: logo, icon, favicon, colours, fonts, tab name and the company's sign-in page (`/login?org=<slug>`). `utils/branding.js` holds the active look per page (dashboard = the signed-in company or an unsaved preview; sign-in and join pages = that company; everything else = scraperAI) and applies it over `tokens.css` (one `<style>`, Vuetify's theme, favicon, title). `utils/brandColors.js` derives readable light and dark shades; `utils/brandFromLogo.js` works out colours, icon and dark logo from one upload, in the browser. So never hard-code the accent blue or a font name: use the tokens, `rgba(var(--accent-rgb), …)`, or `accentColor()` for charts. `AppLogo` shows the company's logo by itself. Contract: backend `documentation/api/branding.md`.
- **Guide copy** — all client-facing feature text (the Guide hub and the per-page help) lives in `src/content/featureGuides.js`. Update it when a feature's behaviour changes. A page declares its topic with `<ThingsToKnow feature="..." />`, which renders nothing in the page: the shell shows an "About this page" button in the top bar that opens the topic in a dialog (`components/layout/HelpPanel.vue`, store in `utils/pageHelp.js`).

The router's `meta.permission` check only guards routes. Screens hide buttons with `can(perms, key)` from `utils/knowledge.js`, after `loadMyPermissions()`.

### Icons

All icons are Lucide, registered as Vuetify icon aliases in `src/plugins/icons.js` and used by Lucide name: `<v-icon>$search</v-icon>`, `prepend-inner-icon="$search"`. To add one, import it from `lucide` and add it to `APP_ICONS`; an unregistered alias renders nothing. Never use `mdi-*` names: the Material Design Icons font is not loaded. Brand logos are vendored in `src/icons/brands.js`, and `.icon-spin` (in `App.vue`) spins an icon.

### Real-time chat

`ChatView.vue` connects directly to a hardcoded socket.io endpoint (`https://ai-api.on-track.in`, websocket transport) rather than going through the axios `apiClient` or the `VUE_APP_API_BASE_URL` env var. It authenticates with the dashboard JWT (`auth.token`), emits `joinRoom { chatId }` and `sendMessage { text }`, and listens for `previousMessages`, `message`, `typing`/`stopTyping`, `error_message` (permission/auth failures to show the user) and `connect_error`. The socket is created on demand and explicitly disconnected on teardown/`beforeDestroy`. This requires the backend's secure widget sessions to be deployed first.

### Notifications

Toasts use `vue-toastification` (registered globally in `main.js`, top-right, 3s timeout) for user-facing success/error messages — prefer this over native `alert()` for new code (existing auth/router code still uses `alert()` in a few places, e.g. `router/index.js`, `service/axios.js`).
