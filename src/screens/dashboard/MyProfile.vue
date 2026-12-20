<template>
  <div>
    <!-- ================= HEADER ================= -->
    <header class="profile-head mb-6">
      <v-avatar size="48" color="primary" class="mr-4 flex-shrink-0">
        <span class="white--text text-subtitle-1">{{ initials }}</span>
      </v-avatar>
      <div class="flex-grow-1 overflow-hidden mr-4">
        <span v-if="loading && !account" class="sk" style="width: 240px; height: 28px" />
        <template v-else>
          <h1 class="page-title text-truncate">
            {{ user.name || "Your profile" }}
          </h1>
          <div class="d-flex flex-wrap align-center page-subtitle">
            <span class="d-inline-flex align-center mr-3">
              <v-icon size="14" class="mr-1">$message-square</v-icon>
              {{ user.email }}
            </span>
            <span v-if="account && account.company_name" class="d-inline-flex align-center">
              <v-icon size="14" class="mr-1">$building-2</v-icon>
              {{ account.company_name }}
            </span>
          </div>
        </template>
      </div>
      <span v-if="roleName" class="ui-pill tone-accent my-1">
        <v-icon size="14">$shield-user</v-icon>
        {{ roleName }}
      </span>
    </header>

    <div class="settings-layout">
      <!-- ================= SECTION NAV ================= -->
      <SectionList
        :groups="[{ items: sections }]"
        :value="section"
        label="Profile sections"
        @select="setSection"
      />

      <!-- ================= CONTENT ================= -->
      <div class="settings-layout__main profile-content">
          <v-alert v-if="loadError" type="error" text rounded="lg" class="text-body-2">
            <div class="d-flex align-center flex-wrap">
              <span class="mr-4">{{ loadError }}</span>
              <v-spacer />
              <v-btn small outlined color="error" @click="load">
                <v-icon left size="14">$refresh-cw</v-icon>
                Retry
              </v-btn>
            </div>
          </v-alert>

          <SkeletonView v-else-if="!account" variant="form" :rows="3" />

          <!-- ================= YOUR ACCOUNT ================= -->
          <v-card v-else-if="section === 'account'" outlined rounded="lg">
            <div class="d-flex align-center px-5 py-4">
              <v-avatar size="40" tile color="primary lighten-5" class="rounded-lg mr-3 flex-shrink-0">
                <v-icon size="20" color="primary">$user</v-icon>
              </v-avatar>
              <div>
                <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">Your login</div>
                <div class="text-caption grey--text text--darken-1">
                  The user you're signed in as. Ask an admin to change these details or your role.
                </div>
              </div>
            </div>
            <v-divider />
            <v-row no-gutters>
              <v-col v-for="field in accountFields" :key="field.label" cols="12" sm="6">
                <div class="px-5 py-3">
                  <div class="text-caption font-weight-bold text-uppercase grey--text mb-1">
                    {{ field.label }}
                  </div>
                  <div class="text-body-1 grey--text text--darken-4 text-break">
                    <v-chip v-if="field.chip" x-small label outlined :color="field.chip" class="font-weight-bold">
                      {{ field.value }}
                    </v-chip>
                    <template v-else>{{ field.value || "—" }}</template>
                  </div>
                </div>
              </v-col>
            </v-row>
          </v-card>

          <!-- ================= COMPANY ================= -->
          <v-form v-else-if="section === 'company'" ref="companyForm" @submit.prevent="saveCompany">
            <v-card outlined rounded="lg" class="mb-4">
              <div class="d-flex align-center px-5 py-4">
                <v-avatar size="40" tile color="indigo lighten-5" class="rounded-lg mr-3 flex-shrink-0">
                  <v-icon size="20" color="indigo">$building-2</v-icon>
                </v-avatar>
                <div>
                  <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">Company details</div>
                  <div class="text-caption grey--text text--darken-1">
                    Shared by everyone in your company account.
                  </div>
                </div>
              </div>
              <v-divider />
              <v-row dense class="pa-5">
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model.trim="company.company_name"
                    label="Company name"
                    outlined
                    dense
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    v-model.trim="company.name"
                    label="Account owner name"
                    outlined
                    dense
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    :value="account.email"
                    label="Account email"
                    outlined
                    dense
                    disabled
                    persistent-hint
                    hint="Contact support to change"
                  />
                </v-col>
                <v-col cols="12" sm="6">
                  <v-text-field
                    :value="account.phone"
                    label="Account phone"
                    outlined
                    dense
                    disabled
                    persistent-hint
                    hint="Contact support to change"
                  />
                </v-col>
              </v-row>
            </v-card>

            <v-card outlined rounded="lg">
              <div class="d-flex align-center px-5 py-4">
                <v-avatar size="40" tile color="green lighten-5" class="rounded-lg mr-3 flex-shrink-0">
                  <v-icon size="20" color="green darken-1">$globe</v-icon>
                </v-avatar>
                <div>
                  <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">
                    Website and policies
                  </div>
                  <div class="text-caption grey--text text--darken-1">
                    Links the assistant can share with customers.
                  </div>
                </div>
              </div>
              <v-divider />
              <v-row dense class="pa-5">
                <v-col v-for="link in linkFields" :key="link.key" cols="12">
                  <v-text-field
                    v-model.trim="company[link.key]"
                    :label="link.label"
                    :placeholder="link.placeholder"
                    :rules="[urlRule]"
                    outlined
                    dense
                  />
                </v-col>
              </v-row>
              <v-divider />
              <div class="d-flex align-center px-5 py-3">
                <span v-if="companyDirty" class="text-caption amber--text text--darken-3 font-weight-bold">
                  Unsaved changes
                </span>
                <v-spacer />
                <v-btn v-if="companyDirty" text class="mr-2" :disabled="saving" @click="resetCompany">
                  Discard
                </v-btn>
                <v-btn color="primary" depressed type="submit" :loading="saving" :disabled="!companyDirty">
                  <v-icon left size="16">$check</v-icon>
                  Save changes
                </v-btn>
              </div>
            </v-card>
          </v-form>

          <!-- ================= SECURITY ================= -->
          <template v-else-if="section === 'security'">
            <v-card outlined rounded="lg" class="mb-4">
              <div class="d-flex align-center flex-wrap px-5 py-4">
                <v-avatar size="40" tile color="primary lighten-5" class="rounded-lg mr-3 flex-shrink-0">
                  <v-icon size="20" color="primary">$key-round</v-icon>
                </v-avatar>
                <div class="flex-grow-1 mr-4 my-1">
                  <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">Password</div>
                  <div class="text-caption grey--text text--darken-1">
                    <template v-if="hasPassword">
                      One password for every company you're on. Only you can change it.
                    </template>
                    <template v-else>
                      You sign in with Google. Set a password to sign in with your email too.
                    </template>
                  </div>
                </div>
                <v-btn outlined color="primary" class="my-1" @click="resetDialog = true">
                  <v-icon left size="16">$rotate-ccw-key</v-icon>
                  {{ hasPassword ? "Change password" : "Set a password" }}
                </v-btn>
              </div>
            </v-card>

            <v-card outlined rounded="lg" class="mb-4">
              <div class="d-flex align-center px-5 py-4">
                <v-avatar size="40" tile color="grey lighten-4" class="rounded-lg mr-3 flex-shrink-0">
                  <v-icon size="20" color="grey">$shield-check</v-icon>
                </v-avatar>
                <div class="flex-grow-1">
                  <div class="d-flex align-center">
                    <span class="text-subtitle-2 font-weight-bold grey--text text--darken-4 mr-2">
                      Two-factor authentication
                    </span>
                    <v-chip x-small label color="grey lighten-4" class="font-weight-bold">Coming soon</v-chip>
                  </div>
                  <div class="text-caption grey--text text--darken-1">Add a second step when signing in.</div>
                </div>
              </div>
            </v-card>

            <IpAllowlist
              v-if="hasPermission('ip:read') || hasPermission('ip:manage')"
              :can-manage="hasPermission('ip:manage')"
              class="mb-4"
            />

            <v-card outlined rounded="lg">
              <div class="d-flex align-center flex-wrap px-5 py-4">
                <v-avatar size="40" tile color="red lighten-5" class="rounded-lg mr-3 flex-shrink-0">
                  <v-icon size="20" color="error">$log-out</v-icon>
                </v-avatar>
                <div class="flex-grow-1 mr-4 my-1">
                  <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">Sign out</div>
                  <div class="text-caption grey--text text--darken-1">
                    Sign out of the dashboard on this browser.
                  </div>
                </div>
                <v-btn color="error" outlined class="my-1" @click="logout">
                  <v-icon left size="16">$log-out</v-icon>
                  Sign out
                </v-btn>
              </div>
            </v-card>
          </template>
      </div>
    </div>

    <ChangePasswordDialog
      v-model="resetDialog"
      :has-password="hasPassword"
      :email="user.email || ''"
      @saved="onPasswordSaved"
    />
  </div>
</template>

<script>
import apiClient, { setAuthToken } from "@/service/axios";
import ChangePasswordDialog from "@/components/profile/ChangePasswordDialog.vue";
import IpAllowlist from "@/components/profile/IpAllowlist.vue";
import SectionList from "@/components/ui/SectionList.vue";
import SkeletonView from "@/components/ui/SkeletonView.vue";

const SECTIONS = [
  { id: "account", name: "Your account", icon: "$user" },
  { id: "company", name: "Company", icon: "$building-2" },
  { id: "security", name: "Security", icon: "$shield-check" },
];

// Old links used ?tab=0..3
const LEGACY_TABS = ["account", "company", "security"];

const COMPANY_FIELDS = [
  "name",
  "company_name",
  "company_website",
  "company_termsandconditions_url",
  "company_privacypolicy_url",
  "company_aboutus_url",
];

export default {
  components: { SkeletonView, ChangePasswordDialog, IpAllowlist, SectionList },

  data() {
    return {
      sections: SECTIONS,
      linkFields: [
        {
          key: "company_website",
          label: "Website",
          placeholder: "https://example.com",
          icon: "$globe",
        },
        {
          key: "company_aboutus_url",
          label: "About us page",
          placeholder: "https://example.com/about",
          icon: "$info",
        },
        {
          key: "company_termsandconditions_url",
          label: "Terms and conditions",
          placeholder: "https://example.com/terms",
          icon: "$file-text",
        },
        {
          key: "company_privacypolicy_url",
          label: "Privacy policy",
          placeholder: "https://example.com/privacy",
          icon: "$shield",
        },
      ],

      account: null,
      company: {},
      savedCompany: {},
      loading: false,
      loadError: "",
      saving: false,
      resetDialog: false,
    };
  },

  computed: {
    section() {
      const { section, tab } = this.$route.query;
      if (SECTIONS.some((s) => s.id === section)) return section;
      return LEGACY_TABS[parseInt(tab, 10)] || "account";
    },

    user() {
      return this.account?.user || {};
    },

    role() {
      return this.account?.role || this.user.roleId || null;
    },

    roleName() {
      return this.role?.name || "";
    },

    permissions() {
      return this.role?.permissions || [];
    },

    // Whether this login has a password (Google-only logins don't). Older
    // backends don't say: assume it does.
    hasPassword() {
      const v = this.account?.hasPassword ?? this.account?.user?.hasPassword;
      return v !== false;
    },


    initials() {
      const name = (this.user.name || this.user.email || "").trim();
      const parts = name.split(/[\s@.]+/).filter(Boolean);
      return (
        parts
          .slice(0, 2)
          .map((p) => p[0].toUpperCase())
          .join("") || "?"
      );
    },

    accountFields() {
      const active = this.user.status === 1;
      return [
        { label: "Name", value: this.user.name },
        { label: "Email", value: this.user.email },
        { label: "Phone", value: this.user.phone },
        { label: "Role", value: this.roleName },
        {
          label: "Status",
          value: active ? "Active" : "Inactive",
          chip: active ? "success" : "grey",
        },
        {
          label: "Member since",
          value: this.user.createdAt
            ? this.$moment(this.user.createdAt).format("D MMM YYYY")
            : "",
        },
      ];
    },

    companyDirty() {
      return COMPANY_FIELDS.some(
        (f) => (this.company[f] || "") !== (this.savedCompany[f] || ""),
      );
    },
  },

  mounted() {
    this.load();
  },

  methods: {
    hasPermission(perm) {
      return this.permissions.includes("*") || this.permissions.includes(perm);
    },

    setSection(id) {
      if (id === this.section) return;
      this.$router.replace({ query: { section: id } }).catch(() => {});
    },

    urlRule(v) {
      if (!v) return true;
      return /^https?:\/\/\S+\.\S+$/i.test(v) || "Enter a full URL starting with https://";
    },

    applyCompany(source) {
      const values = {};
      COMPANY_FIELDS.forEach((f) => {
        values[f] = source?.[f] || "";
      });
      this.savedCompany = values;
      this.company = { ...values };
    },

    resetCompany() {
      this.company = { ...this.savedCompany };
      this.$refs.companyForm?.resetValidation();
    },

    onPasswordSaved() {
      this.$toast.success(this.hasPassword ? "Password changed" : "Password set");
      if (this.account) this.account = { ...this.account, hasPassword: true };
    },

    async load() {
      this.loading = true;
      this.loadError = "";
      try {
        const { data } = await apiClient.get("/clients/currentUser");
        this.account = data.data;
        this.applyCompany(this.account);
      } catch (err) {
        this.loadError =
          err.response?.data?.message || "Failed to load your profile";
      } finally {
        this.loading = false;
      }
    },

    async saveCompany() {
      if (!this.$refs.companyForm.validate()) return;
      this.saving = true;
      try {
        await apiClient.put("/clients/currentUser/update", { ...this.company });
        this.savedCompany = { ...this.company };
        this.account = { ...this.account, ...this.company };
        this.$toast.success("Company details saved");
      } catch (err) {
        this.$toast.error(
          err.response?.data?.message || "Failed to save company details",
        );
      } finally {
        this.saving = false;
      }
    },

    logout() {
      localStorage.removeItem("user-token");
      setAuthToken(null);
      this.$router.push("/login");
    },
  },
};
</script>

<style scoped>
.profile-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}
</style>
