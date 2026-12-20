<template>
  <div class="email-composer" :class="{ 'email-composer--disabled': disabled }">
    <div ref="toolbar" class="email-composer__toolbar">
      <span class="ql-formats">
        <button type="button" class="ql-bold" aria-label="Bold" title="Bold (Ctrl+B)" />
        <button type="button" class="ql-italic" aria-label="Italic" title="Italic (Ctrl+I)" />
        <button type="button" class="ql-underline" aria-label="Underline" title="Underline (Ctrl+U)" />
        <button type="button" class="ql-strike" aria-label="Strikethrough" title="Strikethrough" />
      </span>
      <span class="ql-formats">
        <select class="ql-header" aria-label="Text size" title="Text size">
          <option selected />
          <option value="2" />
          <option value="3" />
        </select>
        <select class="ql-color" aria-label="Text colour" title="Text colour" />
      </span>
      <span class="ql-formats">
        <button type="button" class="ql-list" value="ordered" aria-label="Numbered list" title="Numbered list" />
        <button type="button" class="ql-list" value="bullet" aria-label="Bulleted list" title="Bulleted list" />
        <button type="button" class="ql-indent" value="-1" aria-label="Decrease indent" title="Decrease indent" />
        <button type="button" class="ql-indent" value="+1" aria-label="Increase indent" title="Increase indent" />
        <select class="ql-align" aria-label="Align" title="Align" />
      </span>
      <span class="ql-formats">
        <button type="button" class="ql-blockquote" aria-label="Quote" title="Quote" />
        <button type="button" class="ql-link" aria-label="Link" title="Link" />
        <button type="button" class="ql-clean" aria-label="Clear formatting" title="Clear formatting" />
      </span>
    </div>

    <div ref="editor" class="email-composer__editor" />

    <div class="email-composer__foot">
      <span class="email-composer__hint">{{ hint }}</span>
      <v-btn
        color="primary"
        depressed
        :disabled="disabled || empty"
        class="email-composer__send"
        @click="send"
      >
        <v-icon left size="16">$send</v-icon>
        Send email
      </v-btn>
    </div>
  </div>
</template>

<script>
import Quill from "quill";
import "quill/dist/quill.snow.css";

// Email reply editor: bold, lists, links and so on. Emits
// send({ text, html }); `text` is the plain version for the chat log and for
// mail clients that don't show HTML.
export default {
  name: "EmailComposer",

  props: {
    disabled: Boolean,
    placeholder: { type: String, default: "Write your reply…" },
    hint: { type: String, default: "" },
  },

  data: () => ({
    empty: true,
  }),

  watch: {
    disabled(v) {
      if (this.quill) this.quill.enable(!v);
    },
  },

  mounted() {
    this.quill = new Quill(this.$refs.editor, {
      theme: "snow",
      placeholder: this.placeholder,
      modules: {
        toolbar: this.$refs.toolbar,
        keyboard: {
          bindings: {
            // Ctrl/Cmd + Enter sends; Enter alone is a new line
            send: {
              key: "Enter",
              shortKey: true,
              handler: () => {
                this.send();
                return false;
              },
            },
          },
        },
      },
    });
    this.quill.enable(!this.disabled);
    this.quill.on("text-change", (_delta, _old, source) => {
      this.empty = !this.quill.getText().trim();
      if (source === "user") this.$emit("typing");
    });
  },

  beforeDestroy() {
    if (this.quill) this.quill.off("text-change");
    this.quill = null;
  },

  methods: {
    send() {
      if (!this.quill || this.disabled || this.empty) return;
      const text = this.quill.getText().replace(/\n+$/, "");
      const html = this.quill.getSemanticHTML();
      this.$emit("send", { text, html });
      this.quill.setContents([]);
      this.empty = true;
    },

    focus() {
      if (this.quill) this.quill.focus();
    },
  },
};
</script>

<style scoped>
.email-composer {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 10px;
  background-color: var(--surface);
}

.email-composer:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-ring);
}

.email-composer--disabled {
  opacity: 0.6;
}

.email-composer__toolbar.ql-toolbar.ql-snow {
  padding: 4px 6px;
  border: 0;
  border-bottom: 1px solid var(--border);
  background-color: var(--surface-2);
  font-family: inherit;
}

.email-composer__editor.ql-container.ql-snow {
  border: 0;
  font-family: inherit;
  font-size: 14px;
}

.email-composer__editor ::v-deep .ql-editor {
  min-height: 96px;
  max-height: 260px;
  overflow-y: auto;
  padding: 10px 12px;
  color: var(--text);
  line-height: 1.55;
}

.email-composer__editor ::v-deep .ql-editor.ql-blank::before {
  left: 12px;
  color: var(--text-3);
  font-style: normal;
}

.email-composer__foot {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 8px 8px 12px;
}

.email-composer__hint {
  flex: 1;
  min-width: 0;
  color: var(--text-3);
  font-size: 12px;
}

.email-composer__send {
  letter-spacing: 0;
  text-transform: none;
  font-weight: 600;
}

/* Toolbar icons follow the theme (dark mode too) */
.email-composer__toolbar ::v-deep .ql-stroke {
  stroke: var(--text-2);
}

.email-composer__toolbar ::v-deep .ql-fill {
  fill: var(--text-2);
}

.email-composer__toolbar ::v-deep .ql-picker {
  color: var(--text-2);
}

.email-composer__toolbar ::v-deep button:hover .ql-stroke,
.email-composer__toolbar ::v-deep button.ql-active .ql-stroke {
  stroke: var(--accent);
}

.email-composer__toolbar ::v-deep button:hover .ql-fill,
.email-composer__toolbar ::v-deep button.ql-active .ql-fill {
  fill: var(--accent);
}
</style>
