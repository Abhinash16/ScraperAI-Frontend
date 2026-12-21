<template>
  <div>
    <SkeletonView v-if="loading && !state" variant="form" :rows="3" />

    <v-alert v-else-if="loadError" type="error" text rounded="lg" class="text-body-2">
      <div class="d-flex align-center flex-wrap">
        <span class="mr-4">{{ loadError }}</span>
        <v-spacer />
        <v-btn small outlined color="error" @click="load">
          <v-icon left size="14">$refresh-cw</v-icon>
          Retry
        </v-btn>
      </div>
    </v-alert>

    <template v-else-if="state">
      <!-- Where customers' prices come from now -->
      <div class="d-flex align-center text-body-2 mb-4" role="status">
        <v-icon size="18" :color="state.source === 'none' ? 'grey' : 'success'" class="mr-2">
          {{ state.source === "none" ? "$info" : "$circle-check" }}
        </v-icon>
        <span class="grey--text text--darken-3">{{ sourceText }}</span>
      </div>

      <!-- How to add products -->
      <h3 id="products-how" class="text-subtitle-2 font-weight-bold grey--text text--darken-4 mb-2">
        How do you want to add your products?
      </h3>
      <v-item-group v-model="view" mandatory role="group" aria-labelledby="products-how" class="mb-4">
        <v-row dense>
          <v-col v-for="o in OPTIONS" :key="o.id" cols="12" sm="6" md="4">
            <v-item v-slot="{ active, toggle }" :value="o.id">
              <v-card
                outlined
                rounded="lg"
                class="d-flex align-start pa-4 fill-height"
                :class="{ 'option--on': active }"
                :aria-pressed="String(active)"
                @click="toggle"
              >
                <v-icon size="20" :color="active ? 'primary' : 'grey'" class="mr-3 mt-1">{{ o.icon }}</v-icon>
                <div class="flex-grow-1">
                  <div class="d-flex align-center flex-wrap">
                    <span class="text-body-2 font-weight-bold grey--text text--darken-4 mr-2">{{ o.title }}</span>
                    <v-chip v-if="inUse === o.id" x-small label color="green lighten-5" text-color="success" class="font-weight-bold">
                      In use
                    </v-chip>
                  </div>
                  <div class="text-caption grey--text text--darken-1">{{ o.text }}</div>
                </div>
              </v-card>
            </v-item>
          </v-col>
        </v-row>
      </v-item-group>

      <v-alert v-if="error" type="error" text dense rounded="lg" class="text-body-2" role="alert">{{ error }}</v-alert>

      <!-- ================= SHEET ================= -->
      <template v-if="view !== 'api'">
        <!-- Live sheet -->
        <v-card v-if="state.live" outlined rounded="lg" class="d-flex align-center flex-wrap px-5 py-4 mb-4">
          <v-icon size="20" color="grey darken-1" class="mr-3">$file-spreadsheet</v-icon>
          <div class="flex-grow-1 mr-4 my-1">
            <div class="text-body-2 font-weight-bold grey--text text--darken-4">
              <a v-if="state.live.google" :href="state.live.google.link" target="_blank" rel="noopener">{{ state.live.fileName }}</a>
              <template v-else>{{ state.live.fileName }}</template>
            </div>
            <div class="text-caption grey--text text--darken-1">
              {{ products(state.live.counts.ready) }} ·
              <template v-if="state.source !== 'sheet'">not in use · </template>
              <template v-if="state.live.google">
                last change {{ state.live.updatedAt | moment("from") }}, checked
                {{ state.live.sync.checkedAt | moment("from") }}
              </template>
              <template v-else>went live {{ state.live.updatedAt | moment("from") }}</template>
            </div>
          </div>
          <v-btn v-if="state.live.google" small text class="my-1 mr-2" :loading="busy === 'check'" @click="checkNow">Check now</v-btn>
          <v-btn v-if="state.source === 'api'" small outlined color="primary" class="my-1 mr-2" :loading="busy === 'source'" @click="useSource('sheet')">
            Use this sheet
          </v-btn>
          <v-btn small text color="error" class="my-1" @click="removing = true">Remove</v-btn>
        </v-card>

        <!-- A change in the Google Sheet that wasn't applied -->
        <v-alert v-if="syncError && !draft" type="warning" text rounded="lg" class="text-body-2 mb-4">
          <strong>Your latest changes aren't live.</strong> {{ syncError.message }}
          Customers get the last good version until then.
          <div v-if="CHECKABLE.includes(syncError.code)" class="mt-2">
            <v-btn small depressed color="primary" :loading="busy === 'link'" @click="connect(state.live.google.link)">
              Check the new version
            </v-btn>
          </div>
        </v-alert>

        <!-- Rows of the live Google Sheet the bot can't use -->
        <ProductProblems
          v-if="!draft && state.live && state.live.google && state.live.problems.length"
          :problems="state.live.problems"
          :errors="state.live.counts.errors"
          hint="Fix them in your Google Sheet; we read it every 15 minutes."
          class="mb-4"
        />

        <!-- Google Sheet link -->
        <v-card v-if="!draft && view === 'google'" outlined rounded="lg" class="pa-5">
          <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4 mb-2">
            {{ state.live && state.live.google ? "Connect a different Google Sheet" : "Connect your Google Sheet" }}
          </div>
          <ol class="text-body-2 grey--text text--darken-1 mb-4">
            <li>In Google Sheets, press <strong>Share</strong> and set General access to <strong>Anyone with the link</strong> (Viewer).</li>
            <li>Open the tab with your products and copy the link from the address bar.</li>
            <li>Paste it here.</li>
          </ol>
          <v-form class="d-flex align-start flex-wrap" @submit.prevent="connect(link)">
            <v-text-field
              v-model.trim="link"
              label="Google Sheet link"
              placeholder="https://docs.google.com/spreadsheets/d/…"
              outlined
              dense
              hide-details
              autocomplete="off"
              class="link mr-2 mb-2"
            />
            <v-btn type="submit" color="primary" depressed rounded class="text-none" :disabled="!link" :loading="busy === 'link'">
              Connect
            </v-btn>
          </v-form>
          <div class="text-caption grey--text text--darken-1 mt-1">
            Anyone who has the link can see the whole sheet, so keep cost prices and suppliers in another
            sheet. After you go live, your changes reach customers within 15 minutes.
          </div>
        </v-card>

        <!-- Upload -->
        <v-card
          v-if="!draft && view === 'file'"
          outlined
          rounded="lg"
          class="drop pa-6 text-center"
          :class="{ 'drop--over': dragging }"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="onDrop"
        >
          <v-icon size="28" color="primary" class="mb-2">$upload</v-icon>
          <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">
            {{ state.live ? "Upload a newer sheet" : "Drop your product sheet here" }}
          </div>
          <div class="text-body-2 grey--text text--darken-1 mb-4">
            Excel (.xlsx) or CSV, any layout. It needs a product name and a price; stock, codes and
            other details are optional.
          </div>
          <v-btn color="primary" depressed rounded class="text-none" :loading="busy === 'upload'" @click="$refs.file.click()">
            Choose file
          </v-btn>
          <div class="text-caption grey--text text--darken-1 mt-3">
            {{ state.live ? "Customers keep getting the current sheet until you go live with the new one." : "Nothing reaches customers until you go live." }}
          </div>
        </v-card>
        <input ref="file" type="file" accept=".xlsx,.csv" hidden aria-label="Product sheet" @change="onPick" />

        <!-- Check the draft -->
        <template v-if="draft">
          <v-card outlined rounded="lg" class="mb-4">
            <div class="d-flex align-center flex-wrap px-5 py-4">
              <div class="flex-grow-1 mr-4">
                <div class="text-subtitle-2 font-weight-bold grey--text text--darken-4">{{ readyText }}</div>
                <div class="text-caption grey--text text--darken-1">
                  {{ draft.fileName }}{{ draft.google ? " (Google Sheet)" : "" }} · not live yet
                </div>
              </div>
              <v-btn v-if="draft.google" small text class="my-1" :loading="busy === 'link'" @click="connect(draft.google.link)">Read it again</v-btn>
              <v-btn v-else small text class="my-1" :loading="busy === 'upload'" @click="$refs.file.click()">Upload again</v-btn>
              <v-btn small text color="error" class="my-1" :loading="busy === 'discard'" @click="discard">Discard</v-btn>
            </div>
            <v-divider />

            <!-- Columns -->
            <div class="pa-5">
              <div class="text-body-2 font-weight-bold grey--text text--darken-4">Check the columns</div>
              <div class="text-caption grey--text text--darken-1 mb-3">
                We matched them from your file. Change any that's wrong.
              </div>
              <v-row dense>
                <v-col v-for="f in FIELDS" :key="f.key" cols="12" sm="6" md="4">
                  <v-select
                    v-model="mapping[f.key]"
                    :items="columns"
                    :label="f.required ? `${f.label} (required)` : f.label"
                    :hint="example(mapping[f.key])"
                    :placeholder="f.required ? 'Choose a column' : 'Not in my file'"
                    :clearable="!f.required"
                    persistent-hint
                    persistent-placeholder
                    outlined
                    dense
                  />
                </v-col>
                <v-col cols="12">
                  <v-select
                    v-model="mapping.details"
                    :items="detailColumns"
                    label="Other details the bot may tell customers (up to 6)"
                    multiple
                    chips
                    small-chips
                    deletable-chips
                    outlined
                    dense
                    hide-details
                  />
                </v-col>
              </v-row>
              <div v-if="mappingChanged" class="d-flex align-center flex-wrap mt-4">
                <v-btn small color="primary" depressed :loading="busy === 'mapping'" :disabled="!mappingReady" @click="saveMapping">
                  Apply columns
                </v-btn>
                <v-btn small text class="ml-2" @click="resetMapping">Undo</v-btn>
              </div>
            </div>
          </v-card>

          <!-- Rows to fix -->
          <ProductProblems
            v-if="draft.problems.length"
            :key="draft.id"
            :problems="draft.problems"
            :errors="draft.counts.errors"
            :hint="draft.google ? 'Fix them in your Google Sheet and read it again, or go live without them.' : 'Fix them in your file and upload it again, or go live without them.'"
            class="mb-4"
          />

          <!-- What the bot will know -->
          <v-card v-if="draft.products.length" outlined rounded="lg" class="mb-4">
            <div class="px-5 py-4 text-body-2 font-weight-bold grey--text text--darken-4">
              What the bot will know
              <span class="font-weight-regular grey--text text--darken-1">
                {{ draft.counts.ready > draft.products.length ? `(first ${draft.products.length} of ${draft.counts.ready})` : "" }}
              </span>
            </div>
            <v-divider />
            <v-simple-table dense class="preview">
              <thead>
                <tr><th>Product</th><th>Price</th><th>Stock</th><th>Details</th></tr>
              </thead>
              <tbody>
                <tr v-for="p in draft.products" :key="p.name">
                  <td>{{ p.name }}</td>
                  <td class="text-no-wrap">{{ priceText(p) }}</td>
                  <td class="text-no-wrap">{{ stockText(p) }}</td>
                  <td>{{ detailText(p) }}</td>
                </tr>
              </tbody>
            </v-simple-table>
            <template v-if="draft.mapping.stock === undefined">
              <v-divider />
              <div class="px-5 py-3 text-caption grey--text text--darken-1">
                There's no stock column, so the bot won't tell customers if something is in stock.
              </div>
            </template>
          </v-card>

          <!-- Test, then go live -->
          <v-card outlined rounded="lg" class="d-flex align-center flex-wrap px-5 py-4">
            <div class="flex-grow-1 mr-4 my-1">
              <div class="text-body-2 font-weight-bold grey--text text--darken-4">Try it, then go live</div>
              <div class="text-caption grey--text text--darken-1">
                {{ goLiveText }}
              </div>
            </div>
            <v-btn outlined color="primary" class="my-1 mr-2" :disabled="!canUseDraft" to="/dashboard/sandbox?products=draft">
              <v-icon left size="16">$play</v-icon>
              Try it
            </v-btn>
            <v-btn color="success" depressed class="my-1" :disabled="!canUseDraft" :loading="busy === 'publish'" @click="publish">
              Go live
            </v-btn>
          </v-card>
        </template>
      </template>

      <!-- ================= API ================= -->
      <template v-else>
        <v-alert v-if="state.source === 'sheet'" text dense color="primary" rounded="lg" class="text-body-2 py-3 mb-4">
          <div class="d-flex align-center flex-wrap">
            <span class="grey--text text--darken-3 mr-4">
              Customers get prices from your sheet.
              {{ state.api.on ? "Your API is ready to take over." : "Set up your API and turn it on, then switch to it here." }}
            </span>
            <v-spacer />
            <v-btn v-if="state.api.on" small depressed color="primary" :loading="busy === 'source'" @click="useSource('api')">
              Use the API instead
            </v-btn>
          </div>
        </v-alert>
        <ProductApiSettings :sheet-in-use="state.source === 'sheet'" @saved="load" />
      </template>
    </template>

    <v-dialog v-model="removing" max-width="440">
      <v-card rounded="lg">
        <v-card-title class="text-h6">Remove this sheet?</v-card-title>
        <v-card-text class="text-body-2">{{ removeText }}</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text rounded class="text-none" @click="removing = false">Cancel</v-btn>
          <v-btn color="error" depressed rounded class="text-none" :loading="busy === 'remove'" @click="remove">Remove sheet</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import apiClient from "@/service/axios";
import ProductApiSettings from "@/components/integrations/ProductApiSettings.vue";
import ProductProblems from "@/components/integrations/ProductProblems.vue";
import SkeletonView from "@/components/ui/SkeletonView.vue";
import { apiError } from "@/utils/knowledge";

// Products and prices (/api/products): from an uploaded file, a Google Sheet
// or the client's product API, one at a time. Backend: documentation/api/products.md

const OPTIONS = [
  { id: "file", icon: "$upload", title: "Upload a file", text: "Your price list in Excel or CSV. Upload it again when prices change." },
  { id: "google", icon: "$file-spreadsheet", title: "Connect a Google Sheet", text: "Change a price in your sheet and the bot knows it within 15 minutes." },
  { id: "api", icon: "$plug", title: "Connect your API", text: "Live prices and stock from your own system. Needs a developer." },
];

const FIELDS = [
  { key: "name", label: "Product name", required: true },
  { key: "price", label: "Price or MRP", required: true },
  { key: "offerPrice", label: "Selling or offer price" },
  { key: "stock", label: "Stock" },
  { key: "brand", label: "Brand" },
  { key: "category", label: "Category" },
  { key: "sku", label: "Product code" },
  { key: "url", label: "Product link" },
];

const STOCK = { in_stock: "In stock", limited: "Few left", out_of_stock: "Out of stock", on_request: "On request" };
// Held changes the client may be happy with: checked again as a draft
const CHECKABLE = ["column_gone", "too_few"];
const MAX_MB = 5;

export default {
  name: "ProductsSetup",

  components: { ProductApiSettings, ProductProblems, SkeletonView },

  data: () => ({
    OPTIONS,
    FIELDS,
    CHECKABLE,
    link: "",
    state: null,
    loading: false,
    loadError: "",
    error: "",
    busy: "",
    view: "file",
    dragging: false,
    mapping: {},
    removing: false,
  }),

  computed: {
    draft() {
      return this.state?.draft || null;
    },
    sourceText() {
      const { source, live } = this.state;
      if (source === "sheet") return `Customers get prices from ${live?.fileName || "your sheet"}.`;
      if (source === "api") return "Customers get prices from your product API.";
      return "No products added yet, so the bot has no price list to answer from.";
    },
    readyText() {
      const { ready, errors } = this.draft.counts;
      if (!ready && !errors) return "Tell us which column is which";
      return `${this.products(ready)} ready${errors ? `, ${errors} need${errors === 1 ? "s" : ""} fixing` : ""}`;
    },
    goLiveText() {
      if (this.mappingChanged) return "Apply your column changes first.";
      if (!this.draft.counts.ready) return "No product is ready yet.";
      if (this.state.source === "api") return "Test the bot with this sheet. Going live replaces your product API as the source of prices; you can switch back.";
      return "Test the bot with this sheet; customers don't see it until you go live.";
    },
    removeText() {
      if (this.state?.source !== "sheet") return "Customers aren't using it now, so nothing changes for them.";
      return this.state.api.on ? "Customers will get prices from your product API instead." : "The bot will have no price list until you add another.";
    },
    columns() {
      return (this.draft?.headers || []).map((text, value) => ({ text, value }));
    },
    detailColumns() {
      const used = FIELDS.map((f) => this.mapping[f.key]);
      return this.columns.filter((c) => !used.includes(c.value));
    },
    cleanMapping() {
      const out = { currency: this.mapping.currency || "INR" };
      FIELDS.forEach(({ key }) => {
        if (Number.isInteger(this.mapping[key])) out[key] = this.mapping[key];
      });
      const used = Object.values(out);
      out.details = (this.mapping.details || []).filter((i) => !used.includes(i));
      return out;
    },
    mappingReady() {
      return this.cleanMapping.name !== undefined && this.cleanMapping.price !== undefined;
    },
    mappingChanged() {
      if (!this.draft) return false;
      const now = this.cleanMapping;
      const saved = this.draft.mapping;
      return (
        FIELDS.some(({ key }) => now[key] !== saved[key]) ||
        [...now.details].sort().join() !== [...(saved.details || [])].sort().join()
      );
    },
    canUseDraft() {
      return this.draft.counts.ready > 0 && !this.mappingChanged;
    },
    // The option customers' prices come from now
    inUse() {
      const { source, live } = this.state;
      return source === "sheet" ? (live?.google ? "google" : "file") : source;
    },
    syncError() {
      return this.state.live?.sync?.error || null;
    },
  },

  async mounted() {
    await this.load();
    if (this.draft) this.view = this.draft.google ? "google" : "file";
    else if (this.state && this.inUse !== "none") this.view = this.inUse;
  },

  methods: {
    async load() {
      this.loading = true;
      this.loadError = "";
      try {
        const { data } = await apiClient.get("/products");
        this.setState(data.data);
      } catch (err) {
        this.loadError = apiError(err, "Couldn't load your products");
      } finally {
        this.loading = false;
      }
    },

    setState(state) {
      this.state = state;
      this.resetMapping();
    },

    resetMapping() {
      const saved = this.draft?.mapping || {};
      const mapping = { currency: saved.currency, details: [...(saved.details || [])] };
      FIELDS.forEach(({ key }) => (mapping[key] = saved[key] ?? null));
      this.mapping = mapping;
    },

    // One request at a time; its error is shown above the panel
    async run(name, request, fallback) {
      if (this.busy) return null;
      this.busy = name;
      this.error = "";
      try {
        const { data } = await request();
        return data.data;
      } catch (err) {
        this.error = apiError(err, fallback);
        return null;
      } finally {
        this.busy = "";
      }
    },

    onPick(event) {
      const [file] = event.target.files;
      event.target.value = ""; // the same file can be picked again after a fix
      if (file) this.upload(file);
    },

    onDrop(event) {
      this.dragging = false;
      const [file] = event.dataTransfer.files;
      if (file) this.upload(file);
    },

    async upload(file) {
      if (file.size > MAX_MB * 1024 * 1024) {
        this.error = `The file is larger than ${MAX_MB} MB. Remove pictures and extra sheets, then upload it again.`;
        return;
      }
      const body = new FormData();
      body.append("file", file);
      const draft = await this.run("upload", () => apiClient.post("/products/upload", body), "Upload failed");
      if (draft) this.setState({ ...this.state, draft });
    },

    async connect(link) {
      const draft = await this.run("link", () => apiClient.post("/products/google-sheet", { link }), "Couldn't read the Google Sheet");
      if (!draft) return;
      this.setState({ ...this.state, draft });
      this.link = "";
    },

    async checkNow() {
      const state = await this.run("check", () => apiClient.post("/products/google-sheet/check"), "Couldn't read the Google Sheet");
      if (!state) return;
      this.setState(state);
      if (state.result === "updated") this.$toast.success("Your changes are live");
      else if (state.result === "unchanged") this.$toast.info("No changes since the last check");
    },

    async saveMapping() {
      const draft = await this.run("mapping", () => apiClient.put("/products/draft/mapping", this.cleanMapping), "Couldn't apply the columns");
      if (draft) this.setState({ ...this.state, draft });
    },

    async publish() {
      const state = await this.run("publish", () => apiClient.post("/products/draft/publish", { draftId: this.draft.id }), "Couldn't go live");
      if (!state) return;
      this.setState(state);
      this.$toast.success("Your products are live");
    },

    async discard() {
      const state = await this.run("discard", () => apiClient.delete("/products/draft"), "Couldn't discard the sheet");
      if (state) this.setState(state);
    },

    async useSource(source) {
      const state = await this.run("source", () => apiClient.put("/products/source", { source }), "Couldn't switch");
      if (!state) return;
      this.setState(state);
      this.$toast.success(source === "api" ? "Customers now get prices from your API" : "Customers now get prices from your sheet");
    },

    async remove() {
      const state = await this.run("remove", () => apiClient.delete("/products/sheet"), "Couldn't remove the sheet");
      this.removing = false;
      if (state) this.setState(state);
    },

    products: (n) => `${n.toLocaleString("en-IN")} product${n === 1 ? "" : "s"}`,

    // The first filled cell of a column, to recognise it by
    example(column) {
      if (!Number.isInteger(column)) return "";
      const value = (this.draft?.sampleRows || []).map((r) => r[column]).find(Boolean);
      return value ? `e.g. ${value}` : "Empty in the first rows";
    },

    money(amount, currency) {
      return new Intl.NumberFormat("en-IN", { style: "currency", currency: currency || "INR", maximumFractionDigits: amount % 1 ? 2 : 0 }).format(amount);
    },

    priceText(p) {
      const price = p.prices[0];
      if (price.amount === null) return "On request";
      const full = this.money(price.amount, price.currency);
      return price.offer ? `${this.money(price.offer.amount, price.currency)} (was ${full})` : full;
    },

    stockText: (p) => STOCK[p.availability?.status] || "Not known",

    detailText: (p) =>
      [p.category, ...Object.entries(p.attributes || {}).map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join(" · ") || "—",
  },
};
</script>

<style scoped>
.v-card.v-sheet.option--on {
  background: var(--accent-soft) !important;
}

.link {
  flex: 1 1 280px;
}

.drop {
  border-style: dashed !important;
}

.drop--over {
  border-color: var(--v-primary-base) !important;
}

.preview td:first-child {
  min-width: 160px;
}
</style>
