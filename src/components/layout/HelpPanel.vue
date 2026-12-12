<template>
  <v-dialog
    :value="value"
    max-width="840"
    :transition="$vuetify.breakpoint.xsOnly ? 'dialog-bottom-transition' : 'dialog-transition'"
    scrollable
    @input="$emit('input', $event)"
  >
    <v-card v-if="guide" class="help">
      <!-- Header -->
      <div class="help__head">
        <span class="help__icon">
          <v-icon size="20">{{ guide.icon || "$info" }}</v-icon>
        </span>
        <div class="flex-grow-1 min-w-0">
          <div class="muted">About this page</div>
          <h2 class="help__title text-truncate">{{ guide.name }}</h2>
        </div>
        <v-btn icon aria-label="Close help" @click="$emit('input', false)">
          <v-icon size="18">$x</v-icon>
        </v-btn>
      </div>

      <!-- Body (scrolls; header and footer stay) -->
      <v-card-text class="help__body">
        <p class="help__summary">{{ guide.summary }}</p>

        <template v-if="guide.steps && guide.steps.length">
          <h3 class="help__label">How to use it</h3>
          <ol class="help__list help__list--steps">
            <li v-for="(step, i) in guide.steps" :key="`s-${i}`">
              <span class="help__num">{{ i + 1 }}</span>
              <span>{{ step }}</span>
            </li>
          </ol>
        </template>

        <template v-if="guide.thingsToKnow && guide.thingsToKnow.length">
          <h3 class="help__label">Things to know</h3>
          <ul class="help__list">
            <li v-for="(point, i) in guide.thingsToKnow" :key="`p-${i}`">
              <span class="help__dot" aria-hidden="true" />
              <span>{{ point }}</span>
            </li>
          </ul>
        </template>
      </v-card-text>

      <!-- Footer -->
      <div class="help__foot">
        <v-btn
          outlined
          :to="{ path: '/dashboard/documentation', query: { guide: guide.id } }"
          @click="$emit('input', false)"
        >
          <v-icon left size="16">$book-open</v-icon>
          Full guide
        </v-btn>
        <v-btn depressed color="primary" @click="$emit('input', false)"
          >Got it</v-btn
        >
      </div>
    </v-card>
  </v-dialog>
</template>

<script>
import { featureGuide } from "@/content/featureGuides";

// Dialog with the help for the page on screen ("About this page")
export default {
  name: "HelpPanel",

  props: {
    value: Boolean,
    // featureGuides.js id
    feature: { type: String, default: "" },
  },

  computed: {
    guide() {
      return this.feature ? featureGuide(this.feature) : null;
    },
  },
};
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}

.help__head {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 14px;
  padding: 20px 16px 16px 24px;
  border-bottom: 1px solid var(--border);
}

.help__icon {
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

.help__icon .v-icon {
  color: var(--text) !important;
}

.help__title {
  margin: 2px 0 0;
  font-size: 18px;
  line-height: 24px;
  font-weight: 600;
  color: var(--text);
}

.v-card__text.help__body {
  padding: 20px 24px 8px !important;
  color: var(--text-2);
}

.help__summary {
  margin: 0 0 20px;
  font-size: 15px;
  line-height: 1.55;
  color: var(--text);
}

.help__label {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-3);
}

.help__list {
  margin: 0 0 20px;
  padding: 0;
  list-style: none;
}

.help__list li {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
  font-size: 14px;
  line-height: 1.5;
  color: var(--text-2);
}

.help__list li:first-child {
  border-top: 0;
  padding-top: 4px;
}

.help__num {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background-color: var(--surface-2);
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
}

.help__dot {
  flex-shrink: 0;
  width: 6px;
  height: 6px;
  margin: 8px 8px 0;
  border-radius: 50%;
  background-color: var(--text-3);
}

.help__foot {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  padding: 14px 24px 18px;
  border-top: 1px solid var(--border);
}
</style>
