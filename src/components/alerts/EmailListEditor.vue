<template>
  <div>
    <div v-if="value.length" class="d-flex flex-wrap mb-3">
      <v-chip
        v-for="email in value"
        :key="email"
        :close="!disabled"
        label
        color="green lighten-5"
        text-color="green darken-3"
        class="font-weight-bold mr-2 mb-2"
        @click:close="remove(email)"
      >
        <v-icon left size="14">$mail</v-icon>
        {{ email }}
      </v-chip>
    </div>
    <div v-else-if="emptyText" class="text-body-2 grey--text mb-3">{{ emptyText }}</div>

    <v-form class="d-flex align-start" @submit.prevent="add">
      <v-text-field
        v-model.trim="draft"
        placeholder="support@example.com"
        aria-label="Email address to add"
        type="email"
        outlined
        dense
        hide-details="auto"
        :error-messages="draftError"
        :disabled="disabled || value.length >= max"
        :hint="value.length >= max ? `Up to ${max} addresses` : ''"
        class="mr-2"
        @input="draftError = ''"
      />
      <v-btn
        type="submit"
        depressed
        color="success"
        height="40"
        :disabled="disabled || !draft || value.length >= max"
      >
        <v-icon left size="16">$plus</v-icon>
        Add
      </v-btn>
    </v-form>
  </div>
</template>

<script>
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A list of email addresses: chips plus an "add" field. v-model is the array.
export default {
  name: "EmailListEditor",

  props: {
    value: { type: Array, default: () => [] },
    max: { type: Number, default: 5 },
    disabled: { type: Boolean, default: false },
    emptyText: { type: String, default: "" },
  },

  data: () => ({ draft: "", draftError: "" }),

  methods: {
    add() {
      // Pasting "a@x.com, b@y.com" adds each address
      const entries = this.draft.toLowerCase().split(/[\s,;]+/).filter(Boolean);
      const invalid = entries.find((e) => !EMAIL_RE.test(e));
      if (invalid) {
        this.draftError = `"${invalid}" isn't a valid email address`;
        return;
      }
      const added = entries.filter((e, i) => !this.value.includes(e) && entries.indexOf(e) === i);
      if (!added.length) {
        this.draftError = "Already in the list";
        return;
      }
      if (this.value.length + added.length > this.max) {
        this.draftError = `You can add up to ${this.max} addresses`;
        return;
      }
      this.$emit("input", [...this.value, ...added]);
      this.draft = "";
    },

    remove(email) {
      this.$emit("input", this.value.filter((e) => e !== email));
    },

    clearDraft() {
      this.draft = "";
      this.draftError = "";
    },
  },
};
</script>
