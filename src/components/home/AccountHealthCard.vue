<template>
  <v-card outlined rounded="lg">
    <div class="d-flex align-center flex-wrap px-5 pt-4 pb-3">
      <v-icon size="18" :color="headerColor" class="mr-2">$activity</v-icon>
      <span class="section-label mr-3">Account health</span>
      <v-spacer />
      <span v-if="health && health.lastCheckedAt" class="text-caption grey--text mr-2">
        Last checked {{ timeAgo(health.lastCheckedAt) }}
      </span>
      <v-btn small text rounded color="primary" :loading="checking" :disabled="loading" @click="checkNow">
        <v-icon left size="14">$refresh-cw</v-icon>
        Check now
      </v-btn>
    </div>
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
          Ask the assistant about this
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
.section-label {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #6b7085;
}

.dismissed-toggle {
  border-top: 1px solid #f0f1f6;
}

.dismissed {
  opacity: 0.7;
}
</style>
