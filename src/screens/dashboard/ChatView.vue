<template>
  <div class="chat-view" :class="{ 'chat-view--page': isPage }">
    <v-row justify="center">
      <v-col cols="12">
        <v-card class="chat-view__card rounded-lg" outlined elevation="0">
          <!-- HEADER: who it is and the main actions on one line, the
               chat's state on a slim second line -->
          <header class="cv-head">
            <div class="cv-head__row">
              <span class="cv-head__avatar" :class="headerIcon.bg" :title="headerIcon.title">
                <v-icon :color="headerIcon.color" size="18">{{ headerIcon.icon }}</v-icon>
              </span>

              <div class="cv-head__who">
                <div class="cv-head__name-row">
                  <span class="cv-head__name" :title="chatId">{{ headerTitle }}</span>
                  <span
                    v-if="!loading && ticketStatus"
                    class="cv-tag"
                    :class="ticketStatus === 'resolved' ? 'cv-tag--good' : 'cv-tag--warn'"
                    @click="testSound"
                  >
                    {{ ticketStatus === "resolved" ? "Resolved" : "Open" }}
                  </span>
                </div>
                <div class="cv-head__sub">
                  <template v-if="identity">
                    <span class="cv-head__verified">
                      <v-icon size="13">$circle-check</v-icon>
                      Verified {{ formatPhone(identity.phone) }}
                    </span>
                    <a
                      v-if="identity.whatsappChatId"
                      href="#"
                      class="cv-head__link"
                      :title="`Open ${formatPhone(identity.phone)}'s WhatsApp chat`"
                      @click.prevent="openWhatsappChat"
                    >
                      WhatsApp chat
                    </a>
                    <span v-if="identity.whatsappConsent">OK to contact on WhatsApp</span>
                  </template>
                  <template v-else-if="isEmail">
                    <span v-if="emailInfo.name && emailInfo.address">{{ emailInfo.address }}</span>
                    <span v-if="emailInfo.subject" class="cv-head__subject" :title="emailInfo.subject">
                      {{ emailInfo.subject }}
                    </span>
                    <span v-if="!emailInfo.subject && !(emailInfo.name && emailInfo.address)">Email</span>
                  </template>
                  <span v-else>{{ channelLabel }}</span>
                </div>
              </div>

              <div class="cv-head__actions">
                <v-tooltip bottom>
                  <template #activator="{ on, attrs }">
                    <button
                      type="button"
                      class="cv-icon-btn"
                      :class="{ 'cv-icon-btn--on': showConversations }"
                      :aria-label="`Earlier conversations (${conversations.length})`"
                      :aria-pressed="String(showConversations)"
                      v-bind="attrs"
                      v-on="on"
                      @click="showConversations = !showConversations"
                    >
                      <v-icon size="18">$history</v-icon>
                      <span v-if="conversations.length" class="cv-icon-btn__count">{{ conversations.length }}</span>
                    </button>
                  </template>
                  Earlier conversations
                </v-tooltip>

                <v-tooltip v-if="canLookUpCustomer" bottom>
                  <template #activator="{ on, attrs }">
                    <button
                      type="button"
                      class="cv-icon-btn"
                      :class="{ 'cv-icon-btn--on': showCustomer }"
                      aria-label="Customer details"
                      :aria-pressed="String(showCustomer)"
                      v-bind="attrs"
                      v-on="on"
                      @click="showCustomer = !showCustomer"
                    >
                      <v-icon size="18">$user-search</v-icon>
                    </button>
                  </template>
                  Customer details from your customer API
                </v-tooltip>

                <!-- The main action: resolve an open chat or reopen it -->
                <v-btn
                  v-if="!loading && ticketStatus"
                  small
                  depressed
                  :outlined="ticketStatus === 'resolved'"
                  :color="ticketStatus === 'resolved' ? undefined : 'primary'"
                  class="cv-head__resolve"
                  :icon="$vuetify.breakpoint.xsOnly"
                  :aria-label="ticketStatus === 'resolved' ? 'Reopen chat' : 'Resolve chat'"
                  :loading="statusUpdating"
                  @click="updateTicketStatus(ticketStatus === 'resolved' ? 'open' : 'resolved')"
                >
                  <v-icon size="16" :left="!$vuetify.breakpoint.xsOnly">
                    {{ ticketStatus === "resolved" ? "$rotate-ccw" : "$circle-check" }}
                  </v-icon>
                  <template v-if="!$vuetify.breakpoint.xsOnly">
                    {{ ticketStatus === "resolved" ? "Reopen" : "Resolve" }}
                  </template>
                </v-btn>
              </div>
            </div>

            <!-- State: AI on/off, WhatsApp window, hand-over, lead -->
            <div class="cv-head__bar">
              <label class="cv-ai" :class="{ 'cv-ai--off': !aiEnabledLocal }">
                <v-icon size="13">$bot</v-icon>
                <span>{{ aiEnabledLocal ? "AI replying" : "AI off" }}</span>
                <v-switch
                  v-model="aiEnabledLocal"
                  dense
                  inset
                  hide-details
                  color="success"
                  class="cv-ai__switch mt-0 pt-0"
                  aria-label="AI replies on or off"
                  :loading="aiUpdating"
                  :disabled="aiUpdating"
                  @change="toggleAI"
                />
              </label>

              <span v-if="showTypingIndicator" class="cv-state cv-state--typing">{{ typingMessage }}</span>

              <v-tooltip v-if="replyWindow" bottom max-width="280">
                <template #activator="{ on, attrs }">
                  <span
                    class="cv-state"
                    :class="{ 'cv-state--warn': replyWindow.color === 'amber darken-3', 'cv-state--muted': replyWindow.closed }"
                    v-bind="attrs"
                    v-on="on"
                  >
                    <v-icon size="13">$clock</v-icon>
                    {{ replyWindow.label }}
                  </span>
                </template>
                <template v-if="replyWindow.closed">
                  WhatsApp only allows approved template messages until the customer writes again.
                </template>
                <template v-else>
                  WhatsApp lets businesses send free-form replies for 24 hours after the customer's
                  last message.
                </template>
              </v-tooltip>

              <!-- "Open" is already the tag next to the name -->
              <span
                v-if="openConversation && openConversation.status && openConversation.status !== 'open'"
                class="cv-state cv-state--strong"
              >
                {{ openStatus.label }}
              </span>

              <span
                v-if="botPausedUntil"
                class="cv-state cv-state--warn"
                title="After your team replies by email, the bot stays out of this conversation for 24 hours"
              >
                <v-icon size="13">$pause</v-icon>
                Bot paused until {{ formatPauseEnd(botPausedUntil) }}
              </span>

              <span v-if="currentLead" class="cv-state cv-state--lead">
                <LeadBadge :lead="currentLead.lead" class="lead-in-header" />
              </span>
            </div>
          </header>

          <v-divider></v-divider>

          <v-expand-transition>
            <div v-if="showConversations">
              <ChatConversations
                :conversations="conversations"
                :loading="conversationsLoading"
                @select="scrollToConversation"
              />
              <v-divider></v-divider>
            </div>
          </v-expand-transition>

          <v-expand-transition>
            <div v-if="showCustomer && canLookUpCustomer">
              <CustomerPanel :chat-id="chatId" :platform="platform" />
              <v-divider></v-divider>
            </div>
          </v-expand-transition>

          <!-- Website hand-over: the number the customer gave for a call back -->
          <div v-if="callback" class="callback-strip d-flex flex-wrap align-center px-4 py-2">
            <template v-if="callback.phone">
              <v-icon size="16" color="primary" class="mr-2">$phone-call</v-icon>
              <span class="text-body-2 font-weight-bold mr-2">
                Call back:
                <a :href="callbackTelHref(callback.phone)" class="text-decoration-none">
                  {{ formatCallbackPhone(callback.phone) }}
                </a>
              </span>
              <v-chip
                x-small
                label
                :color="callback.verified ? 'green lighten-5' : 'amber lighten-4'"
                :text-color="callback.verified ? 'green darken-3' : 'amber darken-4'"
                class="font-weight-bold my-1"
              >
                {{ callback.verified ? "Verified on WhatsApp" : "Not verified (typed by the customer)" }}
              </v-chip>
            </template>
            <span v-else class="text-body-2 grey--text">
              <v-icon size="16" color="grey" class="mr-2">$phone</v-icon>
              Asked for a number to call back
            </span>
          </div>
          <v-divider v-if="callback"></v-divider>

          <!-- Promised-time reminders the bot will send in this chat -->
          <ReminderBanner v-if="platform === 'whatsapp'" :chat-id="chatId" :refresh-key="reminderRefresh" />

          <!-- MESSAGES AREA -->
          <v-card-text
            class="chat-view__messages"
            style="height: 380px; overflow-y: auto"
            ref="chatMessages"
          >
            <!-- Loader -->
            <SkeletonView v-if="loading" variant="chat" :rows="7" />

            <!-- Empty State -->
            <div
              v-else-if="messages.length === 0"
              class="text-center grey--text mt-10"
            >
              <v-icon large color="grey lighten-1"> $message-circle </v-icon>
              <div class="mt-2">No messages yet. Start the conversation!</div>
            </div>

            <!-- Messages, grouped into conversations -->
            <template v-for="{ message, divider, footer, key } in rows">
            <div
              v-if="divider"
              :id="divider._id ? `conv-${divider._id}` : 'conv-earlier'"
              :key="key"
              class="conv-divider text-caption"
            >
              <span>{{ dividerLabel(divider) }}</span>
            </div>
            <div v-else-if="footer" :key="key" class="conv-footer text-caption mb-4">
              {{ endedLabel(footer) }}
              <div v-if="footer.summary" class="conv-summary mt-1">{{ footer.summary }}</div>
            </div>
            <div v-else-if="message.sender === 'system'" :key="key" class="conv-system text-caption mb-3">
              {{ message.text }}
            </div>
            <v-row
              v-else
              :key="key"
              no-gutters
              class="mb-3"
              :justify="message.sender === 'user' ? 'start' : 'end'"
            >
              <v-col cols="auto" style="max-width: 75%">
                <div
                  v-if="subjectChanges.has(message)"
                  class="email-subject text-caption mb-1"
                  :class="message.sender === 'user' ? '' : 'text-right'"
                >
                  <v-icon size="12" class="mr-1">$mail</v-icon>
                  {{ message.email.subject }}
                </div>
                <v-card
                  :color="message.sender === 'user' ? 'white' : 'primary'"
                  :dark="message.sender === 'client'"
                  class="pa-3 rounded-lg"
                  elevation="0"
                >
                  <div>
                    <!-- TEXT MESSAGE -->
                    <!-- A formatted team email (cleaned by the server) -->
                    <div
                      v-if="message.type === 'text' && safeHtml(message)"
                      class="cv-html text-body-2"
                      :class="message.sender === 'user' ? '' : 'cv-html--dark'"
                      v-html="safeHtml(message)"
                    />
                    <ChatText
                      v-else-if="message.type === 'text'"
                      :text="message.text"
                      :class="[
                        'text-body-2',
                        message.sender === 'user' ? '' : 'white--text',
                      ]"
                    />

                    <!-- IMAGE MESSAGE -->
                    <div v-else-if="message.type === 'image'">
                      <WhatsappMedia v-slot="{ src }" :chat-id="chatId" :message="message">
                        <v-img
                          :src="src"
                          max-width="220"
                          class="rounded-lg"
                          contain
                          @click="openMedia(src, 'image')"
                          style="cursor: pointer"
                        />
                      </WhatsappMedia>

                      <!-- optional caption -->
                      <div v-if="message.caption" class="text-caption mt-1">
                        {{ message.caption }}
                      </div>
                    </div>

                    <!-- VIDEO MESSAGE -->
                    <div
                      v-else-if="message.type === 'video'"
                      class="position-relative"
                    >
                      <WhatsappMedia v-slot="{ src }" :chat-id="chatId" :message="message">
                        <video
                          :src="src"
                          controls
                          playsinline
                          style="
                            max-width: 220px;
                            border-radius: 12px;
                            cursor: pointer;
                          "
                          @click="openMedia(src, 'video')"
                        ></video>
                      </WhatsappMedia>
                    </div>
                    <!-- LOCATION MESSAGE -->
                    <div
                      v-else-if="message.type === 'location'"
                      class="location-card"
                    >
                      <!-- MAP PREVIEW -->
                      <v-img
                        :src="getMapPreview(message.location)"
                        max-width="220"
                        height="140"
                        class="rounded-lg"
                        @click="openMap(message.location)"
                      >
                        <template v-slot:error>
                          <div
                            class="d-flex align-center justify-center grey lighten-2"
                            style="height: 100%"
                          >
                            <v-icon>$map-pin</v-icon>
                          </div>
                        </template>
                      </v-img>

                      <!-- OPEN IN MAP -->
                      <div
                        class="d-flex justify-space-between align-center mt-1"
                      >
                        <span class="caption grey--text text-truncate">
                          {{ message.location ? `${message.location.latitude}, ${message.location.longitude}` : "Location" }}
                        </span>

                        <v-btn
                          x-small
                          text
                          color="primary"
                          @click.stop="openMap(message.location)"
                        >
                          Open
                        </v-btn>
                      </div>
                    </div>

                    <div
                      v-else-if="message.type === 'audio'"
                      class="d-flex align-center"
                    >
                      <v-icon small class="mr-2 primary--text"> $mic </v-icon>

                      <WhatsappMedia v-slot="{ src }" :chat-id="chatId" :message="message">
                        <!-- Meta files come as a blob URL: let the browser read the type -->
                        <audio v-if="message.mediaUrl" controls>
                          <source :src="src" type="audio/ogg" />
                          Your browser does not support audio
                        </audio>
                        <audio v-else controls :src="src">Your browser does not support audio</audio>
                      </WhatsappMedia>
                    </div>

                    <!-- FALLBACK -->
                    <div v-else class="text-caption grey--text">
                      Unsupported message type
                    </div>

                    <!-- WHAT THE BOT READ (photo description, voice note transcript, pin text) -->
                    <template v-if="readableMedia(message)">
                      <div v-if="message.mediaText" class="media-read text-caption mt-2">
                        <span class="font-weight-bold">{{ mediaReadLabel(message.type) }}</span>
                        {{ message.mediaText }}
                      </div>
                      <div
                        v-else-if="message.mediaRead && message.mediaRead.ok === false"
                        class="media-read media-read--failed text-caption mt-2"
                        :title="message.mediaRead.error || ''"
                      >
                        The bot couldn't read this (it sent the standard acknowledgement)
                      </div>
                    </template>

                    <!-- EMAIL ATTACHMENTS: listed by name, not downloadable -->
                    <div
                      v-if="message.email && message.email.attachments && message.email.attachments.length"
                      class="mt-2"
                    >
                      <div
                        v-for="(a, i) in message.email.attachments"
                        :key="i"
                        class="d-flex align-center text-caption"
                        :title="a.contentType || ''"
                      >
                        <v-icon size="12" class="mr-1" :color="message.sender === 'user' ? 'grey darken-1' : 'white'">
                          $paperclip
                        </v-icon>
                        <span class="text-truncate">{{ a.name || "Attachment" }}</span>
                        <span v-if="a.size" class="ml-1" style="opacity: 0.7">({{ formatSize(a.size) }})</span>
                      </div>
                    </div>
                  </div>
                </v-card>
                <div class="d-flex justify-end align-center">
                  <v-chip
                    v-if="isEmail && message.sender === 'client'"
                    x-small
                    label
                    color="orange lighten-5"
                    text-color="orange darken-3"
                    class="font-weight-bold mr-2"
                    title="Your team's reply was emailed to the customer in the same thread"
                  >
                    <v-icon left size="11">$mail</v-icon>
                    Sent by email
                  </v-chip>
                  <v-chip
                    v-if="message.followUpId"
                    x-small
                    label
                    color="deep-orange lighten-5"
                    text-color="deep-orange darken-2"
                    class="font-weight-bold mr-2"
                    title="The bot sent this on its own, to follow up after the customer went quiet"
                  >
                    <v-icon left size="11">$message-circle-reply</v-icon>
                    Follow-up
                  </v-chip>
                  <v-chip
                    v-if="message.reminderId"
                    x-small
                    label
                    color="blue lighten-5"
                    text-color="blue darken-2"
                    class="font-weight-bold mr-2"
                    title="The bot sent this at the time the customer asked to be contacted"
                  >
                    <v-icon left size="11">$alarm-clock</v-icon>
                    Reminder
                  </v-chip>
                  <span class="caption grey--text mr-2">
                    {{ formatTime(message.timestamp) }}
                  </span>
                </div>
                <LiveTrace
                  v-if="message.traceId"
                  :trace-id="String(message.traceId)"
                  class="mt-1"
                />
              </v-col>
            </v-row>

            </template>

            <!-- i want  this to show on the right when AI is typing...-->
            <v-row
              v-if="showTypingIndicator"
              no-gutters
              class="mb-3"
              :justify="typingSender === 'user' ? 'start' : 'end'"
            >
              <v-col cols="auto">
                <v-card
                  :color="typingSender === 'user' ? 'white' : 'primary'"
                  :dark="typingSender !== 'user'"
                  outlined
                  class="pa-3 rounded-lg"
                >
                  <div class="typing muted-text">
                    <v-icon color="white" size="10" v-if="typingSender === 'ai'"
                      >$bot</v-icon
                    >
                    {{ typingMessage }}
                  </div>
                </v-card>
              </v-col>
            </v-row>
          </v-card-text>

          <v-divider></v-divider>

          <!-- Where the reply goes, or why it can't be sent -->
          <div v-if="replyNote" class="cv-reply-to" :class="{ 'cv-reply-to--blocked': composerBlocked }">
            <v-icon size="14">{{ composerBlocked ? "$circle-alert" : replyNote.icon }}</v-icon>
            <span>{{ replyNote.text }}</span>
          </div>

          <!-- INPUT AREA: email gets a formatting editor -->
          <div v-if="isEmail" class="cv-compose">
            <EmailComposer
              :disabled="composerBlocked"
              placeholder="Write your reply…"
              :hint="ticketStatus === 'resolved'
                ? 'Reopen the chat to reply.'
                : 'The bot pauses for 24 h after your reply. Ctrl+Enter to send.'"
              @typing="handleTyping"
              @send="sendEmail"
            />
          </div>
          <v-card-actions v-else class="pa-3">
            <v-text-field
              v-model="newMessage"
              :disabled="composerBlocked"
              @keyup.enter="sendMessage"
              @input="handleTyping"
              :placeholder="composerPlaceholder"
              aria-label="Type a reply"
              outlined
              dense
              hide-details
              rounded
              class="flex-grow-1"
            />

            <v-btn
              color="primary"
              class="ml-3 px-4"
              large
              depressed
              rounded
              aria-label="Send"
              @click="sendMessage"
              :disabled="!newMessage.trim() || composerBlocked"
            >
              <v-icon :left="!$vuetify.breakpoint.xsOnly">$send</v-icon>
              <span v-if="!$vuetify.breakpoint.xsOnly">Send</span>
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog
      v-model="previewDialog"
      max-width="700"
      :fullscreen="$vuetify.breakpoint.xs"
    >
      <v-card class="rounded-lg d-flex flex-column">
        <!-- HEADER -->
        <div class="pa-4 d-flex align-center">
          <div class="text-subtitle-1 font-weight-bold">
            {{ previewType === "image" ? "Image View" : "Video View" }}
          </div>

          <v-spacer />

          <v-btn icon @click="previewDialog = false">
            <v-icon>$x</v-icon>
          </v-btn>
        </div>

        <!-- CONTENT -->
        <div class="flex-grow-1 d-flex justify-center align-center px-4 pb-2">
          <!-- IMAGE -->
          <v-img
            v-if="previewType === 'image'"
            :src="previewUrl"
            contain
            max-height="75vh"
            class="rounded-lg"
          />

          <!-- VIDEO -->
          <video
            v-else-if="previewType === 'video'"
            :src="previewUrl"
            controls
            style="max-width: 100%; max-height: 75vh; border-radius: 12px"
          ></video>
        </div>

        <!-- ACTION -->
        <div class="d-flex justify-end px-4 pb-4">
          <v-btn
            color="primary"
            small
            rounded
            depressed
            @click="downloadMedia(previewUrl)"
          >
            <v-icon left small>$download</v-icon>
            Download
          </v-btn>
        </div>
      </v-card>
    </v-dialog>

    <!-- ERROR SNACKBAR -->
    <v-snackbar v-model="snackbar" color="error" top right>
      {{ errorMessage }}

      <template v-slot:action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snackbar = false"> Close </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script>
import { io } from "socket.io-client";
import apiClient from "@/service/axios";
import LiveTrace from "@/components/traces/LiveTrace.vue";
import ChatConversations from "@/components/chats/ChatConversations.vue";
import CustomerPanel from "@/components/chats/CustomerPanel.vue";
import LeadBadge from "@/components/leads/LeadBadge.vue";
import ReminderBanner from "@/components/chats/ReminderBanner.vue";
import { latestLead } from "@/utils/leads";
import ChatText from "@/components/chats/ChatText.vue";
import EmailComposer from "@/components/chats/EmailComposer.vue";
import WhatsappMedia from "@/components/chats/WhatsappMedia.vue";
import {
  OPEN_STATUS,
  latestCallback,
  formatCallbackPhone,
  callbackTelHref,
  endedLabel,
  fetchConversations,
  formatStart,
  groupMessages,
  isOpen,
} from "@/utils/conversations";
import { formatPhone, verifiedIdentity } from "@/utils/identity";
import SkeletonView from "@/components/ui/SkeletonView.vue";

export default {
  components: {
    SkeletonView,
    LiveTrace,
    ChatConversations,
    ChatText,
    CustomerPanel,
    EmailComposer,
    LeadBadge,
    ReminderBanner,
    WhatsappMedia,
  },

  props: {
    chatId: {
      type: String,
      required: true,
    },
    aiEnabled: {
      type: Boolean,
      default: false,
    },
  },

  data() {
    return {
      messages: [],
      conversations: [],
      conversationsLoading: false,
      showConversations: false,
      showCustomer: false,
      reminderRefresh: 0,
      summaryRetries: 0,
      summaryTimer: null,
      now: Date.now(),
      // GET /chats/:chatId/reply-status: { channel, canReply, reason,
      // message, to, windowExpiresAt, aiEnabled, botPausedUntil }; null when
      // not loaded (older backend: the old rules apply)
      replyStatus: null,
      clockTimer: null,
      newMessage: "",
      socket: null,

      ticketStatus: "",
      identity: null,

      chatMongoId: null,

      aiEnabledLocal: false,
      aiUpdating: false,

      loading: false,
      statusUpdating: false,

      snackbar: false,
      errorMessage: "",
      showTypingIndicator: false,
      isTyping: false,
      typingTimeout: null,
      notificationSound: null,
      typingMessage: null,
      platform: "unknown",
      // Email chats: { address, name, subject, agentActiveUntil }
      emailInfo: {},
      previewDialog: false,
      previewUrl: "",
      previewType: "", // "image" | "video"
      typingState: {
        user: false,
        agent: false,
        ai: false,
      },
    };
  },

  created() {
    this.notificationSound = new Audio("/message.wav");
    // Keeps the WhatsApp reply-window countdown current
    this.clockTimer = setInterval(() => (this.now = Date.now()), 60000);

    const unlockAudio = () => {
      this.notificationSound
        .play()
        .then(() => {
          this.notificationSound.pause();
          this.notificationSound.currentTime = 0;
        })
        .catch(() => {});

      window.removeEventListener("click", unlockAudio);
    };

    window.addEventListener("click", unlockAudio);

    this.initializeChat();
  },

  watch: {
    chatId(newVal, oldVal) {
      if (newVal !== oldVal) {
        this.identity = null;
        this.initializeChat();
      }
    },

    messages() {
      this.$nextTick(() => {
        this.scrollToBottom();
      });
    },
    aiEnabled: {
      immediate: true,
      handler(val) {
        this.aiEnabledLocal = val;
      },
    },
  },

  computed: {
    // Opened on its own page (/dashboard/chat/:chatId), not inside the Inbox:
    // then it fills the screen
    isPage() {
      return this.$route.params.chatId === this.chatId;
    },

    rows() {
      return groupMessages(this.messages, this.conversations);
    },
    openConversation() {
      return this.conversations.find(isOpen) || null;
    },
    callback() {
      return latestCallback(this.conversations);
    },
    // Sales mode: the newest conversation's lead (stage, score, what they want)
    currentLead() {
      return latestLead(this.conversations);
    },
    // Stored phone calls (chatId call_<number>) are read only: the backend
    // refuses replies with 409 read_only.
    // The bot looks customers up by WhatsApp number, caller ID, or a website
    // chat's verified phone; other chats have no customer to show
    canLookUpCustomer() {
      return this.platform === "whatsapp" || this.isCall || this.isEmail || !!this.identity?.phone;
    },
    isCall() {
      return this.platform === "voice";
    },
    isEmail() {
      return this.platform === "email";
    },
    // A readable name: the email sender, or the phone number for WhatsApp
    // and calls (chat ids like wa_9199… / call_9199…)
    headerTitle() {
      if (this.isEmail) return this.emailInfo.name || this.emailInfo.address || this.chatId;
      const m = /^(wa|call)_(\d{8,15})$/.exec(this.chatId || "");
      if (m) return formatPhone(m[2]);
      return this.chatId;
    },
    channelLabel() {
      return (
        { whatsapp: "WhatsApp", webchat: "Website chat", voice: "Phone call", email: "Email" }[this.platform] ||
        "Chat"
      );
    },
    headerIcon() {
      if (this.isCall)
        return { icon: "$phone", color: "deep-purple", bg: "deep-purple lighten-5", title: "Phone call" };
      if (this.isEmail)
        return { icon: "$mail", color: "orange darken-2", bg: "orange lighten-5", title: "Email" };
      if (this.platform === "whatsapp")
        return { icon: "$whatsapp", color: "green darken-1", bg: "green lighten-5", title: "WhatsApp" };
      return { icon: "$globe", color: "blue darken-2", bg: "blue lighten-5", title: "Website chat" };
    },
    // The WhatsApp window passed while the page was open
    windowPassed() {
      const until = this.replyStatus?.windowExpiresAt;
      return !!until && new Date(until) <= this.now;
    },
    composerBlocked() {
      if (this.ticketStatus === "resolved" || this.isCall) return true;
      if (this.replyStatus) return !this.replyStatus.canReply || this.windowPassed;
      return this.platform === "whatsapp";
    },
    // The line above the composer
    replyNote() {
      if (this.isCall) return null;
      if (this.ticketStatus === "resolved") return { icon: "$info", text: "This chat is resolved. Reopen it to reply." };
      const st = this.replyStatus;
      if (!st) return null;
      if (this.windowPassed) {
        return { icon: "$clock", text: "WhatsApp's 24-hour reply window has closed. You can reply when the customer writes again." };
      }
      if (!st.canReply) return { icon: "$info", text: st.message || "You can't reply in this chat." };
      if (st.channel === "whatsapp") {
        return { icon: "$whatsapp", text: `Replying on WhatsApp to ${formatPhone(st.to) || "the customer"}` };
      }
      if (st.channel === "email") return { icon: "$mail", text: `Replying by email to ${st.to || "the customer"}` };
      return { icon: "$globe", text: "Replying in the website chat" };
    },
    composerPlaceholder() {
      if (this.isCall) return "This is a phone call. You can read it but not reply here.";
      if (this.platform === "whatsapp") return "Type a WhatsApp reply...";
      return "Type your message...";
    },
    // An agent's email reply keeps the bot out of the chat for 24 h
    botPausedUntil() {
      const until = this.replyStatus?.botPausedUntil || this.emailInfo.agentActiveUntil;
      return until && new Date(until) > this.now ? until : null;
    },
    // Email messages whose subject differs from the previous email's
    // ("Re:"/"Fwd:" ignored): the subject is shown above them
    subjectChanges() {
      const shown = new Set();
      let last = null;
      const norm = (s) => String(s || "").replace(/^\s*((re|fwd?|aw|sv)\s*:\s*)+/i, "").trim().toLowerCase();
      for (const m of this.messages) {
        const subject = m?.email?.subject;
        if (!subject) continue;
        if (norm(subject) !== last) shown.add(m);
        last = norm(subject);
      }
      return shown;
    },
    // WhatsApp's 24 h free-form reply window, for the newest conversation
    replyWindow() {
      if (this.platform !== "whatsapp") return null;
      const expires = this.replyStatus?.windowExpiresAt || this.conversations[0]?.whatsappWindowExpiresAt;
      if (!expires) return null;
      const ms = new Date(expires) - this.now;
      if (ms <= 0) {
        return { label: "Window closed", color: "grey", closed: true };
      }
      const min = Math.ceil(ms / 60000);
      const left = min < 60 ? `${min} min` : `${Math.floor(min / 60)} h`;
      return {
        label: `${left} left to reply`,
        color: min < 120 ? "amber darken-3" : "grey darken-1",
      };
    },
    openStatus() {
      return OPEN_STATUS[this.openConversation?.status] || OPEN_STATUS.open;
    },
    typingSender() {
      if (this.typingState.agent) return "agent";
      if (this.typingState.ai) return "ai";
      if (this.typingState.user) return "user";
      return null;
    },
  },
  methods: {
    formatCallbackPhone,
    callbackTelHref,
    formatPhone,

    formatPauseEnd(value) {
      const d = new Date(value);
      const sameDay = d.toDateString() === new Date().toDateString();
      return d.toLocaleString([], sameDay
        ? { hour: "numeric", minute: "2-digit" }
        : { weekday: "short", hour: "numeric", minute: "2-digit" });
    },

    formatSize(bytes) {
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1048576) return `${Math.round(bytes / 1024)} KB`;
      return `${(bytes / 1048576).toFixed(1)} MB`;
    },

    // In the inbox, switch to the customer's WhatsApp chat; on its own page, go there
    openWhatsappChat() {
      const id = this.identity?.whatsappChatId;
      if (!id) return;
      if (this.$listeners["open-chat"]) this.$emit("open-chat", id);
      else this.$router.push(`/dashboard/chat/${encodeURIComponent(id)}`).catch(() => {});
    },

    handleTyping() {
      if (!this.socket) return;

      if (!this.isTyping) {
        this.isTyping = true;

        this.socket.emit("typing");
      }

      clearTimeout(this.typingTimeout);

      this.typingTimeout = setTimeout(() => {
        this.isTyping = false;

        this.socket.emit("stopTyping");
      }, 1200);
    },
    async initializeChat() {
      this.resetChat();
      this.loading = true;

      try {
        await this.fetchChatInfo();
        this.loadReplyStatus();
        this.loadConversations();
        await this.connectSocket();
      } catch (error) {
        this.showError("Failed to initialize chat");
      } finally {
        this.loading = false;
      }
    },

    playSound(sound) {
      if (!sound) return;

      try {
        // reset if already playing
        sound.pause();
        sound.currentTime = 0;

        const playPromise = sound.play();

        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // autoplay blocked or interrupted
            console.log("Sound play blocked");
          });
        }
      } catch (err) {
        console.log("Sound error:", err);
      }
    },

    testSound() {
      this.playSound(this.notificationSound);
    },

    connectSocket() {
      try {
        if (this.socket) {
          this.socket.disconnect();
        }

        // The server derives the client from the JWT, checks the chat belongs
        // to it (chat:read) and records our messages as sender "client".
        this.socket = io("https://ai-api.on-track.in", {
          transports: ["websocket"],
          auth: { token: localStorage.getItem("user-token") },
        });

        this.socket.on("connect", () => {
          this.socket.emit("joinRoom", { chatId: this.chatId });
        });

        // Auth/permission failures, e.g. "You don't have permission to reply."
        this.socket.on("error_message", ({ message } = {}) => {
          this.showError(message || "Chat error. Please try again.");
        });

        // Reply refused: { code: window_closed | not_connected | no_phone |
        // read_only | empty | too_long | rate_limited, message }
        this.socket.on("error", (err) => {
          const message = (err && err.message) || "Your reply wasn't sent. Please try again.";
          this.showError(message);
          if (err && ["window_closed", "not_connected", "no_phone", "read_only"].includes(err.code)) {
            this.loadReplyStatus();
          }
        });

        this.socket.on("previousMessages", (messages) => {
          this.messages = messages || [];
        });

        this.socket.on("message", (message) => {
          this.showTypingIndicator = false;
          if (message) {
            // play sound only if user message
            if (message.sender === "user" && this.notificationSound) {
              if (document.hidden) {
                this.playSound(this.notificationSound);
              }
            }

            this.messages.push(message);
            // The customer wrote (the WhatsApp window moves) or we replied
            // (the bot pauses): re-check where replies can go
            if (message.sender === "user" || message.sender === "client") this.scheduleReplyStatus();
            // A customer's promise schedules a reminder; sending it, your team
            // replying or a hand-off clears it (the banner re-checks, debounced)
            this.reminderRefresh += 1;
            // e.g. "Phone number verified on WhatsApp": pick up the new identity
            // An agent's email reply pauses the bot (agentActiveUntil)
            if (message.sender === "system" || (this.isEmail && message.sender === "client"))
              this.fetchChatInfo();
            // A new conversation started, or a known one changed state
            if (message.conversationId) this.loadConversations({ quiet: true });
          }
        });

        this.socket.on("connect_error", () => {
          this.showError("Socket connection failed");
        });

        this.socket.on("typing", ({ sender }) => {
          this.typingState[sender] = true;
          this.updateTypingUI();
        });

        this.socket.on("stopTyping", ({ sender }) => {
          this.typingState[sender] = false;
          this.updateTypingUI();
        });
      } catch (error) {
        this.showError("Unable to connect chat socket");
      }
    },
    updateTypingUI() {
      if (this.typingState.agent) {
        this.showTypingIndicator = true;
        this.typingMessage = "Agent is typing...";
      } else if (this.typingState.ai) {
        this.showTypingIndicator = true;
        this.typingMessage = "AI is typing...";
      } else if (this.typingState.user) {
        this.showTypingIndicator = true;
        this.typingMessage = "User is typing...";
      } else {
        this.showTypingIndicator = false;
        this.typingMessage = null;
      }
    },

    async loadReplyStatus() {
      const chatId = this.chatId;
      try {
        const { data } = await apiClient.get(`/chats/${encodeURIComponent(chatId)}/reply-status`);
        if (chatId === this.chatId) this.replyStatus = data.data || null;
      } catch {
        // Older backend or no access: keep the old rules
        if (chatId === this.chatId) this.replyStatus = null;
      }
    },

    scheduleReplyStatus() {
      clearTimeout(this.replyStatusTimer);
      this.replyStatusTimer = setTimeout(() => this.loadReplyStatus(), 1500);
    },

    // message.html is cleaned by the server (allowlist); this is a second,
    // cheap check before it goes into the page
    safeHtml(message) {
      const html = message && message.html;
      if (!html || typeof html !== "string") return "";
      if (/<\s*(script|iframe|object|embed|img|style|svg)|\son\w+\s*=|javascript:/i.test(html)) return "";
      return html;
    },

    async fetchChatInfo() {
      try {
        const { data } = await apiClient.get(`/chats?chatId=${encodeURIComponent(this.chatId)}`);

        if (!data?.data?.length) {
          throw new Error("Chat not found");
        }

        const chat = data.data[0];

        this.ticketStatus = chat.ticketStatus || "open";
        this.aiEnabledLocal = chat.aiEnabled || false;
        this.platform = chat.platform || "unknown";
        this.emailInfo =
          chat.platform === "email"
            ? {
                address: chat.email || "",
                name: chat.emailName || "",
                subject: chat.emailThread?.subject || "",
                agentActiveUntil: chat.agentActiveUntil || null,
              }
            : {};
        this.identity = verifiedIdentity(chat);

        // important
        this.chatMongoId = chat._id;
      } catch (error) {
        this.showError("Failed to load chat info");
      }
    },

    async updateTicketStatus(status) {
      if (this.statusUpdating) return;

      this.statusUpdating = true;

      try {
        await apiClient.patch(`/chats/${this.chatId}/ticket-status`, {
          ticketStatus: status,
        });

        this.ticketStatus = status;
        // Resolving also closes the open conversation
        this.loadConversations({ quiet: true });

        this.$emit("statusUpdated", {
          chatId: this.chatId,
          ticketStatus: status,
        });
      } catch (error) {
        this.showError("Failed to update ticket status");
      } finally {
        this.statusUpdating = false;
      }
    },

    async toggleAI() {
      if (this.aiUpdating || !this.chatMongoId) return;

      this.aiUpdating = true;

      try {
        const { data } = await apiClient.patch(
          `/chats/${this.chatMongoId}/ai`,
          { aiEnabled: this.aiEnabledLocal },
        );

        this.aiEnabledLocal = data.data.aiEnabled;
      } catch (error) {
        this.showError("Failed to update AI status");

        // rollback switch
        this.aiEnabledLocal = !this.aiEnabledLocal;
      } finally {
        this.aiUpdating = false;
      }
    },

    sendMessage() {
      if (!this.newMessage.trim()) return;
      if (!this.socket || this.isCall) return;

      this.socket.emit("stopTyping");
      this.isTyping = false;

      this.socket.emit("sendMessage", { text: this.newMessage });
      this.newMessage = "";
    },

    // Email reply with formatting: `html` for the email, `text` for the chat
    // log and plain-text mail clients
    sendEmail({ text, html }) {
      if (!text.trim() || !this.socket) return;
      this.socket.emit("stopTyping");
      this.isTyping = false;
      this.socket.emit("sendMessage", { text, html });
    },

    async loadConversations({ quiet = false } = {}) {
      const chatId = this.chatId;
      if (!quiet) this.conversationsLoading = true;
      try {
        const list = await fetchConversations(chatId);
        if (chatId === this.chatId) {
          this.conversations = list;
          this.waitForSummaries();
        }
      } catch {
        // Older backends have no conversations: the chat shows ungrouped
      } finally {
        this.conversationsLoading = false;
      }
    },

    // Summaries are written a few seconds after a conversation ends: check
    // back a few times for recently ended ones, then give up quietly.
    waitForSummaries() {
      clearTimeout(this.summaryTimer);
      const recent = Date.now() - 5 * 60000;
      const pending = this.conversations.some(
        (c) => !isOpen(c) && !c.summary && c.closedAt && new Date(c.closedAt) > recent,
      );
      if (!pending) {
        this.summaryRetries = 0;
        return;
      }
      if (this.summaryRetries >= 4) return;
      this.summaryRetries += 1;
      this.summaryTimer = setTimeout(() => this.loadConversations({ quiet: true }), 8000);
    },

    formatStart,
    endedLabel,

    dividerLabel(divider) {
      if (divider.earlier) return "Earlier messages";
      return divider.startedAt
        ? `New conversation · ${formatStart(divider.startedAt)}`
        : "New conversation";
    },

    scrollToConversation(id) {
      const box = this.$refs.chatMessages;
      const el = document.getElementById(`conv-${id}`);
      if (!box || !el) return;
      const container = box.$el || box;
      container.scrollTo({
        top: container.scrollTop + el.getBoundingClientRect().top - container.getBoundingClientRect().top - 8,
        behavior: "smooth",
      });
    },

    resetChat() {
      if (this.socket) {
        this.socket.disconnect();
        this.socket = null;
      }

      this.messages = [];
      this.conversations = [];
      this.summaryRetries = 0;
      clearTimeout(this.summaryTimer);
    },

    scrollToBottom() {
      const el = this.$refs.chatMessages;
      if (!el) return;

      el.scrollTo({
        top: el.scrollHeight,
        behavior: "smooth",
      });
    },

    openMedia(url, type) {
      this.previewUrl = url;
      this.previewType = type;
      this.previewDialog = true;
    },
    downloadMedia(url) {
      const link = document.createElement("a");
      link.href = url;
      link.download = "media";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
    formatTime(timestamp) {
      if (!timestamp) return "";

      const date = new Date(timestamp);

      return date.toLocaleString([], {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    },

    // Customer photos, voice notes and pins that the bot reads
    readableMedia(message) {
      return message.sender === "user" && ["image", "audio", "location"].includes(message.type);
    },
    mediaReadLabel(type) {
      return { image: "Bot read:", audio: "Transcript:", location: "Pin:" }[type] || "Bot read:";
    },

    getMapPreview(location) {
      if (!location) return "";

      const { latitude, longitude } = location;

      return `https://static-maps.yandex.ru/1.x/?ll=${longitude},${latitude}&size=450,250&z=15&l=map&pt=${longitude},${latitude},pm2rdm`;
    },
    openMap(location) {
      const { latitude, longitude } = location;

      const url = `https://maps.google.com/?q=${latitude},${longitude}`;

      window.open(url, "_blank");
    },

    pauseAllAudio() {
      const audios = document.querySelectorAll("audio");
      audios.forEach((a) => a.pause());
    },

    showError(message) {
      this.errorMessage = message;
      this.snackbar = true;
      console.error(message);
    },
  },

  beforeDestroy() {
    clearInterval(this.clockTimer);
    clearTimeout(this.replyStatusTimer);
    clearTimeout(this.summaryTimer);
    if (this.socket) {
      this.socket.disconnect();
    }
  },
};
</script>

<style scoped>
/* Messages sit on a soft grey (was blue-grey lighten-5) */
.chat-view__messages {
  background-color: var(--surface-2);
}

/* Own page: the card fills the space under the top bar, messages take
   everything between the header and the composer */
.chat-view--page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 96px);
  height: calc(100dvh - 96px);
  min-height: 420px;
}

@media (min-width: 1024px) {
  .chat-view--page {
    height: calc(100vh - 126px);
  }
}

.chat-view--page > .row,
.chat-view--page > .row > .col {
  flex: 1 1 auto;
  min-height: 0;
  height: 100%;
  margin: 0;
  padding: 0;
}

.chat-view--page .chat-view__card {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.chat-view--page .chat-view__card > * {
  flex-shrink: 0;
}

.chat-view--page .chat-view__card > .chat-view__messages {
  flex: 1 1 auto;
  height: auto !important;
  min-height: 160px;
}

/* Header */
.cv-head {
  padding: 10px 14px 8px;
  border-bottom: 1px solid var(--border);
}

.cv-head__row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.cv-head__avatar {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
}

.cv-head__who {
  flex: 1 1 auto;
  min-width: 0;
}

.cv-head__name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.cv-head__name {
  overflow: hidden;
  color: var(--text);
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.cv-head__sub {
  display: flex;
  align-items: center;
  gap: 0 6px;
  overflow: hidden;
  color: var(--text-2);
  font-size: 13px;
  line-height: 18px;
  white-space: nowrap;
}

.cv-head__sub > * {
  overflow: hidden;
  text-overflow: ellipsis;
}

.cv-head__sub > * + *::before {
  content: "·";
  margin-right: 6px;
  color: var(--text-3);
}

.cv-head__verified {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--success-text);
  font-weight: 500;
}

.cv-head__verified .v-icon {
  color: inherit !important;
}

.cv-head__link {
  text-decoration: none;
}

.cv-head__subject {
  color: var(--text);
  font-weight: 500;
}

.cv-head__actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 4px;
}

.cv-head__resolve {
  margin-left: 4px;
  letter-spacing: 0;
  text-transform: none;
  font-weight: 600;
}

.cv-icon-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  color: var(--text-2);
  transition: background-color var(--duration) var(--ease), color var(--duration) var(--ease);
}

.cv-icon-btn:hover {
  background-color: var(--hover);
  color: var(--text);
}

.cv-icon-btn--on {
  background-color: var(--surface-2);
  color: var(--accent);
}

.cv-icon-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.cv-icon-btn .v-icon {
  color: inherit !important;
}

.cv-icon-btn__count {
  position: absolute;
  top: 2px;
  right: 1px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background-color: var(--text-2);
  color: var(--surface);
  font-size: 10px;
  font-weight: 700;
  line-height: 16px;
}

.cv-tag {
  flex-shrink: 0;
  padding: 0 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
}

.cv-tag--warn {
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.cv-tag--good {
  background-color: var(--success-soft);
  color: var(--success-text);
}

/* State under the name: one row of small matching pills */
.cv-head__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding-left: 44px;
  font-size: 12px;
}

@media (max-width: 599px) {
  .cv-head__bar {
    padding-left: 0;
  }
}

.cv-ai,
.cv-state {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background-color: var(--surface-2);
  color: var(--text-2);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
}

.cv-ai {
  padding-right: 2px;
  border-color: transparent;
  background-color: var(--success-soft);
  color: var(--success-text);
  font-weight: 600;
  cursor: pointer;
}

.cv-ai--off {
  background-color: var(--error-soft);
  color: var(--error-text);
}

.cv-ai .v-icon {
  color: inherit !important;
}

.cv-ai__switch {
  margin-left: -2px;
  transform: scale(0.72);
  transform-origin: center;
}

.cv-ai__switch ::v-deep .v-input--selection-controls__input {
  margin-right: 0;
}

.cv-state .v-icon {
  color: inherit !important;
}

.cv-state--warn {
  border-color: transparent;
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.cv-state--muted {
  color: var(--text-3);
}

.cv-state--lead {
  padding: 0 4px;
  max-width: 100%;
  min-width: 0;
}

.cv-state--strong {
  color: var(--text);
  font-weight: 600;
}

.cv-state--typing {
  border-color: transparent;
  background-color: transparent;
  color: var(--success-text);
  font-style: italic;
}

.cv-compose {
  padding: 10px 12px 12px;
}

.cv-reply-to {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px 0;
  color: var(--text-2);
  font-size: 12.5px;
  font-weight: 500;
}

.cv-reply-to .v-icon {
  color: inherit !important;
}

.cv-reply-to--blocked {
  color: var(--warning-text);
}

.cv-reply-to + .v-card__actions {
  padding-top: 6px !important;
}

.cv-reply-to + .cv-compose {
  padding-top: 6px;
}

/* Formatted email in the thread */
.cv-html {
  max-width: 560px;
  overflow-wrap: anywhere;
}

.cv-html ::v-deep p {
  margin: 0 0 6px;
}

.cv-html ::v-deep p:last-child {
  margin-bottom: 0;
}

.cv-html ::v-deep ul,
.cv-html ::v-deep ol {
  margin: 0 0 6px;
  padding-left: 20px;
}

.cv-html ::v-deep h2,
.cv-html ::v-deep h3 {
  margin: 4px 0 6px;
  font-size: 15px;
  font-weight: 600;
}

.cv-html ::v-deep blockquote {
  margin: 0 0 6px;
  padding-left: 10px;
  border-left: 3px solid currentColor;
  opacity: 0.85;
}

.cv-html--dark,
.cv-html--dark ::v-deep a {
  color: #fff;
}

.callback-strip {
  background: var(--surface-2);
}

.lead-in-header {
  max-width: 360px;
  overflow: hidden;
}
.media-read {
  max-width: 260px;
  padding: 6px 8px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.04);
  color: rgba(0, 0, 0, 0.7);
  white-space: pre-wrap;
  word-break: break-word;
}
.media-read--failed {
  color: rgba(0, 0, 0, 0.5);
  font-style: italic;
}
.conv-divider {
  display: flex;
  align-items: center;
  color: var(--text-3);
  margin: 12px 0;
}
.conv-divider::before,
.conv-divider::after {
  content: "";
  flex: 1;
  border-top: 1px solid var(--border);
}
.conv-divider span {
  padding: 0 10px;
  white-space: nowrap;
}
.email-subject {
  color: var(--text-2);
  font-weight: 600;
}
.conv-system {
  text-align: center;
  color: var(--text-3);
}
.conv-footer {
  text-align: center;
  color: var(--text-3);
}
.conv-summary {
  color: var(--text-2);
  max-width: 520px;
  margin: 0 auto;
}
</style>

<style>
/* Chat on its own page: bottom padding equal to the top, so it reaches the bottom */
@media (min-width: 1024px) {
  .app-content:has(.chat-view--page) {
    padding-bottom: 24px !important;
  }
}
@media (max-width: 1023px) {
  .app-content:has(.chat-view--page) {
    padding-bottom: 16px !important;
  }
}
</style>
