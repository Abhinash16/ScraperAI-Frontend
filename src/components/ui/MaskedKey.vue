<template>
  <div class="masked-key">
    <code class="masked-key__value">{{ shown ? value : masked }}</code>
    <button
      v-if="revealable"
      type="button"
      class="masked-key__btn"
      :aria-label="shown ? 'Hide key' : 'Show key'"
      @click="shown = !shown"
    >
      <v-icon size="16">{{ shown ? "$eye-off" : "$eye" }}</v-icon>
    </button>
    <button type="button" class="masked-key__btn" aria-label="Copy key" @click="copy">
      <v-icon size="16">{{ copied ? "$check" : "$copy" }}</v-icon>
    </button>
  </div>
</template>

<script>
// A secret shown as pk_••••3f9a, with show/hide and copy.
export default {
  name: "MaskedKey",

  props: {
    value: { type: String, default: "" },
    revealable: { type: Boolean, default: true },
  },

  data() {
    return { shown: false, copied: false };
  },

  computed: {
    masked() {
      const v = this.value || "";
      if (v.length <= 8) return "••••••••";
      const head = v.match(/^[a-z]+_/i);
      return `${head ? head[0] : v.slice(0, 3)}••••${v.slice(-4)}`;
    },
  },

  methods: {
    async copy() {
      try {
        await navigator.clipboard.writeText(this.value);
        this.copied = true;
        setTimeout(() => (this.copied = false), 1500);
      } catch (e) {
        this.$toast && this.$toast.error("Couldn't copy");
      }
    },
  },
};
</script>

<style scoped>
.masked-key {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 40px;
  padding: 0 4px 0 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius);
  background: var(--surface);
}
.masked-key__value {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: none !important;
  padding: 0 !important;
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--text);
}
.masked-key__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  color: var(--text-3);
  cursor: pointer;
}
.masked-key__btn:hover {
  background: var(--hover);
  color: var(--text);
}
.masked-key__btn .v-icon {
  color: inherit !important;
}
</style>
