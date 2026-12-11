<template>
  <div class="inbox-page">
    <!-- HEADER -->
    <PageHeader title="Conversations">
      <template #subtitle>
        <template v-if="total"
          >{{ total.toLocaleString() }} conversation{{ total === 1 ? "" : "s" }}</template
        >
        <template v-else>Chats from your website widget, WhatsApp, calls and email</template>
      </template>
      <v-btn outlined small :loading="loading" @click="fetchChats(false)">
        <v-icon left size="14">$refresh-cw</v-icon>
        Refresh
      </v-btn>
    </PageHeader>

    <ThingsToKnow feature="chats" />

    <div class="inbox">
      <!-- LEFT: filters + list -->
      <section class="inbox__side" aria-label="Conversations">
        <div class="inbox__filters">
          <div class="seg" role="radiogroup" aria-label="Status">
            <button
              v-for="s in STATUS_OPTIONS"
              :key="s.value"
              type="button"
              role="radio"
              :aria-checked="String(selectedTicketStatus === s.value)"
              class="seg__btn"
              :class="{ 'seg__btn--on': selectedTicketStatus === s.value }"
              @click="setStatus(s.value)"
            >
              {{ s.label }}
            </button>
          </div>

          <div class="chips" role="radiogroup" aria-label="Channel">
            <button
              v-for="c in CHANNEL_OPTIONS"
              :key="c.value"
              type="button"
              role="radio"
              :aria-checked="String(selectedPlatform === c.value)"
              class="chip"
              :class="{ 'chip--on': selectedPlatform === c.value }"
              @click="setPlatform(c.value)"
            >
              <v-icon v-if="c.icon" size="14" :color="selectedPlatform === c.value ? undefined : c.color">
                {{ c.icon }}
              </v-icon>
              {{ c.label }}
            </button>
          </div>
        </div>

        <div class="inbox__listhead">
          <span class="text-truncate">{{ listTitle }}</span>
          <button v-if="filtersActive" type="button" class="inbox__clear" @click="clearFilters">
            Clear
          </button>
        </div>

        <v-sheet ref="chatScroll" class="inbox__list" color="transparent">
          <!-- Loading -->
          <div v-if="loading" class="px-2 py-1">
            <v-skeleton-loader
              v-for="n in 7"
              :key="n"
              type="list-item-avatar-two-line"
            />
          </div>

          <!-- Empty -->
          <EmptyState
            v-else-if="chats.length === 0"
            icon="$message-circle-x"
            title="No conversations found"
            :text="
              filtersActive
                ? 'Nothing matches these filters. Try a different status or channel.'
                : 'When customers message your bot, their chats show up here.'
            "
          >
            <v-btn v-if="filtersActive" outlined small @click="clearFilters">Clear filters</v-btn>
          </EmptyState>

          <!-- List -->
          <div v-else role="list">
            <button
              v-for="chat in chats"
              :key="chat.chatId"
              type="button"
              role="listitem"
              class="conv"
              :class="{ 'conv--on': selectedChatId === chat.chatId }"
              :aria-current="selectedChatId === chat.chatId ? 'true' : null"
              @click="viewChat(chat)"
            >
              <span class="conv__avatar" :class="`${platformInfo(chat.platform).color.split(' ')[0]} lighten-5`">
                <v-icon size="18" :color="platformInfo(chat.platform).color">
                  {{ platformInfo(chat.platform).icon }}
                </v-icon>
              </span>

              <span class="conv__body">
                <span class="conv__top">
                  <span class="conv__title text-truncate">{{ chatTitle(chat) }}</span>
                  <span
                    v-if="lastActivity(chat)"
                    class="conv__time"
                    :title="exactTime(lastActivity(chat))"
                    >{{ relativeTime(lastActivity(chat)) }}</span
                  >
                </span>

                <!-- Email: the customer's address and the thread's subject -->
                <span
                  v-if="chat.platform === 'email' && emailSubtitle(chat)"
                  class="conv__sub text-truncate"
                  :title="emailSubtitle(chat)"
                  >{{ emailSubtitle(chat) }}</span
                >

                <span class="conv__meta">
                  <span
                    v-if="chat.ticketStatus"
                    class="pill"
                    :class="chat.ticketStatus === 'resolved' ? 'pill--good' : 'pill--warn'"
                  >
                    {{ chat.ticketStatus === "resolved" ? "Resolved" : "Open" }}
                  </span>
                  <span class="pill" :class="chat.aiEnabled ? 'pill--muted' : 'pill--off'">
                    <v-icon size="12">$bot</v-icon>
                    {{ chat.aiEnabled ? "AI on" : "AI off" }}
                  </span>
                  <!-- Opened with a pk_test_ key (no webhooks, not learned
                       from, not in reports), or a call from a test link -->
                  <span
                    v-if="chat.test"
                    class="pill pill--warn"
                    :title="
                      chat.platform === 'voice'
                        ? 'A test call from a test link: no real payment links or requests'
                        : 'Opened with a test key: no webhooks, nothing learned, not in reports'
                    "
                    >Test</span
                  >
                  <span v-if="isVerified(chat)" class="pill pill--good" title="Phone number verified on WhatsApp">
                    <v-icon size="12">$check</v-icon>
                    Verified
                  </span>
                  <span class="conv__state" :title="`Chat ${chat.status || 'unknown'}`">
                    <span class="dot" :class="getStatusColor(chat.status)" />
                    {{ chat.status || "unknown" }}
                  </span>
                </span>
              </span>
            </button>
          </div>

          <!-- Paging -->
          <div v-if="loadingMore" class="d-flex justify-center py-3">
            <v-progress-circular indeterminate size="20" width="2" color="primary" />
          </div>
          <div
            v-else-if="!loading && !hasMore && chats.length"
            class="text-center muted py-4"
          >
            You've reached the end of the list
          </div>
        </v-sheet>
      </section>

      <!-- RIGHT: the open conversation (desktop) -->
      <section class="inbox__main hidden-sm-and-down" aria-label="Conversation">
        <chat-view
          v-if="selectedChatId"
          :chatId="selectedChatId"
          :key="selectedChatId"
          :aiEnabled="aiEnabled"
          @statusUpdated="fetchChats"
          @open-chat="openChatById"
        />
        <EmptyState
          v-else
          class="inbox__empty"
          icon="$messages-square"
          title="Select a conversation"
          text="Pick a chat on the left to read the messages, reply or switch the AI off."
        />
      </section>
    </div>

    <!-- CHAT VIEW (mobile) -->
    <v-dialog
      v-model="chatViewBottomSheet"
      fullscreen
      hide-overlay
      scrollable
      transition="dialog-bottom-transition"
    >
      <v-card tile class="inbox-sheet">
        <div class="inbox-sheet__bar">
          <v-btn icon aria-label="Back to conversations" @click="chatViewBottomSheet = false">
            <v-icon size="20">$arrow-left</v-icon>
          </v-btn>
          <span class="inbox-sheet__title">Conversations</span>
        </div>
        <v-card-text class="inbox-sheet__body">
          <chat-view
            v-if="selectedChatId"
            :chatId="selectedChatId"
            :key="'mobile-' + selectedChatId"
            :aiEnabled="aiEnabled"
            @statusUpdated="fetchChats"
            @open-chat="openChatById"
          />
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- Error Snackbar -->
    <v-snackbar v-model="snackbar" color="error" top right>
      {{ errorMessage }}
      <template v-slot:action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snackbar = false"> Close </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script>
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import apiClient from "@/service/axios";
import ChatView from "../../screens/dashboard/ChatView.vue";
import { verifiedIdentity } from "@/utils/identity";

export default {
  components: {
    ThingsToKnow,
    ChatView,
    PageHeader,
    EmptyState,
  },
  data: () => ({
    chats: [],
    loading: false,
    snackbar: false,
    errorMessage: "",
    selectedChatId: null,
    chatViewBottomSheet: false,
    aiEnabled: false, // New flag to track if AI is enabled for the selected chat
    selectedTicketStatus: "",
    page: 1,
    limit: 10,
    total: 0,
    hasMore: true,
    selectedPlatform: "",
    loadingMore: false,
    STATUS_OPTIONS: [
      { value: "", label: "All" },
      { value: "open", label: "Open" },
      { value: "resolved", label: "Resolved" },
    ],
    CHANNEL_OPTIONS: [
      { value: "", label: "All" },
      { value: "whatsapp", label: "WhatsApp", icon: "$whatsapp", color: "green" },
      { value: "webchat", label: "Website", icon: "$globe", color: "blue" },
      { value: "voice", label: "Calls", icon: "$phone", color: "deep-purple" },
      { value: "email", label: "Email", icon: "$mail", color: "orange darken-2" },
    ],
  }),

  computed: {
    filtersActive() {
      return !!(this.selectedTicketStatus || this.selectedPlatform);
    },

    listTitle() {
      const status =
        { open: "Open", resolved: "Resolved" }[this.selectedTicketStatus] ||
        "All";
      const channel =
        {
          whatsapp: " · WhatsApp",
          webchat: " · Website",
          voice: " · Calls",
          email: " · Email",
        }[
          this.selectedPlatform
        ] || "";
      return `${status} conversations${channel}`;
    },
  },

  created() {
    this.fetchChats();
  },

  mounted() {
    this.$nextTick(() => {
      const container = this.$refs.chatScroll?.$el; // ✅ FIX

      if (container) {
        container.addEventListener("scroll", this.handleScroll);
      }
    });
  },

  beforeDestroy() {
    const container = this.$refs.chatScroll?.$el; // ✅ FIX

    if (container) {
      container.removeEventListener("scroll", this.handleScroll);
    }
  },

  methods: {
    async fetchChats(loadMore = false) {
      if (this.loading || this.loadingMore) return;

      if (!loadMore) {
        this.page = 1;
        this.chats = [];
        this.hasMore = true;
      }

      loadMore ? (this.loadingMore = true) : (this.loading = true);

      try {
        let url = `/chats?page=${this.page}&limit=${this.limit}`;

        if (this.selectedTicketStatus) {
          url += `&ticketStatus=${this.selectedTicketStatus}`;
        }

        // ✅ platform filter
        if (this.selectedPlatform) {
          url += `&platform=${this.selectedPlatform}`;
        }

        const { data } = await apiClient.get(url);

        const newChats = data.data || [];
        const total = data.pagination?.total || 0;

        const existingIds = new Set(this.chats.map((c) => c.chatId));
        const filteredNewChats = newChats.filter(
          (c) => !existingIds.has(c.chatId),
        );

        this.chats = loadMore
          ? [...this.chats, ...filteredNewChats]
          : filteredNewChats;

        this.total = total;
        this.hasMore = this.chats.length < total;

        if (newChats.length) {
          this.page++;
        }
      } catch (error) {
        this.errorMessage =
          error.response?.data?.message || "Error fetching chats.";
        this.snackbar = true;
      } finally {
        this.loading = false;
        this.loadingMore = false;
      }
    },

    loadMoreChats() {
      if (!this.hasMore || this.loadingMore) return;
      this.fetchChats(true);
    },

    handleScroll() {
      const container = this.$refs.chatScroll?.$el; // ✅ FIX

      if (!container || this.loading || this.loadingMore || !this.hasMore)
        return;

      const threshold = 100;

      if (
        container.scrollTop + container.clientHeight >=
        container.scrollHeight - threshold
      ) {
        this.fetchChats(true);
      }
    },
    isVerified(chat) {
      return !!verifiedIdentity(chat);
    },

    // From a chat's "WhatsApp chat" link (the verified customer's WhatsApp chat)
    openChatById(chatId) {
      const chat = this.chats.find((c) => c.chatId === chatId);
      this.selectedChatId = chatId;
      this.aiEnabled = chat ? chat.aiEnabled : false;
    },

    viewChat(chat) {
      // this.$router.push("/dashboard/chat/" + chat.chatId);
      this.selectedChatId = chat.chatId;
      this.aiEnabled = chat.aiEnabled; // Set the AI enabled flag

      // If mobile → open bottom sheet
      if (this.$vuetify.breakpoint.smAndDown) {
        this.chatViewBottomSheet = true;
      }
    },

    getStatusColor(status) {
      const colors = {
        active: "success",
        completed: "primary",
        disconnected: "error",
      };
      return colors[status] || "grey";
    },

    platformInfo(platform) {
      // "voice" chats are stored phone calls (chatId call_<number>), read only
      if (platform === "voice") return { icon: "$phone", color: "deep-purple" };
      if (platform === "email") return { icon: "$mail", color: "orange darken-2" };
      return platform === "whatsapp"
        ? { icon: "$whatsapp", color: "green" }
        : { icon: "$globe", color: "blue" };
    },

    // Email chats show the customer's name (or address) instead of the chat id
    chatTitle(chat) {
      if (chat.platform === "email")
        return chat.emailName || chat.email || chat.chatId;
      return chat.chatId;
    },

    emailSubtitle(chat) {
      const subject = chat.emailThread?.subject;
      const address = chat.emailName && chat.email ? chat.email : "";
      return [address, subject].filter(Boolean).join(" · ");
    },

    // Filter clicks: same requests as the old toggles
    setStatus(value) {
      if (value === this.selectedTicketStatus) return;
      this.selectedTicketStatus = value;
      this.fetchChats(false);
    },

    setPlatform(value) {
      if (value === this.selectedPlatform) return;
      this.selectedPlatform = value;
      this.fetchChats(false);
    },

    clearFilters() {
      this.selectedTicketStatus = "";
      this.selectedPlatform = "";
      this.fetchChats(false);
    },

    lastActivity(chat) {
      return chat.updatedAt || chat.lastMessageAt || chat.createdAt || null;
    },

    relativeTime(value) {
      const diff = Date.now() - new Date(value).getTime();
      if (Number.isNaN(diff)) return "";
      const min = Math.floor(diff / 60000);
      if (min < 1) return "Just now";
      if (min < 60) return `${min}m ago`;
      const hrs = Math.floor(min / 60);
      if (hrs < 24) return `${hrs}h ago`;
      const days = Math.floor(hrs / 24);
      if (days < 7) return `${days}d ago`;
      return new Date(value).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
      });
    },

    exactTime(value) {
      return (
        new Date(value).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "short",
        }) + " IST"
      );
    },
  },
};
</script>

<style scoped>
/* Inbox: one card, list | conversation, each scrolling on its own.
   On desktop it fills the space under the header. */
.inbox {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background-color: var(--surface);
}

@media (min-width: 960px) {
  .inbox {
    height: calc(100vh - 232px);
    min-height: 480px;
  }
}

/* Desktop (fixed cards): the page fills the card under the top bar exactly
   (6px gaps x2 + 2px border + 64px bar + 24px padding top and bottom) and
   the inbox stretches to the bottom */
@media (min-width: 1024px) {
  .inbox-page {
    display: flex;
    flex-direction: column;
    height: calc(100vh - 126px);
    min-height: 520px;
  }
  .inbox {
    flex: 1 1 auto;
    height: auto;
    min-height: 0;
  }
}

@media (max-width: 959px) {
  .inbox {
    grid-template-columns: minmax(0, 1fr);
  }
}

/* Left pane */
.inbox__side {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border-right: 1px solid var(--border);
}

.inbox__filters {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 14px 10px;
  border-bottom: 1px solid var(--border);
}

.seg {
  display: flex;
  padding: 3px;
  border-radius: var(--radius-pill);
  background-color: var(--surface-2);
}

.seg__btn {
  flex: 1;
  min-height: 32px;
  border-radius: var(--radius-pill);
  color: var(--text-3);
  font-size: 13px;
  font-weight: 500;
  transition: background-color var(--duration) var(--ease), color var(--duration) var(--ease);
}

.seg__btn:hover {
  color: var(--text);
}

.seg__btn--on {
  background-color: var(--surface);
  color: var(--text);
  box-shadow: 0 1px 2px rgba(24, 24, 27, 0.08);
}

.chips {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}

.chips::-webkit-scrollbar {
  display: none;
}

.chip {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 0 11px;
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  color: var(--text-2);
  font-size: 13px;
  white-space: nowrap;
  transition: background-color var(--duration) var(--ease), border-color var(--duration) var(--ease);
}

.chip:hover {
  border-color: var(--border-strong);
}

.chip--on,
.chip--on:hover {
  border-color: var(--accent-fill);
  background-color: var(--accent-fill);
  color: var(--accent-contrast);
}

.chip--on .v-icon {
  color: inherit !important;
}

.seg__btn:focus-visible,
.chip:focus-visible,
.conv:focus-visible,
.inbox__clear:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.inbox__listhead {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px 6px;
  color: var(--text-3);
  font-size: 13px;
}

.inbox__clear {
  margin-left: auto;
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.inbox__list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 0 8px 8px;
}

/* Phones and tablets: the page fills the screen under the top bar
   (64px bar + 16px padding top and bottom), the list takes the rest */
@media (max-width: 1023px) {
  .inbox-page {
    display: flex;
    flex-direction: column;
    height: calc(100vh - 96px);
    height: calc(100dvh - 96px);
    min-height: 420px;
  }
  .inbox {
    flex: 1 1 auto;
    height: auto;
    min-height: 0;
  }
}

@media (max-width: 959px) {
  .inbox__side {
    border-right: 0;
  }
}

@media (max-width: 599px) {
  .inbox {
    margin: 0 -4px;
  }
  .inbox__filters {
    padding: 12px 10px 10px;
  }
  .inbox__list {
    padding: 0 4px 8px;
  }
  .conv {
    padding: 10px 8px;
  }
}

/* Conversation rows */
.conv {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  margin: 0 0 2px;
  padding: 10px;
  border-radius: 12px;
  text-align: left;
  color: var(--text);
  transition: background-color var(--duration) var(--ease);
}

.conv:hover {
  background-color: var(--hover);
}

.conv--on,
.conv--on:hover {
  background-color: var(--surface-2);
}

.conv__avatar {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
}

.conv__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.conv__top {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.conv__title {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.conv__time {
  flex-shrink: 0;
  color: var(--text-3);
  font-size: 12px;
}

.conv__sub {
  color: var(--text-2);
  font-size: 13px;
}

.conv__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
  margin-top: 2px;
}

.conv__state {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: auto;
  color: var(--text-3);
  font-size: 12px;
  text-transform: capitalize;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 8px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
}

.pill .v-icon {
  color: inherit !important;
}

.pill--good {
  background-color: var(--success-soft);
  color: var(--success-text);
}

.pill--warn {
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.pill--muted {
  background-color: var(--surface-2);
  color: var(--text-2);
}

.pill--off {
  background-color: var(--error-soft);
  color: var(--error-text);
}

/* Right pane: the conversation fills it, without its own card frame */
.inbox__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.inbox__empty {
  flex: 1;
  justify-content: center;
}

.inbox__main ::v-deep .chat-view,
.inbox__main ::v-deep .chat-view > .row,
.inbox__main ::v-deep .chat-view > .row > .col,
.inbox-sheet__body ::v-deep .chat-view,
.inbox-sheet__body ::v-deep .chat-view > .row,
.inbox-sheet__body ::v-deep .chat-view > .row > .col {
  height: 100%;
  min-height: 0;
  margin: 0;
  padding: 0;
}

/* Stronger than the global card border rule (app.css), so the chat has
   no frame of its own inside the inbox card */
.inbox .inbox__main ::v-deep .v-card.v-sheet.chat-view__card,
.inbox-sheet__body ::v-deep .v-card.v-sheet.chat-view__card {
  display: flex;
  flex-direction: column;
  height: 100%;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}

.inbox__main ::v-deep .chat-view__card > *,
.inbox-sheet__body ::v-deep .chat-view__card > * {
  flex-shrink: 0;
}

.inbox__main ::v-deep .chat-view__card > .chat-view__messages,
.inbox-sheet__body ::v-deep .chat-view__card > .chat-view__messages {
  flex: 1 1 auto;
  height: auto !important;
  min-height: 160px;
}

/* Phone chat sheet: a slim bar, then the chat fills the screen */
.inbox-sheet {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.inbox-sheet__bar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 4px;
  min-height: 52px;
  padding: 4px 8px;
  border-bottom: 1px solid var(--border);
}

.inbox-sheet__title {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-2);
}

.v-card__text.inbox-sheet__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
  padding: 0 !important;
  overflow: hidden !important;
}
</style>

<style>
/* Inbox only: bottom padding equal to the top, so the inbox reaches the bottom */
@media (min-width: 1024px) {
  .app-content:has(.inbox-page) {
    padding-bottom: 24px !important;
  }
}
@media (max-width: 1023px) {
  .app-content:has(.inbox-page) {
    padding-bottom: 16px !important;
  }
}
</style>
