<template>
  <v-sheet outlined rounded="lg" class="proposal mt-2">
    <div class="d-flex align-center px-3 pt-2 pb-1">
      <v-icon size="14" color="primary" class="mr-2">$wand-sparkles</v-icon>
      <span class="text-body-2 font-weight-bold grey--text text--darken-4 flex-grow-1">{{ proposal.title }}</span>
    </div>

    <div v-if="proposal.changes && proposal.changes.length" class="px-3 pb-2">
      <div v-for="(c, i) in proposal.changes" :key="i" class="text-caption change">
        <span class="font-weight-bold grey--text text--darken-3">{{ c.label }}:</span>
        <template v-if="c.before === null">
          <span class="tag tag--new">new</span> {{ show(c.after) }}
        </template>
        <template v-else-if="c.after === null">
          <span class="before">{{ show(c.before) }}</span> <span class="tag tag--removed">removed</span>
        </template>
        <template v-else>
          <span class="before">{{ show(c.before) }}</span>
          <span class="grey--text mx-1">→</span>
          <span class="after">{{ show(c.after) }}</span>
        </template>
      </div>
    </div>

    <v-divider />
    <div class="px-3 py-2">
      <div v-if="proposal.status === 'pending'" class="d-flex align-center">
        <v-btn
          small
          depressed
          color="primary"
          class="mr-2"
          :loading="busy === 'apply'"
          :disabled="!!busy || !canAct"
          @click="act('apply')"
        >
          Apply
        </v-btn>
        <v-btn small text :loading="busy === 'discard'" :disabled="!!busy || !canAct" @click="act('discard')">
          Discard
        </v-btn>
      </div>

      <div v-else-if="proposal.status === 'applied'" class="text-caption success--text">
        <v-icon size="14" color="success" class="mr-1">$circle-check</v-icon>
        Applied<template v-if="proposal.appliedAt"> · {{ formatDate(proposal.appliedAt) }}</template>
        <div v-if="proposal.result && proposal.result.note" class="grey--text text--darken-2 mt-1">
          {{ proposal.result.note }}
        </div>
      </div>

      <div v-else-if="proposal.status === 'discarded'" class="text-caption grey--text">Discarded</div>

      <div v-else-if="proposal.status === 'failed'" class="text-caption error--text">
        <v-icon size="14" color="error" class="mr-1">$circle-alert</v-icon>
        {{ proposal.error || "Couldn't apply this change. Ask again." }}
      </div>

      <div v-else-if="proposal.status === 'expired'" class="text-caption grey--text">Expired, ask again</div>

      <div v-if="appliedBy" class="text-caption grey--text mt-1">By {{ appliedBy }}</div>
    </div>
  </v-sheet>
</template>

<script>
import { apiError, formatDate } from "@/utils/knowledge";
import { applyProposal, discardProposal, formatValue } from "@/utils/assistant";

// One change the assistant suggested. Emits "update" with the new proposal.
export default {
  name: "ProposalCard",

  props: {
    proposal: { type: Object, required: true },
    // Off in the changes log, and while the conversation is answering
    canAct: { type: Boolean, default: true },
    appliedBy: { type: String, default: "" },
  },

  data: () => ({ busy: "" }),

  methods: {
    formatDate,

    show: formatValue,

    async act(what) {
      this.busy = what;
      try {
        const next = await (what === "apply" ? applyProposal : discardProposal)(this.proposal.id);
        this.$emit("update", next);
        if (what === "apply") this.$toast.success("Change applied");
      } catch (err) {
        const failed = err?.response?.data?.data;
        if (failed && failed.id) this.$emit("update", failed);
        this.$toast.error(apiError(err, what === "apply" ? "Couldn't apply this change." : "Couldn't discard this change."));
      } finally {
        this.busy = "";
      }
    },
  },
};
</script>

<style scoped>
.proposal {
  background-color: transparent;
}

.change {
  line-height: 1.5;
  word-break: break-word;
}

.before {
  text-decoration: line-through;
  color: #8a8fa3;
}

.after {
  font-weight: 600;
}

.tag {
  display: inline-block;
  padding: 0 5px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
}

.tag--new {
  background-color: rgba(76, 175, 80, 0.15);
  color: #2e7d32;
}

.tag--removed {
  background-color: rgba(244, 67, 54, 0.12);
  color: #c62828;
}
</style>
