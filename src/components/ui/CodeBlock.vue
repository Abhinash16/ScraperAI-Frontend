<template>
  <div class="code-block">
    <div v-if="title || copyable" class="code-block__bar">
      <span class="code-block__title">{{ title }}</span>
      <button
        v-if="copyable"
        type="button"
        class="code-block__copy"
        :aria-label="`Copy ${title || 'code'}`"
        @click="copy"
      >
        <v-icon size="14">{{ copied ? "$check" : "$copy" }}</v-icon>
        {{ copied ? "Copied" : "Copy" }}
      </button>
    </div>
    <pre class="code-block__pre"><code>{{ code }}<slot /></code></pre>
  </div>
</template>

<script>
// DESIGN.md code panel: #1d1d1d, 10px radius, mono, with a Copy button.
export default {
  name: "CodeBlock",

  props: {
    code: { type: String, default: "" },
    title: { type: String, default: "" },
    copyable: { type: Boolean, default: true },
  },

  data() {
    return { copied: false };
  },

  methods: {
    async copy() {
      try {
        await navigator.clipboard.writeText(this.code || this.$el.querySelector("code").innerText);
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
.code-block {
  background: #1d1d1d; /* DESIGN.md code panel, same in both themes */
  border-radius: var(--radius-sm);
  overflow: hidden;
}
.code-block__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px 6px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.code-block__title {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}
.code-block__copy {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.code-block__copy .v-icon {
  color: inherit !important;
}
.code-block__copy:hover {
  background: rgba(255, 255, 255, 0.14);
}
.code-block__pre {
  margin: 0;
  padding: 14px;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 12.5px;
  line-height: 1.6;
  color: #e6e6e6;
  white-space: pre;
}
</style>
