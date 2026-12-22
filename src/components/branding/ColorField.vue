<template>
  <div class="color-field">
    <label class="color-field__swatch" :style="{ backgroundColor: shown }">
      <input type="color" :value="shown" :aria-label="`${label}: pick a colour`" @input="$emit('input', $event.target.value)" />
    </label>
    <div class="color-field__body">
      <div class="color-field__label">{{ label }}</div>
      <div class="muted">{{ hint }}</div>
    </div>
    <v-text-field
      :value="text"
      :placeholder="fallback"
      :aria-label="`${label}: hex code`"
      :error="!!text && !valid"
      outlined
      dense
      hide-details
      maxlength="7"
      class="color-field__hex"
      @input="onText"
      @blur="text = value || ''"
    />
    <v-btn icon small :disabled="!value" :aria-label="`Reset ${label}`" @click="$emit('input', null)">
      <v-icon size="16">$rotate-ccw</v-icon>
    </v-btn>
  </div>
</template>

<script>
import { isHex } from "@/utils/brandColors";

// One colour: a swatch that opens the picker, the hex code, and a reset.
// value null = the default (shown as `fallback`).
export default {
  name: "ColorField",

  props: {
    value: { type: String, default: null },
    fallback: { type: String, required: true },
    label: { type: String, required: true },
    hint: { type: String, default: "" },
  },

  data() {
    return { text: this.value || "" };
  },

  computed: {
    shown() {
      return this.value || this.fallback;
    },
    valid() {
      return isHex(this.withHash(this.text));
    },
  },

  watch: {
    value(v) {
      if (this.withHash(this.text) !== (v || "")) this.text = v || "";
    },
  },

  methods: {
    withHash(v) {
      const s = String(v || "").trim().toLowerCase();
      return s && !s.startsWith("#") ? `#${s}` : s;
    },
    onText(v) {
      this.text = v || "";
      const hex = this.withHash(this.text);
      if (!hex) this.$emit("input", null);
      else if (isHex(hex)) this.$emit("input", hex);
    },
  },
};
</script>

<style scoped>
.color-field {
  display: flex;
  align-items: center;
  gap: 12px;
}
.color-field__swatch {
  position: relative;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius);
  cursor: pointer;
}
.color-field__swatch:focus-within {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.color-field__swatch input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
  opacity: 0;
}
.color-field__body {
  flex: 1;
  min-width: 0;
}
.color-field__label {
  font-weight: 500;
}
.color-field__hex {
  flex: 0 0 112px;
}
</style>
