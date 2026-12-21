<template>
  <div>
    <!-- HEADER -->
    <PageHeader title="Knowledge" subtitle="Everything your bot knows, grouped into sources.">
      <v-btn small text to="/dashboard/knowledge-gap">
        <v-icon left size="14">$message-circle-question-mark</v-icon>
        Unanswered
      </v-btn>
      <v-btn v-if="can(perms, 'knowledge:write')" small outlined @click="uploadOpen = true">
        <v-icon left size="14">$upload</v-icon>
        Upload document
      </v-btn>
      <v-btn v-if="can(perms, 'knowledge:write')" small depressed color="primary" @click="openCreate">
        <v-icon left size="14">$plus</v-icon>
        New source
      </v-btn>
    </PageHeader>

    <!-- PROBLEMS -->
    <div v-if="problemCount" class="problems" :class="summary.blocker ? 'problems--bad' : 'problems--warn'">
      <v-icon size="18" class="problems__icon">$triangle-alert</v-icon>
      <div class="problems__text">
        <strong>
          {{ problemCount }} problem{{ problemCount === 1 ? "" : "s" }} need{{ problemCount === 1 ? "s" : "" }}
          attention.
        </strong>
        <template v-if="summary.blocker">
          {{ summary.blocker }} item{{ summary.blocker === 1 ? " isn't" : "s aren't" }}
          live until {{ summary.blocker === 1 ? "it's" : "they're" }} reviewed.
        </template>
      </div>
      <v-btn small outlined class="problems__btn" to="/dashboard/knowledge/issues">
        Review issues
        <v-icon right size="14">$arrow-right</v-icon>
      </v-btn>
    </div>

    <ActiveNoticeStrip />

    <KnowledgeHealthCard :permissions="perms" class="mb-8" @checked="loadSummary" />

    <ThingsToKnow feature="knowledge" />

    <!-- SOURCES HEADING -->
    <div v-if="sources.length" class="section-head">
      <h2 class="section-title">Sources</h2>
      <span class="muted tabular">
        {{ sources.length }} source{{ sources.length === 1 ? "" : "s" }} ·
        {{ totals.items.toLocaleString() }} items · {{ totals.published.toLocaleString() }} published
      </span>
    </div>

    <p v-if="can(perms, 'settings:manage')" class="muted mb-4">
      Adding products and prices?
      <router-link to="/dashboard/integration?section=api-config&tab=product-api">Go to Products</router-link>
    </p>

    <!-- LOADING -->
    <SkeletonView v-if="loading && !sources.length" variant="cards" :rows="6" />

    <!-- ERROR -->
    <div v-else-if="loadError" class="problems problems--bad">
      <v-icon size="18" class="problems__icon">$circle-alert</v-icon>
      <div class="problems__text">{{ loadError }}</div>
      <v-btn small outlined class="problems__btn" @click="load">
        <v-icon left size="14">$refresh-cw</v-icon>
        Retry
      </v-btn>
    </div>

    <!-- EMPTY -->
    <v-card v-else-if="!sources.length" outlined>
      <EmptyState
        icon="$folder-open"
        title="No sources yet"
        text="Import your website, upload a document, add FAQs, or write notes for facts that aren't online."
      >
        <v-btn v-if="can(perms, 'knowledge:write')" depressed color="primary" @click="openCreate">
          <v-icon left size="16">$plus</v-icon>
          Add your first source
        </v-btn>
        <v-btn v-if="can(perms, 'knowledge:write')" outlined @click="uploadOpen = true">
          <v-icon left size="16">$upload</v-icon>
          Upload document
        </v-btn>
      </EmptyState>
    </v-card>

    <!-- SOURCES -->
    <div v-else class="grid">
      <v-card
        v-for="source in sources"
        :key="source._id"
        outlined
        class="src"
        :to="`/dashboard/knowledge/${source._id}`"
      >
        <!-- Title -->
        <div class="src__head">
          <span class="src__icon">
            <v-icon :color="typeOf(source).color" size="20">{{ typeOf(source).icon }}</v-icon>
          </span>
          <div class="min-w-0">
            <div class="src__name text-truncate" :title="source.name">{{ source.name }}</div>
            <div class="src__meta text-truncate">
              {{ typeOf(source).label }}
              <template v-if="source.document">
                · {{ source.document.fileName }} · {{ kindOf(source) }} · v{{ source.document.latestVersion }}
              </template>
              <template v-else-if="source.config && source.config.rootUrl">
                · {{ source.config.rootUrl }}
              </template>
            </div>
          </div>
        </div>

        <!-- State -->
        <div class="src__pills">
          <span
            v-for="chip in stateChips(source)"
            :key="chip.label"
            class="pill"
            :class="`tone--${chipTone(chip.label)}`"
          >
            <span v-if="chip.label === 'Live'" class="pill__dot" />
            {{ chip.label }}
          </span>
          <span
            v-if="docStatus(source)"
            class="pill tone--muted"
            :title="source.document.error || ''"
          >
            <v-icon v-if="docStatus(source).busy" size="11" class="icon-spin">$loader-circle</v-icon>
            {{ docStatus(source).label }}
          </span>
        </div>

        <!-- Published -->
        <div class="src__progress">
          <div class="src__progress-text">
            <span class="tabular">
              <strong>{{ stat(source, "publishedCount").toLocaleString() }}</strong>
              of {{ stat(source, "itemCount").toLocaleString() }} published
            </span>
            <span class="muted tabular">{{ stat(source, "chunkCount").toLocaleString() }} chunks</span>
          </div>
          <div
            class="bar"
            role="progressbar"
            :aria-valuenow="publishedPercent(source)"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-label="`${publishedPercent(source)}% published`"
          >
            <span :style="{ width: `${publishedPercent(source)}%` }" />
          </div>
        </div>

        <!-- Footer -->
        <div class="src__foot">
          <span class="muted text-truncate">
            Updated {{ formatDate((source.stats && source.stats.lastSyncedAt) || source.updatedAt) }}
          </span>
          <v-spacer />
          <v-tooltip v-if="can(perms, 'knowledge:publish')" bottom>
            <template #activator="{ on, attrs }">
              <v-btn
                icon
                small
                v-bind="attrs"
                :loading="busyId === source._id"
                :aria-label="source.status === 'paused' ? 'Resume source' : 'Pause source'"
                v-on="on"
                @click.prevent.stop="togglePause(source)"
              >
                <v-icon size="16">{{ source.status === "paused" ? "$play" : "$pause" }}</v-icon>
              </v-btn>
            </template>
            {{ source.status === "paused" ? "Resume: the bot uses it again" : "Pause: hide it from the bot" }}
          </v-tooltip>
          <v-tooltip v-if="can(perms, 'knowledge:delete')" bottom>
            <template #activator="{ on, attrs }">
              <v-btn
                icon
                small
                class="src__delete"
                v-bind="attrs"
                aria-label="Delete source"
                v-on="on"
                @click.prevent.stop="deleting = source"
              >
                <v-icon size="16">$trash-2</v-icon>
              </v-btn>
            </template>
            Delete source
          </v-tooltip>
        </div>
      </v-card>
    </div>

    <!-- NEW SOURCE -->
    <v-dialog v-model="createOpen" max-width="520">
      <v-card rounded="lg">
        <v-card-title class="text-h6 font-weight-bold">New source</v-card-title>
        <v-card-subtitle class="text-body-2">
          Choose what kind of knowledge you want to add.
        </v-card-subtitle>
        <v-card-text>
          <v-item-group v-model="draft.type" mandatory class="mb-4">
            <v-row dense>
              <v-col v-for="(help, type) in TYPE_HELP" :key="type" cols="4">
                <v-item v-slot="{ active, toggle }" :value="type">
                  <button
                    type="button"
                    class="type-tile"
                    :class="{ 'type-tile--on': active }"
                    :aria-pressed="String(active)"
                    @click="toggle"
                  >
                    <v-icon :color="sourceType(type).color" size="22">
                      {{ sourceType(type).icon }}
                    </v-icon>
                    <span>{{ TYPE_LABEL[type] }}</span>
                  </button>
                </v-item>
              </v-col>
            </v-row>
          </v-item-group>

          <p class="type-help">{{ TYPE_HELP[draft.type] }}</p>

          <v-text-field
            v-model="draft.name"
            label="Name"
            :placeholder="NAME_PLACEHOLDER[draft.type]"
            outlined
            dense
            counter="100"
          />
          <template v-if="draft.type === 'website'">
            <v-text-field
              v-model="draft.rootUrl"
              label="Website address (optional)"
              placeholder="https://example.com"
              outlined
              dense
            />
            <v-switch
              v-model="draft.autoPublish"
              inset
              hide-details
              class="mt-0"
              label="Publish pages as soon as they're imported"
            />
          </template>
          <v-alert
            v-if="createError"
            type="error"
            dense
            text
            rounded="lg"
            class="mt-4 mb-0 text-body-2"
          >
            {{ createError }}
          </v-alert>
        </v-card-text>
        <v-divider />
        <v-card-actions class="px-6 py-3">
          <v-spacer />
          <v-btn outlined :disabled="creating" @click="createOpen = false">
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            depressed
            :disabled="!draft.name.trim()"
            :loading="creating"
            @click="create"
          >
            Create source
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- DELETE SOURCE -->
    <v-dialog :value="!!deleting" max-width="440" @input="deleting = null">
      <v-card v-if="deleting" rounded="lg">
        <v-card-text class="pt-6">
          <div class="section-title mb-2">Delete "{{ deleting.name }}"?</div>
          <div class="text-body-2 grey--text text--darken-1">
            <template v-if="deleting.type === 'document'">
              Deletes the document and its
              <strong>{{ stat(deleting, "itemCount") }}</strong> sections from
              the bot immediately. This can't be undone.
            </template>
            <template v-else>
              This permanently deletes the source and all
              <strong>{{ stat(deleting, "itemCount") }}</strong> of its items.
              The bot stops using them right away, and this can't be undone.
            </template>
            To hide it from the bot for now, pause it instead.
          </div>
        </v-card-text>
        <v-card-actions class="px-6 pb-5 pt-2">
          <v-spacer />
          <v-btn outlined :disabled="busyId === deleting._id" @click="deleting = null">
            Cancel
          </v-btn>
          <v-btn
            color="error"
            depressed
            :loading="busyId === deleting._id"
            @click="remove(deleting)"
          >
            Delete source
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <DocumentUploadDialog
      v-model="uploadOpen"
      :can-publish="can(perms, 'knowledge:publish')"
      @uploaded="(s) => $router.push(`/dashboard/knowledge/${s._id}`)"
    />
  </div>
</template>

<script>
import apiClient from "@/service/axios";
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import DocumentUploadDialog from "@/components/knowledge/DocumentUploadDialog.vue";
import KnowledgeHealthCard from "@/components/knowledge/KnowledgeHealthCard.vue";
import ActiveNoticeStrip from "@/components/knowledge/ActiveNoticeStrip.vue";
import {
  DOCUMENT_KINDS,
  DOCUMENT_STATUS,
  KNOWLEDGE_API,
  apiError,
  can,
  formatDate,
  loadIssueSummary,
  loadMyPermissions,
  sourceType,
} from "@/utils/knowledge";
import SkeletonView from "@/components/ui/SkeletonView.vue";

const TYPE_HELP = {
  website:
    "Import pages from your site by URL, sitemap, or file. Each page is read once when you import it.",
  faq: "Questions and exact answers. The bot gives these answers ahead of website text. Add them by hand, import a CSV, or let the AI suggest them from your website.",
  manual:
    "Write facts that aren't on your website, like policies, timings, or contact details.",
};

// Short names for the New source type picker
const TYPE_LABEL = { website: "Website", faq: "FAQs", manual: "Notes" };

const NAME_PLACEHOLDER = {
  website: "Main website",
  faq: "Customer FAQs",
  manual: "Policies",
};

const emptyDraft = () => ({
  type: "website",
  name: "",
  rootUrl: "",
  autoPublish: true,
});

export default {
  name: "KnowledgeSources",

  components: {
    SkeletonView,
    ThingsToKnow,
    DocumentUploadDialog,
    KnowledgeHealthCard,
    ActiveNoticeStrip,
    PageHeader,
    EmptyState,
  },

  data() {
    return {
      TYPE_HELP,
      TYPE_LABEL,
      NAME_PLACEHOLDER,
      perms: [],
      summary: null,
      sources: [],
      loading: false,
      loadError: "",
      busyId: null,

      createOpen: false,
      creating: false,
      createError: "",
      draft: emptyDraft(),

      deleting: null,
      uploadOpen: false,
      pollTimer: null,
    };
  },

  computed: {
    // Totals for the "Sources" heading
    totals() {
      const sum = (key) => this.sources.reduce((n, src) => n + this.stat(src, key), 0);
      return { items: sum("itemCount"), published: sum("publishedCount") };
    },

    problemCount() {
      return this.summary
        ? (this.summary.blocker || 0) + (this.summary.warning || 0)
        : 0;
    },
  },

  created() {
    this.load();
    this.loadSummary();
    loadMyPermissions()
      .then((p) => (this.perms = p))
      .catch(() => {});
  },

  beforeDestroy() {
    clearTimeout(this.pollTimer);
  },

  methods: {
    can,
    formatDate,
    typeOf: (source) => sourceType(source.type),
    sourceType,
    stat: (source, key) => source.stats?.[key] ?? 0,
    kindOf: (source) =>
      DOCUMENT_KINDS[source.document?.kind] || source.document?.kind,
    docStatus: (source) =>
      source.document ? DOCUMENT_STATUS[source.document.status] || null : null,

    async loadSummary() {
      this.summary = await loadIssueSummary();
    },

    // Pill colour for a state chip (see stateChips)
    chipTone(label) {
      return { Live: "good", Paused: "warn", Staging: "orange" }[label] || "muted";
    },

    publishedPercent(source) {
      const total = this.stat(source, "itemCount");
      return total
        ? Math.round((this.stat(source, "publishedCount") / total) * 100)
        : 0;
    },

    // Live / paused / staging / being replaced
    stateChips(source) {
      const chips = [];
      if (source.status === "paused") {
        chips.push({ label: "Paused", color: "amber darken-3" });
      } else if (source.stage === "staging") {
        chips.push({ label: "Staging", color: "deep-orange" });
      } else {
        chips.push({ label: "Live", color: "success" });
      }
      if (source.status === "paused" && source.stage === "staging") {
        chips.push({ label: "Staging", color: "deep-orange" });
      }
      if (source.retiring) {
        chips.push({
          label: "Being replaced",
          color: "grey darken-1",
          outlined: true,
        });
      }
      return chips;
    },

    async load() {
      this.loading = true;
      this.loadError = "";
      try {
        const { data } = await apiClient.get(`${KNOWLEDGE_API}/sources`);
        this.sources = data.data || [];
      } catch (err) {
        this.loadError = apiError(err, "Failed to load your knowledge sources");
      } finally {
        this.loading = false;
      }
      // Documents being read: refresh until they're done
      clearTimeout(this.pollTimer);
      if (this.sources.some((s) => s.document?.status === "processing")) {
        this.pollTimer = setTimeout(this.load, 5000);
      }
    },

    openCreate() {
      this.draft = emptyDraft();
      this.createError = "";
      this.createOpen = true;
    },

    async create() {
      this.creating = true;
      this.createError = "";
      const { type, name, rootUrl, autoPublish } = this.draft;
      try {
        const { data } = await apiClient.post(`${KNOWLEDGE_API}/sources`, {
          type,
          name: name.trim(),
          ...(type === "website"
            ? { config: { rootUrl: rootUrl.trim(), autoPublish } }
            : {}),
        });
        this.createOpen = false;
        this.$router.push(`/dashboard/knowledge/${data.data._id}`);
      } catch (err) {
        this.createError = apiError(err, "Failed to create the source");
      } finally {
        this.creating = false;
      }
    },

    async togglePause(source) {
      const pause = source.status !== "paused";
      this.busyId = source._id;
      try {
        await apiClient.post(
          `${KNOWLEDGE_API}/sources/${source._id}/${pause ? "pause" : "resume"}`
        );
        source.status = pause ? "paused" : "active";
        this.$toast.success(
          pause ? "Paused. The bot no longer uses this source." : "Resumed"
        );
      } catch (err) {
        this.$toast.error(apiError(err, "Failed to update the source"));
      } finally {
        this.busyId = null;
      }
    },

    async remove(source) {
      this.busyId = source._id;
      try {
        const { data } = await apiClient.delete(
          `${KNOWLEDGE_API}/sources/${source._id}`
        );
        this.sources = this.sources.filter((s) => s._id !== source._id);
        this.deleting = null;
        this.$toast.success(`Deleted ${data.data?.items ?? 0} items`);
      } catch (err) {
        this.$toast.error(apiError(err, "Failed to delete the source"));
      } finally {
        this.busyId = null;
      }
    },
  },
};
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}

/* Problems / error bar */
.problems {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
  margin-bottom: 16px;
  padding: 12px 14px 12px 16px;
  border-radius: var(--radius-lg);
  font-size: 14px;
}

.problems--warn {
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.problems--bad {
  background-color: var(--error-soft);
  color: var(--error-text);
}

.problems__icon {
  color: inherit !important;
}

.problems__text {
  flex: 1;
  min-width: 200px;
  color: var(--text);
}

.problems__btn {
  background-color: var(--surface) !important;
}

/* Sources */
.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  margin-bottom: 12px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.src {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 18px 10px;
}

.src__head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.src__icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background-color: var(--surface-2);
}

.src__name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.src__meta {
  color: var(--text-3);
  font-size: 13px;
}

.src__pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 1px 10px;
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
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

.tone--warn {
  background-color: var(--warning-soft);
  color: var(--warning-text);
}

.tone--orange {
  background-color: var(--orange-soft);
  color: var(--orange-text);
}


.tone--muted {
  background-color: var(--surface-2);
  color: var(--text-2);
}

.src__progress-text {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
  color: var(--text-2);
  font-size: 13px;
}

.src__progress-text strong {
  color: var(--text);
  font-weight: 600;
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

.src__foot {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.src ::v-deep .src__delete:hover {
  color: var(--error) !important;
}

/* New source: type picker */
.type-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 100%;
  min-height: 84px;
  padding: 12px 6px;
  border: 1px solid var(--border);
  border-radius: 12px;
  color: var(--text-2);
  font-size: 14px;
  font-weight: 500;
  transition: border-color var(--duration) var(--ease), background-color var(--duration) var(--ease);
}

.type-tile:hover {
  border-color: var(--border-strong);
}

.type-tile--on,
.type-tile--on:hover {
  border-color: var(--accent);
  background-color: var(--surface-2);
  color: var(--text);
  box-shadow: inset 0 0 0 1px var(--accent);
}

.type-tile:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.type-help {
  margin: 0 0 20px;
  padding: 10px 14px;
  border-radius: 12px;
  background-color: var(--surface-2);
  color: var(--text-2);
  font-size: 14px;
}

@media (max-width: 599px) {
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
