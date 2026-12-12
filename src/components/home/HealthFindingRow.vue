<template>
  <div role="listitem" class="finding px-5 py-3">
    <div class="flex-grow-1 min-w-0 mr-3">
      <div class="d-flex align-center flex-wrap mb-1">
        <v-chip x-small label :color="severity.color" text-color="white" class="font-weight-bold mr-2">
          {{ severity.label }}
        </v-chip>
        <span class="text-body-2 font-weight-bold grey--text text--darken-4">{{ finding.title }}</span>
      </div>
      <div class="text-caption grey--text text--darken-1">{{ finding.detail }}</div>
    </div>
    <div class="d-flex align-center flex-shrink-0">
      <v-btn
        v-if="finding.canDismiss && !finding.dismissed"
        small
        text
        rounded
        color="grey darken-1"
        :loading="dismissing"
        @click="$emit('dismiss')"
      >
        Dismiss
      </v-btn>
      <v-btn v-if="to" small text rounded color="primary" :to="to">
        Go there
        <v-icon right size="14">$arrow-right</v-icon>
      </v-btn>
    </div>
  </div>
</template>

<script>
import { SEVERITY, linkFor } from "@/utils/accountHealth";

export default {
  name: "HealthFindingRow",

  props: {
    finding: { type: Object, required: true },
    dismissing: { type: Boolean, default: false },
  },

  computed: {
    severity() {
      return SEVERITY[this.finding.severity] || SEVERITY.tip;
    },
    to() {
      return linkFor(this.finding.link);
    },
  },
};
</script>

<style scoped>
.finding {
  display: flex;
  align-items: center;
  border-top: 1px solid var(--border);
}

.min-w-0 {
  min-width: 0;
}
</style>
