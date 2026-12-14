<template>
  <div>
    <!-- LOADING / NO ACCESS / ERROR -->
    <SkeletonView v-if="loading && !info" variant="form" :rows="3" />

    <v-alert v-else-if="forbidden" type="warning" text rounded="lg" class="text-body-2">
      You need the <code>settings:manage</code> permission to set up WhatsApp.
    </v-alert>

    <v-alert v-else-if="loadError && !info" type="error" text rounded="lg" class="text-body-2">
      <div class="d-flex align-center flex-wrap">
        <span class="mr-4">{{ loadError }}</span>
        <v-spacer />
        <v-btn small outlined color="error" @click="load">
          <v-icon left size="14">$refresh-cw</v-icon>
          Retry
        </v-btn>
      </div>
    </v-alert>

    <template v-else-if="info">
      <!-- ============ STATUS ============ -->
      <v-sheet
        rounded="lg"
        :color="live ? 'green lighten-5' : 'amber lighten-5'"
        class="d-flex align-center pa-4 mb-4"
      >
        <v-avatar size="36" :color="live ? 'success' : 'amber darken-2'" class="mr-3 flex-shrink-0">
          <v-icon size="18" color="white">$whatsapp</v-icon>
        </v-avatar>
        <div class="flex-grow-1">
          <div class="text-body-2 font-weight-bold grey--text text--darken-4">
            <template v-if="live">Your WhatsApp bot is live</template>
            <template v-else-if="onMeta && info.connected && !info.autoWhatsappEnabled">
              Connected to Meta, but automatic replies are off
            </template>
            <template v-else-if="onMeta && info.connected">
              Connected to Meta: send a test message to check it
            </template>
            <template v-else-if="onMeta">Meta isn't connected: check the settings below</template>
            <template v-else-if="!info.tellephantConfigured">Not connected yet: start with step 1</template>
            <template v-else-if="!receivedViaKey">Almost there: add the webhook and send a test message</template>
            <template v-else>Connected, but automatic replies are off</template>
          </div>
          <div class="text-caption grey--text text--darken-2">
            <template v-if="info.whatsappNumber">Number {{ info.whatsappNumber }} · </template>
            {{ info.provider || "Tellephant" }}
          </div>
        </div>
      </v-sheet>

      <!-- ============ PROVIDER ============ -->
      <v-card outlined rounded="lg" class="mb-4">
        <div class="px-5 py-4">
          <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">How you connect WhatsApp</div>
          <div class="text-body-2 grey--text text--darken-1 mb-3">
            Through Tellephant / KwikEngage, or straight through Meta with your own Meta app (you pay
            Meta directly). The bot works the same way on both.
          </div>
          <v-btn-toggle v-model="view" mandatory dense color="primary" class="flex-wrap">
            <v-btn v-for="p in providers" :key="p.id" :value="p.id" small>
              {{ p.label }}
              <v-chip v-if="p.id === providerId" x-small color="success" class="ml-2">In use</v-chip>
            </v-btn>
          </v-btn-toggle>
        </div>
      </v-card>

      <!-- ============ META (WhatsApp Cloud API) ============ -->
      <template v-if="view === 'meta'">
        <v-alert
          v-if="!onMeta"
          type="info"
          text
          dense
          rounded="lg"
          class="text-body-2 mb-4"
        >
          The bot uses Tellephant now. Saving the Meta settings below switches it to Meta straight away.
        </v-alert>

        <!-- Connected number -->
        <v-card v-if="onMeta && info.connected" outlined rounded="lg" class="mb-4">
          <div class="d-flex align-center flex-wrap px-5 py-4">
            <v-avatar size="36" color="green lighten-5" class="mr-3 flex-shrink-0">
              <v-icon size="18" color="success">$circle-check</v-icon>
            </v-avatar>
            <div class="flex-grow-1 mr-4 my-1">
              <div class="text-body-2 font-weight-bold grey--text text--darken-4">
                {{ meta.verifiedName || "Your WhatsApp number" }}
                <span v-if="meta.displayPhone" class="grey--text text--darken-1 font-weight-regular">
                  · {{ meta.displayPhone }}
                </span>
              </div>
              <div class="text-caption grey--text text--darken-1">
                Connected through Meta<template v-if="meta.connectedAt">
                  {{ meta.connectedAt | moment("from", "now") }}</template>
              </div>
            </div>
            <v-chip v-if="quality" small label :color="quality.color" text-color="white" class="my-1">
              Quality: {{ quality.text }}
            </v-chip>
          </div>
          <template v-if="meta.lastFailure">
            <v-divider />
            <v-alert type="warning" text dense tile icon="$triangle-alert" class="text-body-2 mb-0">
              Meta couldn't deliver a message: {{ meta.lastFailure.title || "unknown reason"
              }}<template v-if="meta.lastFailure.code"> ({{ meta.lastFailure.code }})</template>
              <span v-if="meta.lastFailure.at" class="grey--text text--darken-1">
                · {{ meta.lastFailure.at | moment("from", "now") }}
              </span>
            </v-alert>
          </template>
        </v-card>

        <!-- Step 1: webhook -->
        <v-card outlined rounded="lg" class="mb-4">
          <div class="d-flex align-start px-5 py-4">
            <v-avatar size="28" :color="metaReceived ? 'success' : 'grey lighten-3'" class="mr-3 mt-1 flex-shrink-0">
              <v-icon v-if="metaReceived" size="14" color="white">$check</v-icon>
              <span v-else class="text-caption font-weight-bold grey--text text--darken-2">1</span>
            </v-avatar>
            <div>
              <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">
                Add the webhook in your Meta app
              </div>
              <div class="text-body-2 grey--text text--darken-1">
                In your Meta app, open WhatsApp → Configuration → Webhook → Edit. Paste both values
                below, click <strong>Verify and save</strong>, then under Webhook fields subscribe to
                <strong>messages</strong>.
              </div>
            </div>
          </div>
          <v-divider />
          <div class="pa-5">
            <div class="text-caption font-weight-bold grey--text text--darken-2 mb-1">Callback URL</div>
            <v-sheet color="grey darken-4" dark rounded="lg" class="d-flex flex-wrap align-center pa-3 mb-3">
              <div class="flex-grow-1 overflow-hidden mr-2 my-1">
                <div class="text-body-2 text-break grey--text text--lighten-3">
                  {{ masked(meta.webhookUrl, "/meta/") }}
                </div>
              </div>
              <div class="d-flex flex-shrink-0 my-1">
                <v-btn x-small text @click="showUrl = !showUrl">
                  <v-icon left size="12">{{ showUrl ? "$eye-off" : "$eye" }}</v-icon>
                  {{ showUrl ? "Hide" : "Show" }}
                </v-btn>
                <v-btn x-small depressed color="success" class="ml-1" @click="copy(meta.webhookUrl, 'Webhook URL')">
                  <v-icon left size="12">$copy</v-icon>
                  Copy
                </v-btn>
              </div>
            </v-sheet>

            <div class="text-caption font-weight-bold grey--text text--darken-2 mb-1">Verify token</div>
            <v-sheet color="grey darken-4" dark rounded="lg" class="d-flex flex-wrap align-center pa-3">
              <div class="flex-grow-1 overflow-hidden mr-2 my-1">
                <div class="text-body-2 text-break grey--text text--lighten-3">
                  {{ meta.verifyToken || "—" }}
                </div>
              </div>
              <v-btn
                x-small
                depressed
                color="success"
                class="my-1"
                :disabled="!meta.verifyToken"
                @click="copy(meta.verifyToken, 'Verify token')"
              >
                <v-icon left size="12">$copy</v-icon>
                Copy
              </v-btn>
            </v-sheet>

            <v-alert type="warning" text dense rounded="lg" icon="$shield-alert" class="text-body-2 mt-4 mb-0">
              Keep the callback URL secret.
            </v-alert>
          </div>
        </v-card>

        <!-- Step 2: credentials -->
        <v-card outlined rounded="lg" class="mb-4">
          <div class="d-flex align-start px-5 py-4">
            <v-avatar
              size="28"
              :color="onMeta && info.connected ? 'success' : 'grey lighten-3'"
              class="mr-3 mt-1 flex-shrink-0"
            >
              <v-icon v-if="onMeta && info.connected" size="14" color="white">$check</v-icon>
              <span v-else class="text-caption font-weight-bold grey--text text--darken-2">2</span>
            </v-avatar>
            <div>
              <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">
                Enter your Meta app details
              </div>
              <div class="text-body-2 grey--text text--darken-1">
                We check them with Meta when you save, and the bot answers through Meta from then on.
              </div>
            </div>
          </div>
          <v-divider />

          <div class="pa-5">
            <v-expansion-panels flat class="mb-4">
              <v-expansion-panel class="setup-panel">
                <v-expansion-panel-header class="text-body-2 font-weight-bold primary--text">
                  <span>
                    <v-icon size="16" color="primary" class="mr-1">$book-open</v-icon>
                    Where to find these in Meta
                  </span>
                </v-expansion-panel-header>
                <v-expansion-panel-content>
                  <div v-for="part in metaSetup" :key="part.title" class="mb-3">
                    <div class="text-body-2 font-weight-bold grey--text text--darken-4">{{ part.title }}</div>
                    <div v-if="part.text" class="text-caption grey--text text--darken-1">{{ part.text }}</div>
                    <ol class="text-body-2 grey--text text--darken-2 mt-1">
                      <li v-for="(step, i) in part.steps" :key="i">{{ step }}</li>
                    </ol>
                  </div>
                </v-expansion-panel-content>
              </v-expansion-panel>
            </v-expansion-panels>

            <v-form @submit.prevent="saveMeta">
              <v-row dense>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model.trim="metaForm.phoneNumberId"
                    label="Phone number ID"
                    hint="WhatsApp → API Setup"
                    persistent-hint
                    outlined
                    dense
                    inputmode="numeric"
                    @input="metaError = ''"
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model.trim="metaForm.wabaId"
                    label="WhatsApp Business Account ID"
                    hint="WhatsApp → API Setup"
                    persistent-hint
                    outlined
                    dense
                    inputmode="numeric"
                    @input="metaError = ''"
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model.trim="metaForm.accessToken"
                    :label="meta.accessTokenConfigured ? 'Access token saved (enter a new one to replace it)' : 'Access token'"
                    hint="A permanent System User token, not the 24-hour one"
                    persistent-hint
                    outlined
                    dense
                    autocomplete="new-password"
                    :type="showToken ? 'text' : 'password'"
                    :append-icon="showToken ? '$eye-off' : '$eye'"
                    @click:append="showToken = !showToken"
                    @input="metaError = ''"
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model.trim="metaForm.appSecret"
                    :label="meta.appSecretConfigured ? 'App secret saved (enter a new one to replace it)' : 'App secret'"
                    hint="App settings → Basic"
                    persistent-hint
                    outlined
                    dense
                    autocomplete="new-password"
                    :type="showSecret ? 'text' : 'password'"
                    :append-icon="showSecret ? '$eye-off' : '$eye'"
                    @click:append="showSecret = !showSecret"
                    @input="metaError = ''"
                  />
                </v-col>
              </v-row>

              <v-alert v-if="metaError" type="error" text dense rounded="lg" class="text-body-2 mt-3 mb-0">
                {{ metaError }}
              </v-alert>

              <div class="d-flex align-center flex-wrap mt-4">
                <v-btn
                  color="primary"
                  depressed
                  type="submit"
                  class="mr-3 my-1"
                  :loading="savingMeta"
                  :disabled="!canSaveMeta"
                >
                  {{ onMeta ? "Save" : "Save and switch to Meta" }}
                </v-btn>
                <span class="text-caption grey--text text--darken-1 my-1">
                  Leave the token and secret empty to keep the saved ones.
                </span>
              </div>
            </v-form>
            <SecretNotice class="mt-4" />

            <v-sheet outlined rounded="lg" class="d-flex align-center px-4 py-3 mt-4">
              <v-icon size="18" :color="info.autoWhatsappEnabled ? 'success' : 'grey'" class="mr-3">
                $bot
              </v-icon>
              <div class="flex-grow-1 mr-4">
                <div class="text-body-2 font-weight-bold grey--text text--darken-4">Automatic replies</div>
                <div class="text-caption grey--text text--darken-1">
                  <template v-if="!(onMeta && info.connected)">Save your Meta settings first.</template>
                  <template v-else-if="info.autoWhatsappEnabled">The bot answers WhatsApp messages.</template>
                  <template v-else>
                    The bot doesn't answer WhatsApp messages. They still show in the Inbox.
                  </template>
                </div>
              </div>
              <v-switch
                :input-value="info.autoWhatsappEnabled"
                color="success"
                inset
                hide-details
                class="mt-0 pt-0"
                :disabled="!(onMeta && info.connected) || savingMeta"
                :loading="toggling"
                @change="toggleAutoReply"
              />
            </v-sheet>
          </div>
        </v-card>
      </template>

      <!-- ============ TELLEPHANT / KWIKENGAGE ============ -->
      <template v-else>
      <v-alert v-if="onMeta" type="info" text rounded="lg" class="text-body-2 mb-4">
        <div class="d-flex align-center flex-wrap">
          <span class="mr-4 my-1">
            The bot uses Meta now.
            <template v-if="!info.tellephantConfigured">Save a Tellephant API key below to switch back.</template>
          </span>
          <v-spacer />
          <v-btn
            small
            outlined
            color="primary"
            class="my-1"
            :disabled="!info.tellephantConfigured"
            :loading="switching"
            @click="confirmUseTellephant"
          >
            Switch back to Tellephant
          </v-btn>
        </div>
      </v-alert>

      <!-- ============ STEP 1: SENDING ============ -->
      <v-card outlined rounded="lg" class="mb-4">
        <div class="d-flex align-start px-5 py-4">
          <v-avatar
            size="28"
            :color="info.tellephantConfigured ? 'success' : 'grey lighten-3'"
            class="mr-3 mt-1 flex-shrink-0"
          >
            <v-icon v-if="info.tellephantConfigured" size="14" color="white">$check</v-icon>
            <span v-else class="text-caption font-weight-bold grey--text text--darken-2">1</span>
          </v-avatar>
          <div>
            <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">Connect sending</div>
            <div class="text-body-2 grey--text text--darken-1">
              The bot replies through your {{ info.provider || "Tellephant" }} account. The key is
              checked with the provider when you save.
              <span v-if="info.whatsappNumber">
                Number: <strong>{{ info.whatsappNumber }}</strong>
              </span>
            </div>
          </div>
        </div>
        <v-divider />

        <div class="pa-5">
          <v-form class="d-flex align-start" @submit.prevent="saveKey">
            <v-text-field
              v-model.trim="apiKey"
              :label="
                info.tellephantConfigured
                  ? 'API key saved (enter a new one to replace it)'
                  : 'Tellephant / KwikEngage API key'
              "
              outlined
              dense
              autocomplete="new-password"
              class="mr-2"
              :type="showKey ? 'text' : 'password'"
              :append-icon="showKey ? '$eye-off' : '$eye'"
              :error-messages="keyError"
              @click:append="showKey = !showKey"
              @input="keyError = ''"
            />
            <v-btn
              color="primary"
              depressed
              height="40"
              type="submit"
              :loading="savingKey"
              :disabled="!apiKey"
            >
              Save key
            </v-btn>
          </v-form>
          <SecretNotice class="mb-4" />

          <v-sheet outlined rounded="lg" class="d-flex align-center px-4 py-3">
            <v-icon size="18" :color="info.autoWhatsappEnabled ? 'success' : 'grey'" class="mr-3">
              $bot
            </v-icon>
            <div class="flex-grow-1 mr-4">
              <div class="text-body-2 font-weight-bold grey--text text--darken-4">Automatic replies</div>
              <div class="text-caption grey--text text--darken-1">
                <template v-if="!info.tellephantConfigured">Save an API key first.</template>
                <template v-else-if="info.autoWhatsappEnabled">The bot answers WhatsApp messages.</template>
                <template v-else>The bot doesn't answer WhatsApp messages.</template>
              </div>
            </div>
            <v-switch
              :input-value="info.autoWhatsappEnabled"
              color="success"
              inset
              hide-details
              class="mt-0 pt-0"
              :disabled="!info.tellephantConfigured || savingKey"
              :loading="toggling"
              @change="toggleAutoReply"
            />
          </v-sheet>
        </div>
      </v-card>

      <!-- ============ STEP 2: WEBHOOK ============ -->
      <v-card outlined rounded="lg" class="mb-4">
        <div class="d-flex align-start px-5 py-4">
          <v-avatar size="28" :color="receivedViaKey ? 'success' : 'grey lighten-3'" class="mr-3 mt-1 flex-shrink-0">
            <v-icon v-if="receivedViaKey" size="14" color="white">$check</v-icon>
            <span v-else class="text-caption font-weight-bold grey--text text--darken-2">2</span>
          </v-avatar>
          <div>
            <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">
              Add the webhook in your WhatsApp provider
            </div>
            <div class="text-body-2 grey--text text--darken-1">
              In your Tellephant / KwikEngage dashboard, set this as the inbound message (incoming
              webhook) URL for your WhatsApp number.
            </div>
          </div>
        </div>
        <v-divider />

        <div class="pa-5">
          <v-sheet color="grey darken-4" dark rounded="lg" class="d-flex flex-wrap align-center pa-3">
            <div class="flex-grow-1 overflow-hidden mr-2 my-1">
              <div class="text-body-2 text-break grey--text text--lighten-3">{{ displayUrl }}</div>
            </div>
            <div class="d-flex flex-shrink-0 my-1">
              <v-btn x-small text @click="showUrl = !showUrl">
                <v-icon left size="12">{{ showUrl ? "$eye-off" : "$eye" }}</v-icon>
                {{ showUrl ? "Hide" : "Show" }}
              </v-btn>
              <v-btn x-small depressed color="success" class="ml-1" @click="copyUrl">
                <v-icon left size="12">$copy</v-icon>
                Copy
              </v-btn>
            </div>
          </v-sheet>
          <div class="d-flex flex-wrap mt-2">
            <v-chip x-small label outlined class="mr-2">Method: {{ info.method || "POST" }}</v-chip>
            <v-chip x-small label outlined>Content-Type: {{ info.contentType || "application/json" }}</v-chip>
          </div>

          <v-alert type="warning" text dense rounded="lg" icon="$shield-alert" class="text-body-2 mt-4 mb-0">
            Keep it secret: anyone with this URL can send messages as your customers.
          </v-alert>
        </div>
      </v-card>

      </template>

      <!-- ============ STEP 3: TEST ============ -->
      <v-card outlined rounded="lg" class="mb-4">
        <div class="d-flex align-start px-5 py-4">
          <v-avatar size="28" :color="viewReceived ? 'success' : 'grey lighten-3'" class="mr-3 mt-1 flex-shrink-0">
            <v-icon v-if="viewReceived" size="14" color="white">$check</v-icon>
            <span v-else class="text-caption font-weight-bold grey--text text--darken-2">3</span>
          </v-avatar>
          <div>
            <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">Test</div>
            <div class="text-body-2 grey--text text--darken-1">
              Send any message to your business WhatsApp number from your phone, then click Refresh.
            </div>
          </div>
        </div>
        <v-divider />

        <div class="pa-5">
          <v-sheet
            rounded="lg"
            :color="!info.lastInbound ? 'grey lighten-5' : viewReceived ? 'green lighten-5' : 'amber lighten-5'"
            class="d-flex align-center flex-wrap px-4 py-3"
          >
            <v-icon
              size="18"
              class="mr-3"
              :color="!info.lastInbound ? 'grey' : viewReceived ? 'success' : 'amber darken-2'"
            >
              {{ info.lastInbound ? "$message-square-check" : "$message-square" }}
            </v-icon>
            <div class="flex-grow-1 text-body-2 mr-2 my-1">
              <template v-if="info.lastInbound">
                Last message received:
                <strong>{{ info.lastInbound.at | moment("from", "now") }}</strong>
                <span
                  class="font-weight-bold"
                  :class="viewReceived ? 'success--text' : 'amber--text text--darken-3'"
                >
                  ({{ arrivedVia }})
                </span>
              </template>
              <span v-else class="grey--text text--darken-1">No messages received yet.</span>
            </div>
            <v-btn small outlined color="primary" class="my-1" :loading="loading" @click="load">
              <v-icon left size="14">$refresh-cw</v-icon>
              Refresh
            </v-btn>
          </v-sheet>
        </div>
      </v-card>

      <!-- ============ BUSINESS NUMBER (phone verification) ============ -->
      <v-card outlined rounded="lg" class="mb-4">
        <div class="d-flex align-start px-5 py-4">
          <v-avatar size="28" tile color="green lighten-5" class="rounded-lg mr-3 mt-1 flex-shrink-0">
            <v-icon size="14" color="green darken-1">$circle-check</v-icon>
          </v-avatar>
          <div>
            <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">
              WhatsApp business number
            </div>
            <div class="text-body-2 grey--text text--darken-1">
              The number customers message. It's used for phone verification in website and app chats:
              customers prove their number by sending a ready-made message to it, with no code to type.
            </div>
          </div>
        </div>
        <v-divider />
        <div class="pa-5">
          <v-form class="d-flex align-start" @submit.prevent="saveNumber">
            <v-text-field
              v-model.trim="number"
              placeholder="919876543210"
              aria-label="919876543210"
              hint="With the country code, e.g. 919876543210. Leave empty to turn verification off."
              persistent-hint
              outlined
              dense
              class="mr-2"
              :error-messages="numberError"
              @input="numberError = ''"
            />
            <v-btn
              color="primary"
              depressed
              height="40"
              type="submit"
              :loading="savingNumber"
              :disabled="!numberDirty"
            >
              Save number
            </v-btn>
          </v-form>
        </div>
      </v-card>

      <!-- ============ STEP 4: OLD URL ============ -->
      <v-card v-if="view !== 'meta' && info.legacyWebhookEnabled" outlined rounded="lg" class="mb-4">
        <div class="d-flex align-start px-5 py-4">
          <v-avatar size="28" color="amber lighten-4" class="mr-3 mt-1 flex-shrink-0">
            <span class="text-caption font-weight-bold amber--text text--darken-4">4</span>
          </v-avatar>
          <div>
            <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">Turn off the old URL</div>
            <div class="text-body-2 grey--text text--darken-1">
              Your old webhook URL (based on your public widget key) still works and is insecure.
            </div>
          </div>
        </div>
        <v-divider />
        <div class="d-flex align-center flex-wrap pa-5">
          <v-btn
            color="warning"
            depressed
            class="mr-3 my-1"
            :disabled="!receivedViaKey"
            :loading="disablingLegacy"
            @click="confirmDisableLegacy"
          >
            <v-icon left size="14">$unlink</v-icon>
            Disable old URL
          </v-btn>
          <span v-if="!receivedViaKey" class="text-caption grey--text text--darken-1 my-1">
            Receive at least one message through the new URL first, or your bot will stop replying.
          </span>
        </div>
      </v-card>

      <!-- ============ HELP ============ -->
      <v-card outlined rounded="lg" class="mb-4">
        <div class="d-flex align-center px-5 py-4">
          <v-icon size="18" color="primary" class="mr-2">$circle-help</v-icon>
          <span class="text-subtitle-2 font-weight-bold grey--text text--darken-4">
            Why didn't the bot reply?
          </span>
        </div>
        <v-divider />
        <div class="d-flex align-start px-5 py-3">
          <v-icon size="16" color="grey darken-1" class="mr-3 mt-1">$unlink</v-icon>
          <div class="text-body-2 grey--text text--darken-2">
            <strong class="grey--text text--darken-4">Nothing arrives:</strong> the worker isn't
            running, or the webhook isn't set in
            {{ view === "meta" ? "your Meta app (or not subscribed to messages)" : "your provider" }}.
            Check "Last message received" above.
          </div>
        </div>
        <v-divider />
        <div class="d-flex align-start px-5 py-3">
          <v-icon size="16" color="grey darken-1" class="mr-3 mt-1">$headset</v-icon>
          <div class="text-body-2 grey--text text--darken-2">
            <strong class="grey--text text--darken-4">Chat escalated to a human:</strong> the bot
            stays silent on purpose (for 30 minutes by default after an escalation).
          </div>
        </div>
        <v-divider />
        <div class="d-flex align-start px-5 py-3">
          <v-icon size="16" color="grey darken-1" class="mr-3 mt-1">$clock</v-icon>
          <div class="text-body-2 grey--text text--darken-2">
            <strong class="grey--text text--darken-4">Daily limit:</strong> 10 AI replies per customer
            per 24 hours. After that the customer gets one "assigning to support" message, then
            silence.
          </div>
        </div>
        <v-divider />
        <div class="d-flex align-start px-5 py-3">
          <v-icon size="16" color="grey darken-1" class="mr-3 mt-1">$file</v-icon>
          <div class="text-body-2 grey--text text--darken-2">
            <strong class="grey--text text--darken-4">Media:</strong> images, video, documents, audio
            and stickers get a fixed acknowledgement, not an AI answer.
          </div>
        </div>
        <v-divider />
        <div class="d-flex align-start px-5 py-3">
          <v-icon size="16" color="grey darken-1" class="mr-3 mt-1">$key</v-icon>
          <div v-if="view === 'meta'" class="text-body-2 grey--text text--darken-2">
            <strong class="grey--text text--darken-4">Token expired or removed:</strong> replies can't
            be sent. Use a System User token that never expires, and save it again here.
          </div>
          <div v-else class="text-body-2 grey--text text--darken-2">
            <strong class="grey--text text--darken-4">Invalid Tellephant API key:</strong> replies
            can't be sent.
          </div>
        </div>
      </v-card>

      <!-- ============ DANGER ZONE ============ -->
      <v-card outlined rounded="lg">
        <v-sheet color="red lighten-5" class="d-flex align-center px-5 py-3 rounded-t-lg">
          <v-icon size="16" color="error" class="mr-2">$triangle-alert</v-icon>
          <span class="text-caption font-weight-bold text-uppercase error--text">Danger zone</span>
        </v-sheet>
        <div class="d-flex align-center flex-wrap px-5 py-4">
          <div class="flex-grow-1 mr-4 my-1">
            <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">
              Regenerate webhook URL
            </div>
            <div class="text-body-2 grey--text text--darken-1">
              Use this if the URL has leaked. The current URL stops working immediately, for both
              Tellephant and Meta.
            </div>
          </div>
          <v-btn color="error" outlined class="my-1" :loading="regenerating" @click="confirmRegenerate">
            <v-icon left size="14">$refresh-cw</v-icon>
            Regenerate
          </v-btn>
        </div>
      </v-card>
    </template>

    <!-- ============ CONFIRM DIALOG ============ -->
    <v-dialog v-model="confirm.open" max-width="420">
      <v-card rounded="lg">
        <v-card-text class="pt-6 pb-2">
          <div class="d-flex align-start">
            <v-avatar :color="`${confirm.color} lighten-5`" size="40" class="mr-3 flex-shrink-0">
              <v-icon :color="confirm.color" size="20">$triangle-alert</v-icon>
            </v-avatar>
            <div class="flex-grow-1" style="min-width: 0">
            <div class="section-title mb-1">{{ confirm.title }}</div>
          <div class="text-body-2 grey--text text--darken-1">{{ confirm.text }}</div>
                    </div>
          </div>
        </v-card-text>
        <v-card-actions class="px-6 pb-5 pt-4">
          <v-spacer />
          <v-btn outlined @click="confirm.open = false">Cancel</v-btn>
          <v-btn depressed :color="confirm.color" @click="runConfirm">{{ confirm.action }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import apiClient from "@/service/axios";
import SecretNotice from "@/components/SecretNotice.vue";
import { WHATSAPP_META_SETUP } from "@/content/featureGuides";
import SkeletonView from "@/components/ui/SkeletonView.vue";

const ENDPOINT = "/clients/whatsapp-integration";

// WhatsApp setup: Tellephant / KwikEngage, or Meta's Cloud API with the
// client's own Meta app. `view` is the provider shown; saving Meta settings
// (or "Switch back") changes the one the bot uses (providerId). Emits "saved"
// after changes so the Integrations page can refresh its sidebar badge.
const DEFAULT_PROVIDERS = [
  { id: "kwikengage", label: "Tellephant / KwikEngage" },
  { id: "meta", label: "Meta (WhatsApp Cloud API)" },
];

const QUALITY = {
  GREEN: { text: "High", color: "success" },
  YELLOW: { text: "Medium", color: "amber darken-2" },
  RED: { text: "Low", color: "error" },
};

export default {
  name: "TellephantSettings",

  components: { SkeletonView, SecretNotice },

  data() {
    return {
      info: null,
      loading: false,
      loadError: "",
      forbidden: false,

      apiKey: "",
      showKey: false,
      keyError: "",
      savingKey: false,
      toggling: false,

      number: "",
      numberError: "",
      savingNumber: false,

      view: "kwikengage",
      metaForm: { phoneNumberId: "", wabaId: "", accessToken: "", appSecret: "" },
      metaError: "",
      savingMeta: false,
      showToken: false,
      showSecret: false,
      switching: false,
      metaSetup: WHATSAPP_META_SETUP,

      showUrl: false,
      disablingLegacy: false,
      regenerating: false,

      confirm: { open: false, title: "", text: "", action: "", color: "", run: null },
    };
  },

  computed: {
    numberDirty() {
      return this.number !== (this.info?.whatsappNumber || "");
    },

    receivedViaKey() {
      return this.info?.lastInbound?.via === "key";
    },

    providerId() {
      return this.info?.providerId || "kwikengage";
    },
    providers() {
      return this.info?.providers?.length ? this.info.providers : DEFAULT_PROVIDERS;
    },
    onMeta() {
      return this.providerId === "meta";
    },
    meta() {
      return this.info?.meta || {};
    },
    metaReceived() {
      return this.info?.lastInbound?.via === "meta";
    },
    // The last message came in through the provider on screen
    viewReceived() {
      return this.view === "meta" ? this.metaReceived : this.receivedViaKey;
    },
    arrivedVia() {
      const via = this.info?.lastInbound?.via;
      if (via === "meta") return "through Meta";
      if (via === "key") return "through Tellephant, new URL";
      if (via === "legacy") return "through Tellephant, OLD URL";
      return "unknown route";
    },
    live() {
      if (!this.info) return false;
      if (this.onMeta) return !!this.info.connected && this.info.autoWhatsappEnabled && this.metaReceived;
      return this.info.tellephantConfigured && this.info.autoWhatsappEnabled && this.receivedViaKey;
    },
    quality() {
      const q = this.meta.qualityRating;
      if (!q) return null;
      return QUALITY[String(q).toUpperCase()] || { text: q, color: "grey" };
    },

    // The ids are needed; the token and secret only when none is saved yet.
    // When Meta is already in use, only a change is worth saving.
    canSaveMeta() {
      const f = this.metaForm;
      if (!f.phoneNumberId || !f.wabaId) return false;
      if (!f.accessToken && !this.meta.accessTokenConfigured) return false;
      if (!f.appSecret && !this.meta.appSecretConfigured) return false;
      if (!this.onMeta) return true;
      return this.metaDirty;
    },
    metaDirty() {
      const f = this.metaForm;
      return (
        !!f.accessToken ||
        !!f.appSecret ||
        f.phoneNumberId !== (this.meta.phoneNumberId || "") ||
        f.wabaId !== (this.meta.wabaId || "")
      );
    },

    displayUrl() {
      return this.masked(this.info?.webhookUrl, "/webhook/");
    },
  },

  mounted() {
    this.load();
  },

  methods: {
    // Keeps a number that's being typed (e.g. across a Refresh)
    apply(data) {
      const first = !this.info;
      const editing = this.info && this.numberDirty;
      const editingMeta = this.info && this.metaDirty;
      this.info = data || {};
      if (!editing) this.number = this.info.whatsappNumber || "";
      if (!editingMeta) {
        this.metaForm.phoneNumberId = this.meta.phoneNumberId || "";
        this.metaForm.wabaId = this.meta.wabaId || "";
      }
      if (first) this.view = this.providerId;
    },

    // A webhook URL with its secret part hidden (unless "Show")
    masked(url, marker) {
      if (!url) return "";
      if (this.showUrl) return url;
      const i = url.indexOf(marker);
      if (i === -1) return "••••••••";
      const secret = url.slice(i + marker.length);
      return `${url.slice(0, i + marker.length)}••••••••${secret.slice(-4)}`;
    },

    // Meta's 400 messages are written for the client: shown as is
    async saveMeta() {
      if (!this.canSaveMeta) return;
      const f = this.metaForm;
      const meta = { phoneNumberId: f.phoneNumberId, wabaId: f.wabaId };
      if (f.accessToken) meta.accessToken = f.accessToken;
      if (f.appSecret) meta.appSecret = f.appSecret;
      const wasOnMeta = this.onMeta;
      this.savingMeta = true;
      this.metaError = "";
      try {
        const { data } = await apiClient.put(ENDPOINT, { provider: "meta", meta });
        this.metaForm.accessToken = "";
        this.metaForm.appSecret = "";
        this.showToken = false;
        this.showSecret = false;
        this.apply(data.data);
        this.metaForm.phoneNumberId = this.meta.phoneNumberId || "";
        this.metaForm.wabaId = this.meta.wabaId || "";
        this.$toast.success(wasOnMeta ? "Meta settings saved" : "Connected: the bot now answers through Meta");
        this.$emit("saved");
      } catch (err) {
        this.metaError = this.errorMessage(err, "Couldn't save the Meta settings");
      } finally {
        this.savingMeta = false;
      }
    },

    confirmUseTellephant() {
      this.openConfirm({
        title: "Switch back to Tellephant?",
        text: "The bot replies through your Tellephant account again, straight away. Make sure Tellephant's webhook points to us. Your Meta settings are kept.",
        action: "Switch to Tellephant",
        color: "primary",
        run: this.useTellephant,
      });
    },

    async useTellephant() {
      this.switching = true;
      try {
        const { data } = await apiClient.put(ENDPOINT, { provider: "kwikengage" });
        this.apply(data.data);
        this.$toast.success("The bot now answers through Tellephant");
        this.$emit("saved");
      } catch (err) {
        this.$toast.error(this.errorMessage(err, "Couldn't switch to Tellephant"));
      } finally {
        this.switching = false;
      }
    },

    errorMessage(err, fallback) {
      return err.response?.data?.message || fallback;
    },

    async load() {
      this.loading = true;
      this.loadError = "";
      try {
        const { data } = await apiClient.get(ENDPOINT);
        this.apply(data.data);
      } catch (err) {
        if (err.response?.status === 403) this.forbidden = true;
        else if (this.info) this.$toast.error(this.errorMessage(err, "Refresh failed"));
        else this.loadError = this.errorMessage(err, "Failed to load WhatsApp settings");
      } finally {
        this.loading = false;
      }
    },

    async saveKey() {
      if (!this.apiKey) return;
      this.savingKey = true;
      this.keyError = "";
      try {
        await apiClient.put("/clients/whatsapp-settings", {
          tellephantApiKey: this.apiKey,
          autoWhatsappEnabled: !!this.info.autoWhatsappEnabled,
        });
        this.apiKey = "";
        this.showKey = false;
        this.$toast.success("API key saved");
        await this.load();
        this.$emit("saved");
      } catch (err) {
        this.keyError = this.errorMessage(err, "Failed to save the API key");
      } finally {
        this.savingKey = false;
      }
    },

    // Sends only the number ("" clears it); the backend strips spaces, + and -
    async saveNumber() {
      if (!this.numberDirty) return;
      this.savingNumber = true;
      this.numberError = "";
      try {
        const { data } = await apiClient.put(ENDPOINT, { whatsappNumber: this.number });
        this.apply(data.data);
        this.number = this.info.whatsappNumber || "";
        this.$toast.success(this.info.whatsappNumber ? "WhatsApp number saved" : "WhatsApp number removed");
      } catch (err) {
        this.numberError = this.errorMessage(err, "Failed to save the number");
      } finally {
        this.savingNumber = false;
      }
    },

    // Sends only the toggle; the stored key is kept (key is never returned).
    async toggleAutoReply(value) {
      const previous = this.info.autoWhatsappEnabled;
      this.info.autoWhatsappEnabled = value;
      this.toggling = true;
      try {
        await apiClient.put("/clients/whatsapp-settings", {
          autoWhatsappEnabled: value,
        });
        this.$toast.success("Automatic replies setting saved");
        this.$emit("saved");
      } catch (err) {
        this.info.autoWhatsappEnabled = previous;
        this.$toast.error(this.errorMessage(err, "Update failed"));
      } finally {
        this.toggling = false;
      }
    },

    copyUrl() {
      return this.copy(this.info.webhookUrl, "Webhook URL");
    },

    async copy(text, label) {
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        this.$toast.success(`${label} copied`);
      } catch {
        this.$toast.error("Couldn't copy to clipboard");
      }
    },

    openConfirm(options) {
      this.confirm = { ...options, open: true };
    },

    runConfirm() {
      const run = this.confirm.run;
      this.confirm.open = false;
      if (run) run();
    },

    confirmDisableLegacy() {
      this.openConfirm({
        title: "Disable the old webhook URL?",
        text: "Messages sent to the old URL (based on your public widget key) will be rejected. Make sure your provider uses the new URL.",
        action: "Disable old URL",
        color: "warning",
        run: this.disableLegacy,
      });
    },

    async disableLegacy() {
      this.disablingLegacy = true;
      try {
        const { data } = await apiClient.put(ENDPOINT, {
          legacyWebhookEnabled: false,
        });
        this.apply(data.data);
        this.$toast.success("Old webhook URL disabled");
      } catch (err) {
        this.$toast.error(this.errorMessage(err, "Failed to disable old URL"));
      } finally {
        this.disablingLegacy = false;
      }
    },

    confirmRegenerate() {
      this.openConfirm({
        title: "Regenerate webhook URL?",
        text: "The current URL stops working immediately, for Tellephant and Meta. Update it in your provider (Meta: WhatsApp → Configuration → Webhook) right away.",
        action: "Regenerate",
        color: "error",
        run: this.regenerate,
      });
    },

    async regenerate() {
      this.regenerating = true;
      try {
        const { data } = await apiClient.post(`${ENDPOINT}/regenerate-key`);
        this.apply(data.data);
        this.showUrl = true;
        this.$toast.success("New webhook URL created. Update it in your provider now.");
      } catch (err) {
        this.$toast.error(this.errorMessage(err, "Failed to regenerate URL"));
      } finally {
        this.regenerating = false;
      }
    },
  },
};
</script>

<style scoped>
.setup-panel {
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 8px !important;
}
</style>
