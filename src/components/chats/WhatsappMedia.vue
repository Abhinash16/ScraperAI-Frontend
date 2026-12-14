<template>
  <div>
    <slot v-if="src" :src="src" />
    <div v-else-if="loading" class="d-flex align-center text-caption media-note">
      <v-icon size="14" class="icon-spin mr-1">$loader-circle</v-icon>
      Loading file…
    </div>
    <div v-else-if="error" class="d-flex align-center text-caption media-note" :title="error.detail || ''">
      <v-icon size="14" class="mr-1">$image-off</v-icon>
      {{ error.text }}
    </div>
  </div>
</template>

<script>
import apiClient from "@/service/axios";

/*
 * The file of a WhatsApp message. Tellephant messages carry a public mediaUrl;
 * messages received through Meta carry a mediaId instead, and the file comes
 * from our API (it needs the login header), so it's fetched as a blob and
 * shown through an object URL. Renders the default slot with { src }.
 */
export default {
  name: "WhatsappMedia",

  props: {
    chatId: { type: String, required: true },
    message: { type: Object, required: true },
  },

  data() {
    return { objectUrl: "", loading: false, error: null };
  },

  computed: {
    src() {
      return this.message.mediaUrl || this.objectUrl;
    },
    needsFetch() {
      return !this.message.mediaUrl && !!this.message.mediaId && !!this.message._id;
    },
    fileKey() {
      return `${this.chatId}|${this.message._id}|${this.message.mediaId}|${this.message.mediaUrl}`;
    },
  },

  watch: {
    fileKey: "load",
  },

  mounted() {
    this.load();
  },

  beforeDestroy() {
    this.release();
  },

  methods: {
    release() {
      if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = "";
    },

    async load() {
      this.release();
      this.error = null;
      if (!this.needsFetch) return;
      const messageId = this.message._id;
      this.loading = true;
      try {
        const { data } = await apiClient.get(
          `/chats/${encodeURIComponent(this.chatId)}/messages/${encodeURIComponent(messageId)}/media`,
          { responseType: "blob" }
        );
        if (messageId !== this.message._id) return;
        this.objectUrl = URL.createObjectURL(data);
      } catch (err) {
        if (messageId !== this.message._id) return;
        this.error = await this.describe(err);
      } finally {
        this.loading = false;
      }
    },

    // The error body is a blob too (responseType), so read its message
    async describe(err) {
      const status = err.response?.status;
      let detail = "";
      try {
        const body = err.response?.data;
        if (body && typeof body.text === "function") detail = JSON.parse(await body.text()).message || "";
      } catch {
        detail = "";
      }
      if (status === 404) return { text: "No file for this message", detail };
      if (status === 409 || status === 502) return { text: "File no longer available", detail };
      return { text: "Couldn't load the file", detail };
    },
  },
};
</script>

<style scoped>
.media-note {
  opacity: 0.8;
}
</style>
