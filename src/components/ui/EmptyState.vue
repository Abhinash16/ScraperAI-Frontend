<template>
  <div class="empty-state" :class="{ 'empty-state--compact': compact }">
    <span class="empty-state__icon">
      <v-icon size="20">{{ icon }}</v-icon>
    </span>
    <div class="empty-state__title">{{ title }}</div>
    <div v-if="text" class="empty-state__text">{{ text }}</div>
    <div v-if="$slots.default" class="empty-state__action">
      <slot />
    </div>
  </div>
</template>

<script>
// Simple icon, one line, and (in the slot) one primary action.
export default {
  name: "EmptyState",

  props: {
    icon: { type: String, default: "$inbox" },
    title: { type: String, required: true },
    text: { type: String, default: "" },
    compact: Boolean,
  },
};
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48px 16px;
  text-align: center;
}

.empty-state--compact {
  padding: 24px 16px;
}

.empty-state__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: 16px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background-color: var(--surface-2);
}

.empty-state__icon .v-icon {
  color: var(--text-3) !important;
}

/* Display line (Montserrat 400, navy); small ones inside cards stay DM Sans */
.empty-state__title {
  font-family: var(--font-display);
  font-size: 22px;
  line-height: 30px;
  font-weight: 400;
  color: var(--heading);
}

.empty-state--compact .empty-state__title {
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 22px;
  font-weight: 500;
  color: var(--text);
}

.empty-state__text {
  max-width: 400px;
  margin-top: 6px;
  font-size: 14px;
  color: var(--text-3);
}

.empty-state__action {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 20px;
}
</style>
