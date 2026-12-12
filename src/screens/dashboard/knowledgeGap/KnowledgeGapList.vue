<template>
  <div>
    <!-- HEADER -->
    <PageHeader
      title="Unanswered questions"
      subtitle="Questions the bot couldn't answer. Answer once and it learns it as an FAQ."
    >
      <v-btn outlined :loading="loading" @click="loadGaps">
        <v-icon left size="16">$refresh-cw</v-icon>
        Refresh
      </v-btn>
    </PageHeader>

    <ThingsToKnow feature="knowledge-gap" />

    <!-- FILTERS -->
    <div class="mb-3">
      <v-row dense align="center">
        <v-col cols="12" md="auto" class="overflow-x-auto">
          <v-btn-toggle
            v-model="status"
            mandatory
            dense
            color="primary"
            @change="applyFilters"
          >
            <v-btn
              v-for="f in STATUS_FILTERS"
              :key="f.value"
              :value="f.value"
              small
            >
              {{ f.label }}
            </v-btn>
          </v-btn-toggle>
        </v-col>
        <v-spacer />
        <v-col cols="12" md="5" lg="4">
          <v-text-field
            v-model="search"
            placeholder="Search questions, press Enter"
            aria-label="Search questions, press Enter"
            outlined
            dense
            clearable
            hide-details
            @keyup.enter="applyFilters"
            @click:clear="clearSearch"
          />
        </v-col>
      </v-row>
    </div>

    <div class="d-flex align-center mb-2 px-1">
      <span class="text-caption font-weight-bold text-uppercase grey--text">
        {{ total }} question{{ total === 1 ? "" : "s" }}
      </span>
      <v-spacer />
      <v-btn
        v-if="filtersActive"
        x-small
        text
        color="grey darken-1"
        @click="resetFilters"
      >
        <v-icon left size="12">$x</v-icon>
        Reset filters
      </v-btn>
    </div>

    <!-- LIST -->
    <v-data-iterator
      :items="rows"
      :loading="loading"
      :options.sync="options"
      :server-items-length="total"
      :items-per-page="limit"
      :footer-props="{ itemsPerPageOptions: [10, 20, 50] }"
      item-key="_id"
    >
      <template #loading>
        <v-card outlined rounded="lg" class="pa-2 mb-3">
          <v-skeleton-loader v-for="n in 4" :key="n" type="list-item-two-line" />
        </v-card>
      </template>

      <template #no-data>
        <v-card outlined rounded="lg" class="mb-3">
          <EmptyState
            :icon="filtersActive ? '$search' : '$circle-check'"
            :title="filtersActive ? 'No questions match' : 'No unanswered questions'"
            :text="
              filtersActive
                ? 'Try a different status or search.'
                : 'When the bot can\'t answer something, it shows up here for you to answer once.'
            "
          >
            <v-btn v-if="filtersActive" small outlined @click="resetFilters">
              Reset filters
            </v-btn>
          </EmptyState>
        </v-card>
      </template>

      <template #default="{ items }">
        <v-card outlined rounded="lg" class="mb-3 gap-list">
          <div
            v-for="item in items"
            :key="item._id"
            class="gap-row"
            role="button"
            tabindex="0"
            @click="openGap(item)"
            @keyup.enter="openGap(item)"
          >
            <div class="gap-row__main">
              <div class="gap-row__question text-break">
                {{ item.question }}
              </div>
              <div class="gap-row__meta">
                <span class="ui-pill text-capitalize" :class="statusPill(item.status)">
                  {{ item.status }}
                </span>
                <span v-if="item.phone" class="d-inline-flex align-center">
                  <v-icon size="12" class="mr-1">$phone</v-icon>
                  {{ item.phone }}
                </span>
                <span class="d-inline-flex align-center">
                  <v-icon size="12" class="mr-1">$clock</v-icon>
                  {{ formatDate(item.createdAt) }}
                </span>
              </div>
            </div>

            <div class="gap-row__actions" @click.stop>
              <v-btn
                small
                text
                :disabled="item.status === 'deferred'"
                @click="openDeferDialog(item)"
              >
                Defer
              </v-btn>
              <v-btn
                small
                :outlined="item.status !== 'pending'"
                :depressed="item.status === 'pending'"
                :color="item.status === 'pending' ? 'primary' : undefined"
                @click="openGap(item)"
              >
                {{ item.status === "pending" ? "Answer" : "View" }}
                <v-icon right size="14">$arrow-right</v-icon>
              </v-btn>
            </div>
          </div>
        </v-card>
      </template>

      <template #[`footer.page-text`]>
        <span class="text-caption grey--text"
          >{{ pageStart }} - {{ pageEnd }} of {{ total }}</span
        >
      </template>
    </v-data-iterator>

    <!-- DEFER -->
    <ConfirmDialog
      v-model="deferDialog"
      title="Defer this question?"
      confirm-label="Yes, defer"
      color="warning"
      icon="$clock"
      :loading="deferLoading"
      @confirm="confirmDefer"
    >
      <span v-if="selectedGap" class="d-block font-italic text-break mb-2">
        "{{ selectedGap.question }}"
      </span>
      It's marked as <strong>Deferred</strong> and leaves the pending list.
    </ConfirmDialog>

    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      :timeout="2000"
      top
      right
    >
      {{ snackbar.text }}
      <template v-slot:action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snackbar.show = false">Close</v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script>
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import ConfirmDialog from "@/components/team/ConfirmDialog.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import apiClient from "@/service/axios";

// "" asks the server for every status (the param is left out)
const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "answered", label: "Answered" },
  { value: "deferred", label: "Deferred" },
];

const STATUS_TONE = {
  pending: {
    color: "amber",
    chip: "amber darken-3",
    icon: "$message-circle-question-mark",
  },
  answered: { color: "green", chip: "success", icon: "$circle-check" },
  deferred: { color: "grey", chip: "grey", icon: "$clock" },
};

export default {
  components: { ThingsToKnow, ConfirmDialog, PageHeader, EmptyState },

  name: "KnowledgeGapList",

  data() {
    return {
      loading: false,

      rows: [],
      total: 0,

      limit: 10,
      offset: 0,

      STATUS_FILTERS,
      search: "",
      status: "",

      hasMore: false,

      options: {},
      deferDialog: false,
      deferLoading: false,
      selectedGap: null,

      snackbar: {
        show: false,
        text: "",
        color: "success",
      },
    };
  },

  mounted() {
    this.loadGaps();
  },
  computed: {
    filtersActive() {
      return !!(this.status || this.search);
    },
    pageStart() {
      return this.total === 0 ? 0 : this.offset + 1;
    },
    pageEnd() {
      return Math.min(this.offset + this.rows.length, this.total);
    },
  },
  watch: {
    options: {
      handler(val) {
        if (!val.page || !val.itemsPerPage) return; // ✅ prevent early trigger

        this.limit = val.itemsPerPage;
        this.offset = (val.page - 1) * this.limit;

        this.loadGaps();
      },
      deep: true,
    },
  },

  methods: {
    async loadGaps() {
      this.loading = true;

      try {
        const res = await apiClient.get(`/knowledge/gaps`, {
          params: {
            limit: this.limit,
            offset: this.offset,
            search: this.search,
            status: this.status || undefined,
          },
        });

        const { rows, total, hasMore } = res.data.data;
        this.rows = rows;
        this.total = total;
        this.hasMore = hasMore;
      } catch (err) {
        console.error(err);
      }

      this.loading = false;
    },

    openDeferDialog(item) {
      this.selectedGap = item;
      this.deferDialog = true;
    },

    async confirmDefer() {
      if (!this.selectedGap) return;

      this.deferLoading = true;

      try {
        await apiClient.post(`/knowledge/gaps/${this.selectedGap._id}/defer`);

        // ✅ Update UI instantly
        this.selectedGap.status = "deferred";

        // ✅ Success Snackbar
        this.snackbar = {
          show: true,
          text: "Knowledge gap marked as deferred",
          color: "success",
        };

        this.deferDialog = false;
      } catch (err) {
        console.error(err);

        // ❌ Error Snackbar
        this.snackbar = {
          show: true,
          text: "Failed to defer knowledge gap",
          color: "error",
        };
      } finally {
        this.deferLoading = false;
      }
    },

    resetFilters() {
      this.search = "";
      this.status = "";
      this.applyFilters();
    },

    // Back to the first page; the options watcher reloads when the page changes
    applyFilters() {
      if (this.options.page && this.options.page !== 1) {
        this.options = { ...this.options, page: 1 };
        return;
      }
      this.offset = 0;
      this.loadGaps();
    },

    clearSearch() {
      this.search = "";
      this.applyFilters();
    },

    statusPill(status) {
      return { pending: "tone-warn", answered: "tone-good" }[status] || "tone-muted";
    },

    statusTone(status) {
      return STATUS_TONE[status] || STATUS_TONE.deferred;
    },

    openGap(item) {
      this.$router.push(`/dashboard/knowledge-gap/${item._id}`);
    },

    formatDate(date) {
      return new Date(date).toLocaleDateString();
    },
  },
};
</script>

<style scoped>
.gap-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-top: 1px solid var(--border);
  cursor: pointer;
  transition: background var(--duration) var(--ease);
}
.gap-row:first-child {
  border-top: 0;
}
.gap-row:hover {
  background: var(--hover);
}
.gap-row:focus-visible {
  outline: 2px solid var(--accent-ring);
  outline-offset: -2px;
}
.gap-row__main {
  flex: 1 1 320px;
  min-width: 0;
}
.gap-row__question {
  font-size: 14px;
  font-weight: 500;
  color: var(--text);
  margin-bottom: 4px;
}
.gap-row__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  font-size: 12px;
  color: var(--text-3);
}
.gap-row__actions {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
}
</style>
