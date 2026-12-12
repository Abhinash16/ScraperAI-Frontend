<template>
  <v-card outlined rounded="lg">
    <!-- Header: click to open or close (starts closed on every visit) -->
    <div class="d-flex align-center flex-wrap px-5 py-3">
      <button
        type="button"
        class="health-toggle"
        :aria-expanded="String(expanded)"
        aria-controls="account-health-body"
        @click="expanded = !expanded"
      >
        <v-icon size="18" :color="headerColor" class="mr-2">$activity</v-icon>
        <span class="section-title health-title mr-3">Account health</span>
        <span v-if="!expanded && health && !loading" class="health-status" :class="statusClass">
          {{ summary.title }}
        </span>
        <v-icon size="18" class="health-chev ml-auto" :class="{ 'health-chev--open': expanded }">
          $chevron-down
        </v-icon>
      </button>
      <div class="health-meta">
        <span v-if="health && health.lastCheckedAt" class="text-caption grey--text mr-2">
          Last checked {{ timeAgo(health.lastCheckedAt) }}
        </span>
        <v-btn small text rounded color="primary" :loading="checking" :disabled="loading" @click="checkNow">
          <v-icon left size="14">$refresh-cw</v-icon>
          Check now
        </v-btn>
      </div>
    </div>

    <v-expand-transition>
    <div v-show="expanded" id="account-health-body">
    <v-divider />

    <div v-if="loading" class="px-5 py-4">
      <v-skeleton-loader v-for="n in 2" :key="n" type="list-item-two-line" />
    </div>

    <div v-else-if="loadError" class="px-5 py-4">
      <v-alert type="error" text dense rounded="lg" class="mb-0">{{ loadError }}</v-alert>
    </div>

    <template v-else-if="health">
      <div class="d-flex align-center px-5 py-4">
        <v-avatar :color="summary.avatar" size="36" class="mr-3">
          <v-icon :color="summary.color" size="18">{{ summary.icon }}</v-icon>
        </v-avatar>
        <div>
          <div class="text-body-2 font-weight-bold grey--text text--darken-4">{{ summary.title }}</div>
          <div class="text-caption grey--text text--darken-1">{{ summary.hint }}</div>
        </div>
      </div>

      <div class="px-5 pb-3 mt-n2">
        <v-btn x-small text color="primary" class="px-0" @click="askAssistant">
          <v-icon left size="14">$sparkles</v-icon>
          Ask AI about this
        </v-btn>
      </div>

      <div v-if="open.length" role="list">
        <FindingRow
          v-for="f in open"
          :key="f.id"
          :finding="f"
          :dismissing="dismissing === f.id"
          @dismiss="dismiss(f)"
        />
      </div>

      <template v-if="dismissed.length">
        <div class="dismissed-toggle px-5 py-2">
          <v-btn x-small text color="grey darken-1" class="px-0" @click="showDismissed = !showDismissed">
            <v-icon left size="14">{{ showDismissed ? "$chevron-up" : "$chevron-down" }}</v-icon>
            Dismissed ({{ dismissed.length }})
          </v-btn>
        </div>
        <div v-if="showDismissed" role="list" class="dismissed">
          <FindingRow v-for="f in dismissed" :key="f.id" :finding="f" />
        </div>
      </template>
    </template>
    </div>
    </v-expand-transition>
  </v-card>
</template>

<script>
import { apiError } from "@/utils/knowledge";
import { checkAccountHealth, dismissFinding, getAccountHealth, timeAgo } from "@/utils/accountHealth";
import { openAssistant } from "@/utils/assistant";
import FindingRow from "./HealthFindingRow.vue";

export default {
  name: "AccountHealthCard",

  components: { FindingRow },

  data: () => ({
    health: null,
    loading: true,
    loadError: "",
    checking: false,
    dismissing: null,
    showDismissed: false,
    // Closed on every visit; opens only when clicked
    expanded: false,
  }),

  computed: {
    findings() {
      return this.health?.findings || [];
    },
    open() {
      return this.findings.filter((f) => !f.dismissed);
    },
    dismissed() {
      return this.findings.filter((f) => f.dismissed);
    },
    tips() {
      return this.health?.counts?.tip || 0;
    },
    // Text class for a colour like "error" or "amber darken-3"
    statusClass() {
      const [name, shade] = String(this.summary.color || "").split(" ");
      return [`${name}--text`, shade ? `text--${shade}` : ""];
    },
    headerColor() {
      const c = this.health?.counts || {};
      if (c.problem) return "error";
      if (c.warning) return "amber darken-3";
      return "success";
    },
    summary() {
      const n = this.health?.needsAttention || 0;
      if (n) {
        return {
          icon: "$triangle-alert",
          color: this.headerColor,
          avatar: this.health.counts.problem ? "red lighten-5" : "amber lighten-5",
          title: `${n} ${n === 1 ? "thing needs" : "things need"} attention`,
          hint: "Each one says what's wrong and how to fix it. They clear by themselves once fixed.",
        };
      }
      if (!this.health?.lastCheckedAt) {
        return {
          icon: "$clock",
          color: "grey",
          avatar: "grey lighten-4",
          title: "Not checked yet",
          hint: "Your account is checked every morning. Click Check now to run it today.",
        };
      }
      return {
        icon: "$circle-check",
        color: "success",
        avatar: "success lighten-5",
        title: "All good",
        hint: this.tips
          ? `Nothing is broken. ${this.tips} ${this.tips === 1 ? "tip" : "tips"} below could help.`
          : "Nothing is broken or missing. Your account is checked every morning.",
      };
    },
  },

  created() {
    this.load();
  },

  methods: {
    timeAgo,

    askAssistant() {
      openAssistant("Is anything wrong with my account?");
    },

    async load() {
      this.loading = true;
      this.loadError = "";
      try {
        this.health = await getAccountHealth();
      } catch (err) {
        this.loadError = apiError(err, "Couldn't load your account health. Try again later.");
      } finally {
        this.loading = false;
      }
    },

    async checkNow() {
      this.checking = true;
      try {
        this.health = await checkAccountHealth();
        this.loadError = "";
        this.$toast.success("Account checked");
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't check your account. Try again later."));
      } finally {
        this.checking = false;
      }
    },

    async dismiss(finding) {
      this.dismissing = finding.id;
      try {
        await dismissFinding(finding.id);
        // Refetch so counts and order match the server
        this.health = await getAccountHealth();
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't dismiss this tip."));
      } finally {
        this.dismissing = null;
      }
    },
  },
};
</script>

<style scoped>
.health-toggle {
  display: flex;
  flex: 1 1 280px;
  align-items: center;
  min-width: 0;
  min-height: 40px;
  margin: 0 8px 0 -8px;
  padding: 0 8px;
  border-radius: var(--radius);
  color: var(--text);
  text-align: left;
  transition: background-color var(--duration) var(--ease);
}

.health-toggle:hover {
  background-color: var(--hover);
}

.health-toggle:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 0;
}

.health-title {
  flex-shrink: 0;
  white-space: nowrap;
}

.health-meta {
  display: flex;
  align-items: center;
  margin-left: auto;
}

/* Phones: title row on its own, "Last checked" and Check now below it */
@media (max-width: 599px) {
  .health-meta {
    width: 100%;
    justify-content: space-between;
    margin-left: 0;
  }
}

.health-status {
  min-width: 0;
  overflow: hidden;
  font-size: 14px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.health-chev {
  flex-shrink: 0;
  color: var(--text-3) !important;
  transition: transform var(--duration) var(--ease);
}

.health-chev--open {
  transform: rotate(180deg);
}

.dismissed-toggle {
  border-top: 1px solid var(--border);
}

.dismissed {
  opacity: 0.7;
}
</style>
