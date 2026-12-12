<template>
  <v-dialog :value="value" max-width="420" @input="$emit('input', $event)">
    <v-card>
      <v-card-text class="pt-6 pb-2">
        <div class="d-flex align-start">
          <v-avatar size="40" :color="`${color} lighten-5`" class="mr-3 flex-shrink-0">
            <v-icon size="20" :color="color">{{ icon }}</v-icon>
          </v-avatar>
          <div class="min-w-0">
            <div class="section-title mb-1">{{ title }}</div>
            <div class="text-body-2 grey--text text--darken-1">
              <slot>{{ text }}</slot>
            </div>
          </div>
        </div>
      </v-card-text>
      <v-card-actions class="px-6 pb-5 pt-4">
        <v-spacer />
        <v-btn outlined :disabled="loading" @click="$emit('input', false)">Cancel</v-btn>
        <v-btn depressed :color="color" :loading="loading" @click="$emit('confirm')">
          {{ confirmLabel }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
// Generic confirm dialog. v-model controls visibility; emits "confirm".
export default {
  name: "ConfirmDialog",

  props: {
    value: { type: Boolean, default: false },
    title: { type: String, required: true },
    text: { type: String, default: "" },
    confirmLabel: { type: String, default: "Confirm" },
    color: { type: String, default: "error" },
    icon: { type: String, default: "$triangle-alert" },
    loading: { type: Boolean, default: false },
  },
};
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}
</style>
