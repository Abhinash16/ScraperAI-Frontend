<template>
  <div>
    <router-link to="/dashboard/knowledge" class="back">
      <v-icon size="16">$arrow-left</v-icon>
      All sources
    </router-link>

    <!-- LOADING / ERROR -->
    <v-alert
      v-if="!source && loadError"
      type="error"
      text
      rounded="lg"
      class="text-body-2"
    >
      <div class="d-flex align-center flex-wrap">
        <span class="mr-4">{{ loadError }}</span>
        <v-spacer />
        <v-btn small outlined color="error" @click="loadSource">
          <v-icon left size="14">$refresh-cw</v-icon>
          Retry
        </v-btn>
      </div>
    </v-alert>

    <template v-else-if="!source">
      <v-card outlined rounded="lg" class="pa-4 mb-4">
        <v-skeleton-loader type="list-item-avatar-two-line" />
      </v-card>
      <v-card outlined rounded="lg" class="pa-4">
        <v-skeleton-loader type="table-heading, table-tbody" />
      </v-card>
    </template>

    <template v-else>
      <!-- HEADER -->
      <header class="head">
        <span class="head__icon">
          <v-icon :color="type.color" size="24">{{ type.icon }}</v-icon>
        </span>
        <div class="head__text">
          <div class="head__title-row">
            <h1 class="head__title text-break">{{ source.name }}</h1>
            <span
              v-for="chip in stateChips"
              :key="chip.label"
              class="pill"
              :class="`tone--${colorTone(chip.color)}`"
            >
              <span v-if="chip.label === 'Live'" class="pill__dot" />
              {{ chip.label }}
            </span>
          </div>
          <div class="head__meta text-break">
            {{ type.label }}
            <template v-if="source.config && source.config.rootUrl"> · {{ source.config.rootUrl }}</template>
          </div>
        </div>
        <div class="head__actions">
          <v-btn
            v-if="can(perms, 'knowledge:publish')"
            small
            outlined
            :loading="sourceBusy === 'pause'"
            @click="togglePause"
          >
            <v-icon left size="14">{{ paused ? "$play" : "$pause" }}</v-icon>
            {{ paused ? "Resume" : "Pause" }}
          </v-btn>
          <v-btn v-if="can(perms, 'knowledge:write')" small outlined @click="openSettings">
            <v-icon left size="14">$settings</v-icon>
            Settings
          </v-btn>
          <v-btn
            v-if="can(perms, 'knowledge:delete')"
            small
            text
            class="head__delete"
            @click="confirmDelete = true"
          >
            <v-icon left size="14">$trash-2</v-icon>
            Delete
          </v-btn>
        </div>
      </header>

      <!-- STATS: one line + published bar -->
      <div class="stats">
        <div class="stats__line tabular">
          <template v-for="(s, i) in headerStats">
            <span v-if="i > 0" :key="`sep-${s.label}`" class="stats__sep">·</span>
            <span :key="s.label">
              <strong>{{ s.value.toLocaleString() }}</strong> {{ s.label.toLowerCase() }}
            </span>
          </template>
          <span class="muted ml-auto">{{ publishedPercent }}% published</span>
        </div>
        <div
          class="bar"
          role="progressbar"
          :aria-valuenow="publishedPercent"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-label="`${publishedPercent}% published`"
        >
          <span :style="{ width: `${publishedPercent}%` }" />
        </div>
      </div>

      <!-- STATE NOTES -->
      <div v-if="source.stage === 'staging'" class="note note--orange">
        <v-icon size="18" class="note__icon">$flask-conical</v-icon>
        <span class="note__text">
          Part of your new setup: built and tested, but customers can't see it until you switch over in
          <router-link to="/dashboard/setup">Setup</router-link>.
        </span>
      </div>
      <div v-else-if="source.retiring" class="note note--muted">
        <v-icon size="18" class="note__icon">$info</v-icon>
        <span class="note__text">
          Still answering customers, but your new setup replaces it: switching over deletes this source.
        </span>
      </div>
      <div v-if="paused" class="note note--warn">
        <v-icon size="18" class="note__icon">$pause</v-icon>
        <span class="note__text">
          This source is paused, so the bot doesn't use any of it. Nothing has been deleted.
        </span>
        <v-btn
          v-if="can(perms, 'knowledge:publish')"
          small
          outlined
          class="note__btn"
          :loading="sourceBusy === 'pause'"
          @click="togglePause"
        >
          <v-icon left size="14">$play</v-icon>
          Resume
        </v-btn>
      </div>

      <ThingsToKnow v-if="faqSource" feature="faqs" />

      <ImportPanel
        v-if="source.type === 'website' && can(perms, 'knowledge:write')"
        :source-id="source._id"
        @imported="onImported"
      />

      <DocumentStatusCard
        v-if="source.type === 'document'"
        :source="source"
        :can-write="can(perms, 'knowledge:write')"
        :can-publish="can(perms, 'knowledge:publish')"
        @changed="refresh()"
      />

      <FaqExtractPanel
        v-if="source.type === 'faq'"
        v-model="extractOpen"
        :source="source"
        @update="(s) => (source = { ...source, ...s })"
        @progress="loadItems({ quiet: true })"
        @finished="refresh()"
      />

      <!-- ITEMS -->
      <v-card outlined class="items">
        <div class="items__head">
          <div class="mr-4 my-1">
            <h2 class="section-title d-inline">{{ itemNoun }}</h2>
            <span class="count tabular">{{ total.toLocaleString() }}</span>
          </div>
          <v-spacer />
          <template v-if="can(perms, 'knowledge:write')">
            <template v-if="source.type === 'faq'">
              <v-btn small text class="my-1" @click="extractOpen = true">
                <v-icon left size="14">$wand-sparkles</v-icon>
                Suggest from website
              </v-btn>
              <v-btn small text class="my-1" @click="faqImportOpen = true">
                <v-icon left size="14">$file-spreadsheet</v-icon>
                Import CSV
              </v-btn>
            </template>
            <v-btn
              v-if="faqSource"
              small
              depressed
              color="primary"
              class="ml-2 my-1"
              @click="faqOpen = true"
            >
              <v-icon left size="14">$plus</v-icon>
              Add FAQ
            </v-btn>
            <v-btn
              v-else-if="source.type !== 'website'"
              small
              depressed
              color="primary"
              class="ml-2 my-1"
              @click="openNote()"
            >
              <v-icon left size="14">$plus</v-icon>
              Add note
            </v-btn>
          </template>
        </div>

        <!-- Filters -->
        <v-row dense align="center" class="px-4 pb-3">
          <v-col cols="12" lg="auto">
            <div class="tabs" role="tablist" aria-label="Status">
              <button
                v-for="f in FILTERS"
                :key="f.value"
                type="button"
                role="tab"
                :aria-selected="String(statusFilter === f.value)"
                class="tab"
                :class="{ 'tab--on': statusFilter === f.value }"
                @click="statusFilter = f.value"
              >
                {{ f.label }}
              </button>
            </div>
          </v-col>
          <v-spacer />
          <v-col
            cols="12"
            :sm="faqSource && knownCategories.length ? 6 : 12"
            lg="3"
          >
            <v-text-field
              v-model="search"
              :placeholder="
                faqSource ? 'Search questions and answers' : 'Search titles'
              "
              :aria-label="
                faqSource ? 'Search questions and answers' : 'Search titles'
              "
              prepend-inner-icon="$search"
              outlined
              dense
              hide-details
              clearable
            />
          </v-col>
          <v-col
            v-if="faqSource && knownCategories.length"
            cols="12"
            sm="6"
            lg="3"
          >
            <v-select
              v-model="categoryFilter"
              :items="knownCategories"
              placeholder="All categories"
              aria-label="All categories"
              outlined
              dense
              hide-details
              clearable
            />
          </v-col>
        </v-row>

        <!-- Bulk actions -->
        <v-expand-transition>
          <div v-if="selected.length" class="bulk">
            <v-icon size="16" class="mr-2">$check-check</v-icon>
            <span class="bulk__count">{{ selected.length }} selected</span>
            <template v-if="can(perms, 'knowledge:publish')">
              <v-btn
                small
                text
                :loading="bulkBusy === 'publish'"
                @click="bulk('publish')"
              >
                <v-icon left size="14">$circle-check</v-icon>
                {{ allSuggested ? "Approve" : "Publish" }}
              </v-btn>
              <v-btn
                v-if="!allSuggested"
                small
                text
                :loading="bulkBusy === 'unpublish'"
                @click="bulk('unpublish')"
              >
                <v-icon left size="14">$eye-off</v-icon>
                Unpublish
              </v-btn>
              <v-btn
                v-if="!allSuggested"
                small
                text
                :loading="bulkBusy === 'archive'"
                @click="bulk('archive')"
              >
                <v-icon left size="14">$archive</v-icon>
                Archive
              </v-btn>
            </template>
            <v-btn
              v-if="can(perms, 'knowledge:delete')"
              small
              text
              color="error"
              @click="confirmBulkDelete = true"
            >
              <v-icon left size="14">$trash-2</v-icon>
              {{ allSuggested ? "Reject" : "Delete" }}
            </v-btn>
            <v-spacer />
            <v-btn small text @click="selected = []">Clear</v-btn>
          </div>
        </v-expand-transition>

        <v-divider />

        <v-data-table
          v-model="selected"
          :headers="headers"
          :items="displayItems"
          :options.sync="options"
          :server-items-length="total"
          :loading="itemsLoading"
          :show-select="canBulk"
          :footer-props="{ itemsPerPageOptions: [20, 50, 100] }"
          item-key="_id"
          loading-text="Loading…"
          @click:row="(item) => (openItemId = item._id)"
        >
          <template #[`item.title`]="{ item }">
            <div class="py-3">
              <a
                href="#"
                class="d-inline-flex align-center text-body-2 font-weight-bold grey--text text--darken-4 text-decoration-none text-break"
                @click.prevent
              >
                <v-icon
                  v-if="item.locked"
                  size="12"
                  class="mr-1"
                  title="Edited by hand"
                  >$lock</v-icon
                >
                {{ item.title || "Untitled" }}
              </a>
              <div
                v-if="item.data && item.data.url"
                class="text-caption grey--text text--darken-1 text-break"
              >
                {{ item.data.url }}
              </div>
              <div
                v-else-if="alternatesOf(item)"
                class="text-caption grey--text text--darken-1"
              >
                +{{ alternatesOf(item) }} other way{{
                  alternatesOf(item) === 1 ? "" : "s"
                }}
                to ask
              </div>
            </div>
          </template>
          <template #[`item.category`]="{ item }">
            <span v-if="item.data && item.data.category" class="pill tone--muted">
              {{ item.data.category }}
            </span>
          </template>
          <template #[`item.status`]="{ item }">
            <div class="pills">
              <span v-if="isSuggested(item)" class="pill tone--violet">
                <v-icon size="11">$sparkles</v-icon>
                Suggested
              </span>
              <span v-else class="pill" :class="`tone--${colorTone(statusOf(item).color)}`">
                {{ statusOf(item).label }}
              </span>
              <span
                v-if="healthOf(item)"
                class="pill"
                :class="`tone--${colorTone(healthOf(item).color)}`"
                :title="item.openIssueCount ? `${item.openIssueCount} open issue(s)` : ''"
              >
                <v-icon size="11">{{ healthOf(item).icon }}</v-icon>
                {{ healthOf(item).label }}
              </span>
              <span
                v-if="validityOf(item)"
                class="pill"
                :class="`tone--${colorTone(validityOf(item).color)}`"
                :title="validityTitle(item)"
              >
                <v-icon size="11">$calendar</v-icon>
                {{ validityOf(item).label }}
              </span>
              <v-tooltip v-if="workOf(item)" bottom :disabled="!workOf(item).error">
                <template #activator="{ on, attrs }">
                  <span
                    class="pill"
                    :class="`tone--${colorTone(workOf(item).color)}`"
                    v-bind="attrs"
                    v-on="on"
                  >
                    <v-icon v-if="workOf(item).busy" size="11" class="icon-spin">$loader-circle</v-icon>
                    {{ workOf(item).label }}
                  </span>
                </template>
                {{ workOf(item).error }}
              </v-tooltip>
            </div>
          </template>
          <template #[`item.chunkCount`]="{ item }">
            <span class="muted tabular">{{ item.chunkCount || 0 }}</span>
          </template>
          <template #[`item.review`]="{ item }">
            <div
              v-if="isSuggested(item)"
              class="d-flex justify-end text-no-wrap"
              @click.stop
            >
              <v-btn
                v-if="can(perms, 'knowledge:publish')"
                small
                depressed
                color="primary"
                class="mr-1"
                :loading="rowBusy === item._id + 'publish'"
                @click="review(item, 'publish')"
              >
                Approve
              </v-btn>
              <v-btn
                v-if="can(perms, 'knowledge:delete')"
                small
                text
                color="error"
                :loading="rowBusy === item._id + 'delete'"
                @click="review(item, 'delete')"
              >
                Reject
              </v-btn>
            </div>
          </template>
          <template #[`item.updatedAt`]="{ item }">
            <span class="muted text-no-wrap">{{ formatDate(item.updatedAt) }}</span>
          </template>
          <template #no-data>
            <EmptyState compact :icon="filtering ? '$search' : type.icon" :title="emptyText" />
          </template>
        </v-data-table>
      </v-card>
    </template>

    <ItemEditorDrawer
      :item-id="openItemId"
      :permissions="perms"
      :categories="knownCategories"
      @close="openItemId = null"
      @changed="refresh"
      @add-note="addAsNote"
      @open-issue="
        (id) =>
          $router.push({
            path: '/dashboard/knowledge/issues',
            query: { issue: id },
          })
      "
    />

    <template v-if="source && faqSource">
      <FaqDialog
        v-model="faqOpen"
        :source-id="source._id"
        :categories="knownCategories"
        :can-publish="can(perms, 'knowledge:publish')"
        @saved="refresh"
      />
      <FaqImportDialog
        v-model="faqImportOpen"
        :source-id="source._id"
        :can-publish="can(perms, 'knowledge:publish')"
        @imported="refresh"
      />
    </template>

    <!-- ADD NOTE -->
    <v-dialog v-model="noteOpen" max-width="600" scrollable>
      <v-card rounded="lg">
        <v-card-title class="text-h6 font-weight-bold">Add note</v-card-title>
        <v-card-subtitle class="text-body-2">
          Facts that aren't on your website, written the way the bot should
          answer.
        </v-card-subtitle>
        <v-card-text>
          <v-text-field
            v-model="note.title"
            label="Title"
            outlined
            dense
            counter="300"
          />
          <v-textarea
            v-model="note.body"
            label="Text"
            hint="Write it the way you'd want the bot to answer. At least 10 characters."
            persistent-hint
            outlined
            rows="8"
            auto-grow
          />
          <v-checkbox
            v-if="can(perms, 'knowledge:publish')"
            v-model="note.publish"
            hide-details
            label="Publish now, so the bot can use it"
          />
          <v-checkbox
            v-if="note.failedItemId && can(perms, 'knowledge:delete')"
            v-model="note.deleteFailed"
            hide-details
            label="Also delete the page that failed"
          />
          <v-alert
            v-if="noteError"
            type="error"
            dense
            text
            rounded="lg"
            class="mt-4 mb-0 text-body-2"
          >
            {{ noteError }}
          </v-alert>
        </v-card-text>
        <v-divider />
        <v-card-actions class="px-6 py-3">
          <v-spacer />
          <v-btn text :disabled="noteSaving" @click="noteOpen = false"
            >Cancel</v-btn
          >
          <v-btn
            color="primary"
            depressed
            :disabled="note.body.trim().length < 10"
            :loading="noteSaving"
            @click="saveNote"
          >
            Add note
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- SOURCE SETTINGS -->
    <v-dialog v-model="settingsOpen" max-width="480">
      <v-card v-if="source" rounded="lg">
        <v-card-title class="text-h6 font-weight-bold"
          >Source settings</v-card-title
        >
        <v-card-text class="pt-2">
          <v-text-field
            v-model="settings.name"
            label="Name"
            outlined
            dense
            counter="100"
          />
          <template v-if="source.type === 'website'">
            <v-text-field
              v-model="settings.rootUrl"
              label="Website address"
              placeholder="https://example.com"
              outlined
              dense
            />
            <v-switch
              v-model="settings.autoPublish"
              inset
              hide-details
              class="mt-0"
              label="Publish pages as soon as they're imported"
            />
          </template>
          <v-alert
            v-if="settingsError"
            type="error"
            dense
            text
            rounded="lg"
            class="mt-4 mb-0 text-body-2"
          >
            {{ settingsError }}
          </v-alert>
        </v-card-text>
        <v-divider />
        <v-card-actions class="px-6 py-3">
          <v-spacer />
          <v-btn
            text
            :disabled="sourceBusy === 'settings'"
            @click="settingsOpen = false"
            >Cancel</v-btn
          >
          <v-btn
            color="primary"
            depressed
            :disabled="!settings.name.trim()"
            :loading="sourceBusy === 'settings'"
            @click="saveSettings"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- DELETE SOURCE -->
    <v-dialog v-model="confirmDelete" max-width="440">
      <v-card v-if="source" rounded="lg">
        <v-card-text class="pt-6 pb-2">
          <div class="d-flex align-start">
            <v-avatar color="error lighten-5" size="40" class="mr-3 flex-shrink-0">
              <v-icon color="error" size="20">$trash-2</v-icon>
            </v-avatar>
            <div class="flex-grow-1" style="min-width: 0">
            <div class="section-title mb-1">
            Delete "{{ source.name }}"?
          </div>
          <div class="text-body-2 grey--text text--darken-1">
            <template v-if="source.type === 'document'">
              Deletes the document and its
              <strong>{{ stat("itemCount") }}</strong> sections from the bot
              immediately. This can't be undone.
            </template>
            <template v-else>
              This permanently deletes the source and all
              <strong>{{ stat("itemCount") }}</strong>
              of its items. The bot stops using them right away, and this can't
              be undone.
            </template>
            To hide it from the bot for now, pause it instead.
          </div>
                    </div>
          </div>
        </v-card-text>
        <v-card-actions class="px-6 pb-5 pt-4">
          <v-spacer />
          <v-btn
            outlined
            :disabled="sourceBusy === 'delete'"
            @click="confirmDelete = false"
            >Cancel</v-btn
          >
          <v-btn
            color="error"
            depressed
            :loading="sourceBusy === 'delete'"
            @click="deleteSource"
          >
            Delete source
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- BULK DELETE -->
    <v-dialog v-model="confirmBulkDelete" max-width="440">
      <v-card rounded="lg">
        <v-card-text class="pt-6 pb-2">
          <div class="d-flex align-start">
            <v-avatar color="error lighten-5" size="40" class="mr-3 flex-shrink-0">
              <v-icon color="error" size="20">$trash-2</v-icon>
            </v-avatar>
            <div class="flex-grow-1" style="min-width: 0">
            <div class="section-title mb-1">
            {{ bulkDeleteTitle }}
          </div>
          <div class="text-body-2 grey--text text--darken-1">
            {{ bulkDeleteText }}
          </div>
                    </div>
          </div>
        </v-card-text>
        <v-card-actions class="px-6 pb-5 pt-4">
          <v-spacer />
          <v-btn
            outlined
            :disabled="bulkBusy === 'delete'"
            @click="confirmBulkDelete = false"
            >Cancel</v-btn
          >
          <v-btn
            color="error"
            depressed
            :loading="bulkBusy === 'delete'"
            @click="bulk('delete')"
          >
            {{ allSuggested ? "Reject" : "Delete" }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import apiClient from "@/service/axios";
import FaqDialog from "@/components/knowledge/FaqDialog.vue";
import FaqExtractPanel from "@/components/knowledge/FaqExtractPanel.vue";
import FaqImportDialog from "@/components/knowledge/FaqImportDialog.vue";
import ImportPanel from "@/components/knowledge/ImportPanel.vue";
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import ItemEditorDrawer from "@/components/knowledge/ItemEditorDrawer.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import DocumentStatusCard from "@/components/knowledge/DocumentStatusCard.vue";
import {
  ITEM_STATUS,
  KNOWLEDGE_API,
  apiError,
  can,
  formatDate,
  healthOf,
  isBusy,
  isFaqSource,
  isSuggested,
  loadMyPermissions,
  sourceType,
  validityOf,
  workState,
} from "@/utils/knowledge";

const POLL_MS = 3000;

const FILTERS = [
  { value: "", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "needs_review", label: "Needs review" },
  { value: "archived", label: "Archived" },
];

const BULK_DONE = {
  publish: "published",
  unpublish: "unpublished",
  archive: "archived",
  delete: "deleted",
};

const emptyNote = () => ({
  title: "",
  body: "",
  publish: true,
  failedItemId: null,
  deleteFailed: false,
});

export default {
  name: "KnowledgeSource",

  components: {
    FaqDialog,
    FaqExtractPanel,
    FaqImportDialog,
    ImportPanel,
    ItemEditorDrawer,
    EmptyState,
    ThingsToKnow,
    DocumentStatusCard,
  },

  data() {
    return {
      FILTERS,
      perms: [],

      source: null,
      loadError: "",
      sourceBusy: null,

      items: [],
      total: 0,
      itemsLoading: false,
      options: { page: 1, itemsPerPage: 20 },
      statusFilter: "",
      categoryFilter: null,
      knownCategories: [],
      search: "",
      searchTimer: null,
      pollTimer: null,

      selected: [],
      bulkBusy: null,
      confirmBulkDelete: false,

      openItemId: null,
      rowBusy: null,

      faqOpen: false,
      faqImportOpen: false,
      extractOpen: false,

      noteOpen: false,
      note: emptyNote(),
      noteSaving: false,
      noteError: "",

      settingsOpen: false,
      settings: { name: "", rootUrl: "", autoPublish: true },
      settingsError: "",

      confirmDelete: false,
    };
  },

  computed: {
    sourceId() {
      return this.$route.params.sourceId;
    },
    type() {
      return sourceType(this.source?.type);
    },
    paused() {
      return this.source?.status === "paused";
    },
    faqSource() {
      return isFaqSource(this.source);
    },
    // Document sections in document order (within the page)
    displayItems() {
      if (this.source?.type !== "document") return this.items;
      const order = (i) =>
        typeof i.data?.order === "number" ? i.data.order : Infinity;
      return [...this.items].sort((a, b) => order(a) - order(b));
    },
    allSuggested() {
      return this.selected.length > 0 && this.selected.every(isSuggested);
    },
    itemNoun() {
      if (this.source?.type === "website") return "Pages";
      if (this.source?.type === "document") return "Sections";
      return this.faqSource ? "FAQs" : "Notes";
    },
    filtering() {
      return !!(this.search || this.statusFilter || this.categoryFilter);
    },
    emptyText() {
      if (this.filtering) return "No items match these filters.";
      if (this.source?.type === "website")
        return "No pages yet. Import some above.";
      if (this.source?.type === "document") {
        return "No sections yet. They appear once the document has been read.";
      }
      return this.faqSource ? "No FAQs yet." : "No notes yet.";
    },
    headerStats() {
      return [
        { label: "Items", value: this.stat("itemCount") },
        { label: "Published", value: this.stat("publishedCount") },
        { label: "Chunks", value: this.stat("chunkCount") },
      ];
    },
    publishedPercent() {
      const total = this.stat("itemCount");
      return total
        ? Math.round((this.stat("publishedCount") / total) * 100)
        : 0;
    },
    // Live / paused / staging / being replaced
    stateChips() {
      const chips = [];
      if (this.paused) chips.push({ label: "Paused", color: "amber darken-3" });
      if (this.source?.stage === "staging")
        chips.push({ label: "Staging", color: "deep-orange" });
      if (!chips.length) chips.push({ label: "Live", color: "success" });
      if (this.source?.retiring) {
        chips.push({
          label: "Being replaced",
          color: "grey darken-1",
          outlined: true,
        });
      }
      return chips;
    },
    bulkDeleteTitle() {
      const n = this.selected.length;
      return this.allSuggested
        ? `Reject ${n} suggestions?`
        : `Delete ${n} items?`;
    },
    bulkDeleteText() {
      return this.allSuggested
        ? "The suggested FAQs are deleted. The bot never used them."
        : "The bot stops using them right away. This can't be undone.";
    },
    canBulk() {
      return (
        can(this.perms, "knowledge:publish") ||
        can(this.perms, "knowledge:delete")
      );
    },
    headers() {
      if (this.faqSource) {
        return [
          { text: "Question", value: "title", sortable: false },
          { text: "Category", value: "category", sortable: false },
          { text: "Status", value: "status", sortable: false },
          { text: "", value: "review", sortable: false, align: "end" },
          { text: "Updated", value: "updatedAt", sortable: false },
        ];
      }
      return [
        {
          text: this.source?.type === "document" ? "Section" : "Title",
          value: "title",
          sortable: false,
        },
        { text: "Status", value: "status", sortable: false },
        { text: "Chunks", value: "chunkCount", sortable: false, align: "end" },
        { text: "Updated", value: "updatedAt", sortable: false },
      ];
    },
  },

  watch: {
    options: {
      handler() {
        this.loadItems();
      },
      deep: true,
    },
    statusFilter() {
      this.resetPage();
    },
    categoryFilter() {
      this.resetPage();
    },
    search() {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(this.resetPage, 350);
    },
    // The same component is reused when moving to another source
    sourceId(id, old) {
      if (!id || id === old) return;
      this.source = null;
      this.items = [];
      this.total = 0;
      this.openItemId = null;
      this.statusFilter = "";
      this.categoryFilter = null;
      this.knownCategories = [];
      this.search = "";
      this.loadSource();
      this.resetPage();
    },
  },

  created() {
    this.loadSource();
    loadMyPermissions()
      .then((p) => (this.perms = p))
      .catch(() => {});
  },

  beforeDestroy() {
    clearTimeout(this.pollTimer);
    clearTimeout(this.searchTimer);
  },

  methods: {
    alternatesOf(item) {
      return (item.type === "faq" && item.data?.alternates?.length) || 0;
    },

    can,
    formatDate,
    isSuggested,
    healthOf,
    validityOf,
    validityTitle: (item) =>
      validityOf(item)?.expired
        ? "Hidden from the bot: its valid-until date has passed"
        : "",
    statusOf: (item) => ITEM_STATUS[item.status] || ITEM_STATUS.draft,

    // Soft pill tone for a Vuetify colour name ("success", "amber darken-3"…)
    colorTone(color) {
      const name = String(color || "").split(" ")[0];
      if (["success", "green", "teal"].includes(name)) return "good";
      if (["error", "red", "pink"].includes(name)) return "bad";
      if (["amber", "orange", "warning"].includes(name)) return "warn";
      if (name === "deep-orange") return "orange";
      if (["primary", "blue", "indigo", "info", "light-blue", "cyan"].includes(name)) return "info";
      if (["deep-purple", "purple"].includes(name)) return "violet";
      return "muted";
    },
    workOf: (item) => workState(item),

    stat(key) {
      return this.source?.stats?.[key] ?? 0;
    },

    async loadSource() {
      this.loadError = "";
      try {
        const { data } = await apiClient.get(
          `${KNOWLEDGE_API}/sources/${this.sourceId}`,
        );
        this.source = data.data;
        // Arrived from "Add as note instead" on a failed page
        const { note, failed } = this.$route.query;
        if (note !== undefined) {
          this.$router.replace({ query: {} }).catch(() => {});
          if (this.source.type !== "website")
            this.openNote(String(note), failed || null);
        }
      } catch (err) {
        this.loadError = apiError(err, "Failed to load this source");
      }
    },

    resetPage() {
      this.selected = [];
      if (this.options.page !== 1) this.options = { ...this.options, page: 1 };
      else this.loadItems();
    },

    async loadItems({ quiet = false } = {}) {
      clearTimeout(this.pollTimer);
      if (!quiet) this.itemsLoading = true;
      const { page, itemsPerPage } = this.options;
      try {
        const { data } = await apiClient.get(
          `${KNOWLEDGE_API}/sources/${this.sourceId}/items`,
          {
            params: {
              status: this.statusFilter || undefined,
              search: this.search || undefined,
              category: this.categoryFilter || undefined,
              limit: itemsPerPage,
              offset: (page - 1) * itemsPerPage,
            },
          },
        );
        this.items = data.data.items || [];
        this.total = data.data.total || 0;
        // Categories seen so far feed the filter and the FAQ editors
        const seen = new Set(this.knownCategories);
        this.items.forEach(
          (i) => i.data?.category && seen.add(i.data.category),
        );
        this.knownCategories = [...seen].sort((a, b) => a.localeCompare(b));
        // Keep selections that are still on the page, with fresh data
        const ids = new Set(this.selected.map((s) => s._id));
        this.selected = this.items.filter((i) => ids.has(i._id));
      } catch (err) {
        if (!quiet) this.$toast.error(apiError(err, "Failed to load items"));
      } finally {
        this.itemsLoading = false;
      }
      // Imports and indexing finish in the background
      if (this.items.some(isBusy)) {
        this.pollTimer = setTimeout(
          () => this.refresh({ quiet: true }),
          POLL_MS,
        );
      }
    },

    refresh({ quiet = false } = {}) {
      this.loadItems({ quiet });
      this.loadSource();
    },

    onImported() {
      if (this.statusFilter) this.statusFilter = "";
      else this.refresh();
    },

    async togglePause() {
      const pause = !this.paused;
      this.sourceBusy = "pause";
      try {
        await apiClient.post(
          `${KNOWLEDGE_API}/sources/${this.sourceId}/${
            pause ? "pause" : "resume"
          }`,
        );
        this.source.status = pause ? "paused" : "active";
        this.$toast.success(
          pause ? "Paused. The bot no longer uses this source." : "Resumed",
        );
      } catch (err) {
        this.$toast.error(apiError(err, "Failed to update the source"));
      } finally {
        this.sourceBusy = null;
      }
    },

    openSettings() {
      this.settings = {
        name: this.source.name,
        rootUrl: this.source.config?.rootUrl || "",
        autoPublish: this.source.config?.autoPublish !== false,
      };
      this.settingsError = "";
      this.settingsOpen = true;
    },

    async saveSettings() {
      this.sourceBusy = "settings";
      this.settingsError = "";
      const body = { name: this.settings.name.trim() };
      if (this.source.type === "website") {
        body.config = {
          rootUrl: this.settings.rootUrl.trim(),
          autoPublish: this.settings.autoPublish,
        };
      }
      try {
        const { data } = await apiClient.patch(
          `${KNOWLEDGE_API}/sources/${this.sourceId}`,
          body,
        );
        this.source = { ...this.source, ...data.data };
        this.settingsOpen = false;
        this.$toast.success("Saved");
      } catch (err) {
        this.settingsError = apiError(err, "Failed to save");
      } finally {
        this.sourceBusy = null;
      }
    },

    async deleteSource() {
      this.sourceBusy = "delete";
      try {
        const { data } = await apiClient.delete(
          `${KNOWLEDGE_API}/sources/${this.sourceId}`,
        );
        this.$toast.success(
          `Deleted "${this.source.name}" and ${data.data?.items ?? 0} items`,
        );
        this.$router.push("/dashboard/knowledge");
      } catch (err) {
        this.$toast.error(apiError(err, "Failed to delete the source"));
        this.sourceBusy = null;
      }
    },

    // failedItemId: the page this note replaces ("Add as note instead")
    openNote(title = "", failedItemId = null) {
      this.note = {
        ...emptyNote(),
        title,
        failedItemId,
        deleteFailed: !!failedItemId,
      };
      this.note.publish = can(this.perms, "knowledge:publish");
      this.noteError = "";
      this.noteOpen = true;
    },

    // A page that can't be imported (blocked, too little text...) becomes a
    // note in a manual source, created if the client has none yet.
    async addAsNote({ title, failedItemId }) {
      this.openItemId = null;
      if (this.source.type === "manual") {
        this.openNote(title, failedItemId);
        return;
      }
      try {
        const { data } = await apiClient.get(`${KNOWLEDGE_API}/sources`);
        let target = (data.data || []).find((s) => s.type === "manual");
        if (!target) {
          const created = await apiClient.post(`${KNOWLEDGE_API}/sources`, {
            type: "manual",
            name: "Notes",
          });
          target = created.data.data;
        }
        this.$router.push({
          path: `/dashboard/knowledge/${target._id}`,
          query: { note: title, failed: failedItemId },
        });
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't open a notes source"));
      }
    },

    async saveNote() {
      this.noteSaving = true;
      this.noteError = "";
      try {
        await apiClient.post(
          `${KNOWLEDGE_API}/sources/${this.sourceId}/items`,
          {
            title: this.note.title.trim() || undefined,
            body: this.note.body.trim(),
            publish: this.note.publish,
          },
        );
        this.noteOpen = false;
        this.$toast.success(
          this.note.publish
            ? "Note added and publishing"
            : "Note added as a draft",
        );
        // Only once the note is saved; if this fails the page simply stays
        if (
          this.note.failedItemId &&
          this.note.deleteFailed &&
          can(this.perms, "knowledge:delete")
        ) {
          try {
            await apiClient.delete(
              `${KNOWLEDGE_API}/items/${this.note.failedItemId}`,
            );
            this.$toast.success("Deleted the page that failed");
          } catch (err) {
            this.$toast.error(
              apiError(
                err,
                "The note was added, but the failed page couldn't be deleted",
              ),
            );
          }
        }
        this.refresh();
      } catch (err) {
        this.noteError = apiError(err, "Failed to add the note");
      } finally {
        this.noteSaving = false;
      }
    },

    // Approve (publish) or reject (delete) one suggested FAQ from the table
    async review(item, action) {
      this.rowBusy = item._id + action;
      try {
        if (action === "delete")
          await apiClient.delete(`${KNOWLEDGE_API}/items/${item._id}`);
        else await apiClient.post(`${KNOWLEDGE_API}/items/${item._id}/publish`);
        this.$toast.success(
          action === "delete" ? "Suggestion rejected" : "Approved",
        );
        this.refresh({ quiet: true });
      } catch (err) {
        this.$toast.error(
          apiError(
            err,
            action === "delete" ? "Failed to reject" : "Failed to approve",
          ),
        );
      } finally {
        this.rowBusy = null;
      }
    },

    async bulk(action) {
      this.bulkBusy = action;
      try {
        const { data } = await apiClient.post(`${KNOWLEDGE_API}/items/bulk`, {
          ids: this.selected.map((i) => i._id),
          action,
        });
        const { done = 0, failed = [] } = data.data || {};
        if (failed.length) {
          this.$toast.warning(
            `${done} ${BULK_DONE[action]}, ${failed.length} failed: ${failed[0].error}`,
          );
        } else {
          this.$toast.success(
            `${done} item${done === 1 ? "" : "s"} ${BULK_DONE[action]}`,
          );
        }
        this.confirmBulkDelete = false;
        this.selected = [];
        this.refresh();
      } catch (err) {
        this.$toast.error(apiError(err, "Bulk action failed"));
      } finally {
        this.bulkBusy = null;
      }
    },
  },
};
</script>

<style scoped>
.back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 16px;
  color: var(--text-3) !important;
  font-size: 14px;
  text-decoration: none;
  transition: color var(--duration) var(--ease);
}

.back:hover {
  color: var(--text) !important;
}

.back .v-icon {
  color: inherit !important;
}

/* Header */
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
}

.head__icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background-color: var(--surface-2);
}

.head__text {
  flex: 1;
  min-width: 220px;
}

.head__title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.head__title {
  margin: 0 4px 0 0;
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 36px;
  font-weight: 400;
  letter-spacing: -0.01em;
  color: var(--heading);
}

.head__meta {
  margin-top: 2px;
  color: var(--text-3);
  font-size: 14px;
}

.head__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.head ::v-deep .head__delete:hover {
  color: var(--error) !important;
}

/* Stats line + bar */
.stats {
  margin-bottom: 20px;
}

.stats__line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  margin-bottom: 8px;
  color: var(--text-2);
  font-size: 14px;
}

.stats__line strong {
  color: var(--text);
  font-weight: 600;
}

.stats__sep {
  color: var(--border-strong);
}

.bar {
  height: 6px;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background-color: var(--surface-2);
}

.bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background-color: var(--success);
  transition: width 300ms var(--ease);
}

/* State notes */
.note {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  margin-bottom: 16px;
  padding: 12px 14px 12px 16px;
  border-radius: var(--radius-lg);
  font-size: 14px;
}

.note__icon {
  color: inherit !important;
}

.note__text {
  flex: 1;
  min-width: 200px;
  color: var(--text);
}

.note__btn {
  background-color: var(--surface) !important;
}

.note--warn {
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.note--orange {
  background-color: var(--orange-soft);
  color: var(--orange-text);
}

.note--muted {
  background-color: var(--surface-2);
  color: var(--text-3);
}

/* Items card */
.items__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  padding: 16px 20px 8px;
}

.count {
  margin-left: 8px;
  padding: 1px 8px;
  border-radius: var(--radius-pill);
  background-color: var(--surface-2);
  color: var(--text-2);
  font-size: 12px;
  font-weight: 600;
}

.tabs {
  display: flex;
  gap: 2px;
  width: fit-content;
  max-width: 100%;
  padding: 4px;
  overflow-x: auto;
  border-radius: var(--radius-pill);
  background-color: var(--surface-2);
  scrollbar-width: none;
}

.tabs::-webkit-scrollbar {
  display: none;
}

.tab {
  flex-shrink: 0;
  min-height: 32px;
  padding: 0 14px;
  border-radius: var(--radius-pill);
  color: var(--text-3);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color var(--duration) var(--ease), color var(--duration) var(--ease);
}

.tab:hover {
  color: var(--text);
}

.tab--on,
.tab--on:hover {
  background-color: var(--surface);
  color: var(--text);
  box-shadow: 0 1px 2px rgba(24, 24, 27, 0.08);
}

.tab:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.bulk {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  margin: 0 16px 12px;
  padding: 4px 8px 4px 14px;
  border-radius: 12px;
  background-color: var(--surface-2);
}

.bulk .v-icon {
  color: var(--text) !important;
}

.bulk__count {
  margin-right: 10px;
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
}

/* Pills */
.pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 6px 0;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 9px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
}

.pill .v-icon {
  color: inherit !important;
}

.pill__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: currentColor;
}

.tone--good {
  background-color: var(--success-soft);
  color: var(--success-text);
}

.tone--bad {
  background-color: var(--error-soft);
  color: var(--error-text);
}

.tone--warn {
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.tone--orange {
  background-color: var(--orange-soft);
  color: var(--orange-text);
}

.tone--info {
  background-color: var(--info-soft);
  color: var(--info-text);
}

.tone--violet {
  background-color: var(--violet-soft);
  color: var(--violet-text);
}

.tone--muted {
  background-color: var(--surface-2);
  color: var(--text-2);
}



/* Clickable rows */
.items ::v-deep tbody tr {
  cursor: pointer;
}
</style>
