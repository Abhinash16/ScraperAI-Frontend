<template>
  <component
    :is="docked ? 'div' : 'VNavigationDrawer'"
    v-bind="docked ? {} : drawerProps"
    class="assistant"
    :class="{ 'assistant--docked': docked }"
    v-on="docked ? {} : { input: (v) => (panel.open = v) }"
  >
    <div class="assistant__wrap">
      <!-- Header -->
      <div class="assistant__head">
        <v-icon size="18" class="assistant__spark">$sparkles</v-icon>
        <div class="assistant__title text-truncate" :title="headerTitle">
          {{ view === "chat" && !title ? "AI" : headerTitle }}
        </div>
        <v-tooltip v-if="canSeeChanges" bottom>
          <template #activator="{ on, attrs }">
            <v-btn icon small v-bind="attrs" aria-label="Changes made by AI" v-on="on" @click="toggleChanges">
              <v-icon size="18">$list-checks</v-icon>
            </v-btn>
          </template>
          <span>Changes made by AI</span>
        </v-tooltip>
        <v-tooltip bottom>
          <template #activator="{ on, attrs }">
            <v-btn icon small v-bind="attrs" aria-label="Past conversations" v-on="on" @click="toggleList">
              <v-icon size="18">$history</v-icon>
            </v-btn>
          </template>
          <span>Past conversations</span>
        </v-tooltip>
        <v-tooltip bottom>
          <template #activator="{ on, attrs }">
            <v-btn icon small v-bind="attrs" aria-label="New conversation" :disabled="sending" v-on="on" @click="newConversation">
              <v-icon size="18">$plus</v-icon>
            </v-btn>
          </template>
          <span>New conversation</span>
        </v-tooltip>
        <v-btn icon small aria-label="Close AI" @click="panel.open = false">
          <v-icon size="18">$x</v-icon>
        </v-btn>
      </div>

      <!-- Changes log (settings:manage), everyone's -->
      <div v-if="view === 'changes'" class="assistant__body pa-4">
        <div class="text-caption grey--text mb-3">
          Everything applied from AI in your account, newest first, by anyone on your team.
        </div>
        <div v-if="changesLoading">
          <v-skeleton-loader v-for="n in 3" :key="n" type="list-item-two-line" />
        </div>
        <v-alert v-else-if="changesError" type="error" text dense rounded="lg">{{ changesError }}</v-alert>
        <div v-else-if="!changes.length" class="text-center text-body-2 grey--text py-6">
          The AI hasn't changed anything yet.
        </div>
        <ProposalCard
          v-for="p in changes"
          v-else
          :key="p.id"
          :proposal="p"
          :can-act="false"
          :applied-by="p.appliedBy || ''"
          class="mb-2"
        />
      </div>

      <!-- Past conversations -->
      <div v-else-if="view === 'list'" class="assistant__body">
        <div v-if="listLoading" class="pa-4">
          <v-skeleton-loader v-for="n in 4" :key="n" type="list-item-two-line" />
        </div>
        <v-alert v-else-if="listError" type="error" text dense rounded="lg" class="ma-4">{{ listError }}</v-alert>
        <div v-else-if="!conversations.length" class="pa-6 text-center text-body-2 grey--text">
          No conversations yet. They're kept for 30 days after the last message.
        </div>
        <v-list v-else dense class="py-0">
          <v-list-item v-for="c in conversations" :key="c.id" @click="openConversation(c.id)">
            <v-list-item-content>
              <v-list-item-title class="font-weight-bold">{{ c.title || "New conversation" }}</v-list-item-title>
              <v-list-item-subtitle>{{ formatDate(c.updatedAt || c.createdAt) }}</v-list-item-subtitle>
            </v-list-item-content>
            <v-list-item-action>
              <v-btn
                icon
                small
                aria-label="Delete conversation"
                :loading="deleting === c.id"
                @click.stop="pendingDelete = c"
              >
                <v-icon size="16" color="grey">$x</v-icon>
              </v-btn>
            </v-list-item-action>
          </v-list-item>
        </v-list>
      </div>

      <!-- Chat -->
      <template v-else>
        <div ref="scroller" class="assistant__body pa-4">
          <div v-if="chatLoading" class="pa-2">
            <v-skeleton-loader v-for="n in 3" :key="n" type="list-item-two-line" />
          </div>
          <v-alert v-else-if="chatError" type="error" text dense rounded="lg">{{ chatError }}</v-alert>

          <div v-else-if="!messages.length" class="assistant__empty">
            <span class="assistant__orb" aria-hidden="true" />
            <h2 class="assistant__hello">What's on your mind?</h2>
            <p class="assistant__intro">
              Ask about your account in your own words: settings, knowledge, chats and numbers.
              It can suggest changes too; nothing changes until you click Apply.
            </p>
            <div class="starters">
              <button
                v-for="s in STARTERS"
                :key="s.text"
                type="button"
                class="starter"
                @click="useStarter(s)"
              >
                {{ s.label || s.text }}
              </button>
            </div>
          </div>

          <template v-else>
            <div
              v-for="(m, i) in messages"
              :key="i"
              class="d-flex mb-3"
              :class="m.role === 'user' ? 'justify-end' : m.role === 'event' ? 'justify-center' : 'justify-start'"
            >
              <div v-if="m.role === 'event'" class="event text-caption grey--text">{{ m.text }}</div>
              <div v-else-if="m.role === 'user'" class="bubble bubble--user">{{ m.text }}</div>
              <div v-else-if="m.role === 'error'" class="bubble bubble--error">
                <v-icon size="14" color="error" class="mr-1">$circle-alert</v-icon>{{ m.text }}
              </div>
              <div v-else class="bubble-col">
                <div class="bubble bubble--bot">
                  <template v-for="(b, j) in replyBlocks(m.text)">
                    <p v-if="b.type === 'p'" :key="j">{{ b.lines.join("\n") }}</p>
                    <component :is="b.type" v-else :key="j">
                      <li v-for="(line, k) in b.lines" :key="k">{{ line }}</li>
                    </component>
                  </template>
                </div>
                <div v-if="m.steps && m.steps.length" class="text-caption grey--text mt-1 px-1">
                  {{ m.steps.map((s) => s.label).join(" · ") }}
                </div>
                <ProposalCard
                  v-for="(p, j) in m.proposals || []"
                  :key="p.id"
                  :proposal="p"
                  @update="replaceProposal(m, j, $event)"
                />
              </div>
            </div>

            <div v-if="sending" class="d-flex justify-start mb-3">
              <div class="bubble bubble--bot grey--text">
                <v-icon size="14" class="icon-spin mr-1">$loader-circle</v-icon>Thinking…
              </div>
            </div>
          </template>
        </div>

        <form class="composer" @submit.prevent="send()">
          <v-textarea
            ref="input"
            v-model="draft"
            solo
            flat
            hide-details
            auto-grow
            rows="2"
            row-height="20"
            maxlength="2000"
            placeholder="Ask AI about your account…"
            aria-label="Ask AI about your account…"
            :disabled="chatLoading"
            class="composer__input"
            @keydown.enter.exact.prevent="send()"
          />
          <button
            type="submit"
            class="composer__send"
            aria-label="Send"
            :disabled="sending || chatLoading || !draft.trim()"
          >
            <v-icon size="16">$arrow-up</v-icon>
          </button>
        </form>
      </template>
    </div>
    <ConfirmDialog
      :value="!!pendingDelete"
      title="Delete this conversation?"
      text="It's removed from your past conversations. This can't be undone."
      confirm-label="Delete"
      icon="$trash-2"
      @input="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </component>
</template>

<script>
import { VNavigationDrawer } from "vuetify/lib";
import { apiError, can, formatDate } from "@/utils/knowledge";
import ProposalCard from "./ProposalCard.vue";
import ConfirmDialog from "@/components/team/ConfirmDialog.vue";
import {
  STARTERS,
  ask,
  assistantPanel,
  deleteConversation,
  getConversation,
  listAssistantChanges,
  listConversations,
  replyBlocks,
  startConversation,
} from "@/utils/assistant";

// Right-side chat with the dashboard assistant; changes come as proposals to apply
export default {
  name: "AssistantPanel",

  components: { ProposalCard, VNavigationDrawer, ConfirmDialog },

  props: {
    perms: { type: Array, default: () => [] },
    // Desktop: a card beside the page (AppShell) instead of a drawer over it
    docked: Boolean,
  },

  data: () => ({
    panel: assistantPanel,
    STARTERS,
    view: "chat",
    // Null until the first question creates the conversation
    sessionId: null,
    title: "",
    messages: [],
    draft: "",
    sending: false,
    chatLoading: false,
    chatError: "",
    conversations: [],
    listLoading: false,
    listError: "",
    deleting: null,
    // Conversation waiting for the delete confirmation
    pendingDelete: null,
    changes: [],
    changesLoading: false,
    changesError: "",
  }),

  computed: {
    drawerProps() {
      return {
        value: this.panel.open,
        app: true,
        right: true,
        temporary: true,
        width: this.$vuetify.breakpoint.xsOnly ? "100%" : 440,
      };
    },

    canSeeChanges() {
      return can(this.perms, "settings:manage");
    },

    headerTitle() {
      if (this.view === "list") return "Your conversations";
      if (this.view === "changes") return "Changes made";
      return this.title || "New conversation";
    },
  },

  watch: {
    // openAssistant("question") starts a fresh conversation with it
    "panel.askId"() {
      if (this.panel.ask && !this.sending) {
        this.newConversation();
        this.send(this.panel.ask);
      }
      this.panel.ask = "";
    },
  },

  methods: {
    formatDate,
    replyBlocks,

    newConversation() {
      if (this.sending) return;
      this.view = "chat";
      this.sessionId = null;
      this.title = "";
      this.messages = [];
      this.chatError = "";
      this.draft = "";
      this.focusInput();
    },

    toggleChanges() {
      if (this.view === "changes") {
        this.view = "chat";
        return;
      }
      this.view = "changes";
      this.loadChanges();
    },

    async loadChanges() {
      this.changesLoading = true;
      this.changesError = "";
      try {
        this.changes = await listAssistantChanges();
      } catch (err) {
        this.changesError = apiError(err, "Couldn't load the changes.");
      } finally {
        this.changesLoading = false;
      }
    },

    replaceProposal(message, index, next) {
      this.$set(message.proposals, index, next);
    },

    toggleList() {
      if (this.view === "list") {
        this.view = "chat";
        return;
      }
      this.view = "list";
      this.loadList();
    },

    async loadList() {
      this.listLoading = true;
      this.listError = "";
      try {
        this.conversations = await listConversations();
      } catch (err) {
        this.listError = apiError(err, "Couldn't load your conversations.");
      } finally {
        this.listLoading = false;
      }
    },

    async openConversation(id) {
      if (this.sending) return;
      this.view = "chat";
      this.sessionId = id;
      this.messages = [];
      this.chatError = "";
      this.chatLoading = true;
      try {
        const c = await getConversation(id);
        this.title = c.title || "";
        this.messages = c.messages || [];
        this.scrollDown();
      } catch (err) {
        this.chatError = apiError(err, "Couldn't open this conversation.");
      } finally {
        this.chatLoading = false;
      }
    },

    confirmDelete() {
      const c = this.pendingDelete;
      this.pendingDelete = null;
      if (c) this.remove(c);
    },

    async remove(c) {
      this.deleting = c.id;
      try {
        await deleteConversation(c.id);
        this.conversations = this.conversations.filter((x) => x.id !== c.id);
        if (this.sessionId === c.id) this.newConversation();
        this.view = "list";
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't delete this conversation."));
      } finally {
        this.deleting = null;
      }
    },

    useStarter(s) {
      if (s.send) {
        this.send(s.text);
      } else {
        this.draft = s.text;
        this.focusInput();
      }
    },

    async send(textArg) {
      const text = (textArg ?? this.draft).trim();
      if (!text || this.sending) return;
      this.sending = true;
      this.chatError = "";
      if (textArg === undefined) this.draft = "";
      this.messages.push({ role: "user", text, at: new Date().toISOString() });
      if (!this.title) this.title = text.slice(0, 60);
      this.scrollDown();
      try {
        if (!this.sessionId) this.sessionId = (await startConversation()).id;
        const { reply, steps, proposals } = await ask(this.sessionId, text);
        this.messages.push({
          role: "assistant",
          text: reply,
          steps: steps || [],
          proposals: proposals || [],
          at: new Date().toISOString(),
        });
      } catch (err) {
        const fallback =
          err?.code === "ECONNABORTED"
            ? "No answer within a minute. Try again, or ask a shorter question."
            : "The AI couldn't answer. Try again.";
        this.messages.push({ role: "error", text: apiError(err, fallback) });
      } finally {
        this.sending = false;
        this.scrollDown();
        this.focusInput();
      }
    },

    scrollDown() {
      this.$nextTick(() => {
        const el = this.$refs.scroller;
        if (el) el.scrollTop = el.scrollHeight;
      });
    },

    focusInput() {
      this.$nextTick(() => this.$refs.input?.focus());
    },
  },
};
</script>

<style scoped>
.assistant {
  background-color: var(--surface) !important;
}

.assistant--docked {
  height: 100%;
}

.assistant__wrap {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.assistant__head {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 4px;
  min-height: 64px;
  padding: 0 12px 0 20px;
}

.assistant__spark {
  margin-right: 8px;
  color: var(--text) !important;
}

.assistant__title {
  flex: 1;
  min-width: 0;
  font-size: 17px;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: var(--text);
}

.assistant__body {
  flex: 1 1 auto;
  overflow-y: auto;
}

/* Empty chat: greeting and suggestions, pushed toward the composer */
.assistant__empty {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 100%;
  padding: 8px 8px 16px;
}

.assistant__orb {
  width: 56px;
  height: 56px;
  margin-bottom: 20px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--ds-primary) 0%, var(--accent-mid) 55%, var(--ds-sky-haze) 100%);
  box-shadow: 0 8px 24px rgba(var(--accent-rgb), 0.25);
}

.assistant__hello {
  margin: 0 0 8px;
  font-family: var(--font-display);
  font-size: 26px;
  line-height: 34px;
  font-weight: 400;
  letter-spacing: -0.01em;
  color: var(--heading);
}

.assistant__intro {
  margin: 0 0 16px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--text-3);
}

.starters {
  display: flex;
  flex-direction: column;
}

.starter {
  padding: 14px 0;
  border-bottom: 1px solid var(--border);
  color: var(--text-2);
  font-size: 15px;
  text-align: left;
  transition: color var(--duration) var(--ease);
}

.starter:last-child {
  border-bottom: 0;
}

.starter:hover {
  color: var(--text);
}

.starter:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 4px;
}

/* Composer: one rounded box, round send button in its corner */
.composer {
  position: relative;
  flex-shrink: 0;
  margin: 8px 12px 12px;
  padding: 4px 52px 8px 4px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  background-color: var(--surface);
  transition: border-color var(--duration) var(--ease), box-shadow var(--duration) var(--ease);
}

.composer:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-ring);
}

.composer ::v-deep .v-input__slot {
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}

.composer ::v-deep textarea {
  font-size: 15px;
}

.composer__send {
  position: absolute;
  right: 10px;
  bottom: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: var(--accent-fill);
  color: var(--accent-contrast);
  transition: opacity var(--duration) var(--ease), background-color var(--duration) var(--ease);
}

.composer__send .v-icon {
  color: inherit !important;
}

.composer__send:disabled {
  background-color: var(--text-3);
  opacity: 0.6;
  cursor: default;
}

.composer__send:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.min-w-0 {
  min-width: 0;
}

.bubble-col {
  max-width: 88%;
}

.bubble {
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
}

.bubble--user {
  max-width: 85%;
  background-color: var(--accent-fill);
  color: var(--accent-contrast);
  border-bottom-right-radius: 4px;
}

.bubble--bot {
  background-color: var(--surface-2);
  border-bottom-left-radius: 4px;
}

.bubble--error {
  max-width: 88%;
  background-color: rgba(244, 67, 54, 0.08);
  color: var(--v-error-base);
}

.event {
  max-width: 90%;
  text-align: center;
}

.bubble--bot p {
  margin: 0 0 6px;
}

.bubble--bot ul,
.bubble--bot ol {
  margin: 0 0 6px;
  padding-left: 20px;
  white-space: normal;
}

.bubble--bot > :last-child {
  margin-bottom: 0;
}
</style>
