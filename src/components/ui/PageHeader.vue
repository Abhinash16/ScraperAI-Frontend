<template>
  <header class="page-header">
    <div class="page-header__text">
      <h1 class="page-title">{{ title }}</h1>
      <p v-if="subtitle || $slots.subtitle" class="page-subtitle mb-0">
        <slot name="subtitle">{{ subtitle }}</slot>
      </p>
    </div>
    <div v-if="$slots.default" class="page-header__actions">
      <slot />
    </div>
  </header>
</template>

<script>
// Page title (24/600), a muted line under it and actions on the right.
export default {
  name: "PageHeader",

  props: {
    title: { type: String, required: true },
    subtitle: { type: String, default: "" },
  },
};
</script>

<style scoped>
.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}

.page-header__text {
  min-width: 0;
}

.page-header__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
