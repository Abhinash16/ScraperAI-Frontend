<template>
  <v-card v-if="visible.length || loadError" outlined rounded="lg" class="overflow-hidden mt-4">
    <div class="d-flex align-center px-5 py-3">
      <span class="text-subtitle-2 font-weight-bold grey--text text--darken-4">Pending invites</span>
      <v-chip v-if="visible.length" x-small label class="font-weight-bold ml-2">{{ visible.length }}</v-chip>
    </div>
    <v-divider />

    <v-alert v-if="loadError" type="error" text dense class="ma-4 text-body-2">
      {{ loadError }}
      <v-btn x-small text color="error" class="ml-2" @click="load">Retry</v-btn>
    </v-alert>

    <v-list v-else class="py-0">
      <template v-for="(inv, i) in visible">
        <v-divider v-if="i > 0" :key="`d-${inv._id}`" />
        <v-list-item :key="inv._id" class="py-1">
          <v-list-item-content>
            <v-list-item-title class="text-body-2 font-weight-bold">
              {{ inv.name ? `${inv.name} · ${inv.email}` : inv.email }}
            </v-list-item-title>
            <v-list-item-subtitle class="text-caption">
              {{ inv.role ? inv.role.name : "No role" }} ·
              <span :class="inv.status === 'expired' ? 'error--text' : ''">{{ expiryText(inv) }}</span>
              <template v-if="inv.emailError"> · Email not sent: {{ inv.emailError }}</template>
            </v-list-item-subtitle>
          </v-list-item-content>
          <v-list-item-action class="flex-row align-center">
            <v-btn small text color="primary" :loading="busy === `resend-${inv._id}`" :disabled="!!busy" @click="resend(inv)">
              <v-icon left size="14">$refresh-cw</v-icon>
              Send again
            </v-btn>
            <v-btn small text :disabled="!!busy" @click="askCancel(inv)">Cancel invite</v-btn>
          </v-list-item-action>
        </v-list-item>
      </template>
    </v-list>

    <InviteDialog
      v-model="resultDialog.open"
      :result="resultDialog.result"
      :roles="roles"
      :my-permissions="myPermissions"
    />

    <ConfirmDialog
      v-model="confirm.open"
      title="Cancel this invite?"
      confirm-label="Cancel invite"
      color="error"
      icon="$x"
      :loading="busy === 'cancel'"
      @confirm="cancel"
    >
      The link sent to {{ confirm.invite && confirm.invite.email }} will stop working.
    </ConfirmDialog>
  </v-card>
</template>

<script>
import apiClient from "@/service/axios";
import InviteDialog from "@/components/team/InviteDialog.vue";
import ConfirmDialog from "@/components/team/ConfirmDialog.vue";
import { apiError } from "@/utils/team";

const DAY = 24 * 60 * 60 * 1000;

// Invites not yet accepted (pending and expired), under the members table.
export default {
  name: "PendingInvites",

  components: { InviteDialog, ConfirmDialog },

  props: {
    roles: { type: Array, default: () => [] },
    myPermissions: { type: Array, default: () => [] },
  },

  data: () => ({
    invites: [],
    loadError: "",
    busy: null,
    resultDialog: { open: false, result: null },
    confirm: { open: false, invite: null },
  }),

  computed: {
    visible() {
      return this.invites.filter((i) => i.status === "pending" || i.status === "expired");
    },
  },

  mounted() {
    this.load();
  },

  methods: {
    async load() {
      this.loadError = "";
      try {
        const { data } = await apiClient.get("/users/invites");
        this.invites = Array.isArray(data.data) ? data.data : [];
      } catch (err) {
        this.loadError = apiError(err, "Couldn't load invites");
      }
    },

    // Called by the members tab after a new invite is sent
    add(invite) {
      if (!invite?._id) return this.load();
      this.invites = [invite, ...this.invites.filter((i) => i._id !== invite._id && i.email !== invite.email)];
    },

    expiryText(inv) {
      if (inv.status === "expired") return "Expired";
      const days = Math.ceil((new Date(inv.expiresAt).getTime() - Date.now()) / DAY);
      if (!Number.isFinite(days)) return "Pending";
      if (days <= 0) return "Expires today";
      return `Expires in ${days} day${days === 1 ? "" : "s"}`;
    },

    async resend(inv) {
      this.busy = `resend-${inv._id}`;
      try {
        const { data } = await apiClient.post(`/users/invites/${inv._id}/resend`);
        this.replace(data.data);
        this.resultDialog = { open: true, result: data };
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't send the invite again"));
        if (err?.response?.status === 409) this.load();
      } finally {
        this.busy = null;
      }
    },

    askCancel(inv) {
      this.confirm = { open: true, invite: inv };
    },

    async cancel() {
      const inv = this.confirm.invite;
      if (!inv) return;
      this.busy = "cancel";
      try {
        const { data } = await apiClient.delete(`/users/invites/${inv._id}`);
        this.replace(data.data || { ...inv, status: "revoked" });
        this.confirm.open = false;
        this.$toast.success("Invite cancelled");
      } catch (err) {
        this.$toast.error(apiError(err, "Couldn't cancel the invite"));
      } finally {
        this.busy = null;
      }
    },

    replace(invite) {
      if (!invite?._id) return;
      const i = this.invites.findIndex((x) => x._id === invite._id);
      if (i === -1) this.invites.unshift(invite);
      else this.$set(this.invites, i, { ...this.invites[i], ...invite });
    },
  },
};
</script>
