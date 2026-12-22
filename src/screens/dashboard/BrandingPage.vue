<template>
  <div class="settings-page">
    <ThingsToKnow feature="branding" />

    <PageHeader title="Branding" subtitle="Give the dashboard your company's logo, colours and fonts. Everyone on your team sees it.">
      <v-btn v-if="saved && hasLook" outlined :disabled="busy" @click="resetDialog = true">
        <v-icon left size="16">$rotate-ccw</v-icon>
        Reset
      </v-btn>
    </PageHeader>

    <SkeletonView v-if="loading" variant="form" :rows="4" />

    <v-card v-else-if="loadError" outlined class="pa-5">
      <div class="section-title mb-1">We couldn't load your branding</div>
      <div class="mb-4">{{ loadError }}</div>
      <v-btn outlined @click="load">Try again</v-btn>
    </v-card>

    <template v-else>
      <!-- LOGO: one upload sets up the rest -->
      <v-card outlined class="pa-5 mb-4">
        <div class="section-title">Start with your logo</div>
        <p class="muted mb-4">We take your colours from it and make the icon, favicon and dark version. You can change each one below.</p>
        <button
          type="button"
          class="drop"
          :class="{ 'drop--over': dragging }"
          :disabled="busy"
          @click="pick('auto')"
          @dragover.prevent="dragging = true"
          @dragleave="dragging = false"
          @drop.prevent="onDrop"
        >
          <v-progress-circular v-if="reading" indeterminate size="22" width="2" color="primary" />
          <v-icon v-else size="22">$upload</v-icon>
          <span class="drop__title">{{ form.images.logo ? "Set up again from another logo" : "Upload your logo" }}</span>
          <span class="muted">Drop it here or choose a file. SVG or see-through PNG works best; JPG and WebP work too.</span>
        </button>
        <div v-if="setUp" class="set-up" role="status">
          <v-icon size="16" color="primary">$sparkles</v-icon>
          <span>{{ setUpText }}</span>
        </div>
      </v-card>

      <!-- PICTURES -->
      <v-card outlined class="pa-5 mb-4">
        <div class="section-title mb-3">Logo and icons</div>
        <div class="pictures">
          <div v-for="k in pictures" :key="k.kind" class="picture">
            <div class="picture__box" :class="{ 'picture__box--dark': k.dark }">
              <img v-if="url(k.kind)" :src="url(k.kind)" :alt="k.name" :class="{ 'is-square': k.square }" />
              <span v-else class="picture__none">{{ k.empty }}</span>
            </div>
            <div class="picture__name">{{ k.name }}</div>
            <div class="muted picture__hint">{{ k.hint }}</div>
            <div class="picture__actions">
              <v-btn small outlined :disabled="busy" @click="pick(k.kind)">{{ form.images[k.kind] ? "Replace" : "Upload" }}</v-btn>
              <v-btn v-if="form.images[k.kind]" icon small :disabled="busy" :aria-label="`Remove ${k.name}`" @click="setImage(k.kind, null)">
                <v-icon size="16">$trash-2</v-icon>
              </v-btn>
            </div>
          </div>
        </div>
      </v-card>

      <!-- COLOURS -->
      <v-card outlined class="pa-5 mb-4">
        <div class="section-title mb-3">Colours</div>
        <div v-if="swatches.length > 1" class="swatches mb-4">
          <span class="muted">From your logo</span>
          <button
            v-for="c in swatches"
            :key="c"
            type="button"
            class="swatch"
            :class="{ 'swatch--on': c === form.colors.primary }"
            :style="{ backgroundColor: c }"
            :aria-label="`Use ${c} as the main colour`"
            :aria-pressed="String(c === form.colors.primary)"
            @click="form.colors.primary = c"
          />
        </div>
        <ColorField
          v-model="form.colors.primary"
          class="mb-4"
          fallback="#3b6fdf"
          label="Main colour"
          hint="Buttons, links, selected items and charts"
        />
        <ColorField
          v-model="form.colors.heading"
          :fallback="autoHeading"
          label="Page titles"
          hint="Left empty, a dark shade of your main colour. Titles are white in dark mode"
        />
        <div v-if="adjusted" class="muted mt-4">
          <v-icon size="14" class="mr-1">$info</v-icon>
          This colour is too light for text on white, so buttons and links use {{ adjusted }}.
        </div>
      </v-card>

      <!-- FONTS -->
      <v-card outlined class="pa-5 mb-4">
        <div class="section-title mb-3">Fonts</div>
        <v-row>
          <v-col v-for="f in fontFields" :key="f.key" cols="12" sm="6" class="py-2">
            <label class="field-name" :for="`font-${f.key}`">{{ f.name }}</label>
            <v-select
              :id="`font-${f.key}`"
              :value="form.fonts[f.key] || defaultFonts[f.key]"
              :items="fonts"
              item-text="name"
              item-value="id"
              outlined
              dense
              hide-details
              :menu-props="{ offsetY: true, maxHeight: 420 }"
              @focus="loadFonts"
              @change="form.fonts[f.key] = $event === defaultFonts[f.key] ? null : $event"
            >
              <template #item="{ item }">
                <span :style="{ fontFamily: item.stack }">{{ item.name }}</span>
              </template>
            </v-select>
          </v-col>
        </v-row>
        <div class="sample">
          <div class="page-title">Good morning, {{ form.name || form.companyName || "team" }}</div>
          <div class="mt-1 mb-3">128 conversations today, 94 solved by the bot. ₹2,40,500 in payments.</div>
          <v-btn color="primary" depressed small tabindex="-1" class="mr-2">Main button</v-btn>
          <v-btn outlined small tabindex="-1">Other button</v-btn>
        </div>
      </v-card>

      <!-- NAME AND SIGN-IN -->
      <v-card outlined class="pa-5 mb-4">
        <div class="section-title mb-3">Name and sign-in page</div>
        <label class="field-name" for="brand-name">Name in the browser tab</label>
        <v-text-field
          id="brand-name"
          v-model="form.name"
          :placeholder="form.companyName || 'scraperAI'"
          outlined
          dense
          maxlength="40"
          hint="Empty: scraperAI"
          persistent-hint
          class="mb-4 narrow"
        />
        <label class="field-name" for="brand-slug">Sign-in page address</label>
        <v-text-field
          id="brand-slug"
          :value="form.slug"
          :placeholder="suggestedSlug"
          outlined
          dense
          maxlength="40"
          :prefix="loginPrefix"
          :error-messages="slugError"
          hint="Share this link with your team. Anyone can still sign in from the usual page"
          persistent-hint
          class="slug"
          @input="onSlug"
        />
        <v-btn v-if="saved.slug" small outlined class="mt-3" @click="copyLink">
          <v-icon left size="14">$copy</v-icon>
          Copy sign-in link
        </v-btn>
      </v-card>

      <!-- SAVE -->
      <transition name="bar">
        <div v-if="dirty" class="save-bar">
          <span class="save-bar__text">You're seeing a preview. Your team sees it once you save.</span>
          <v-btn outlined small :disabled="busy" @click="discard">Discard</v-btn>
          <v-btn color="primary" depressed small :loading="saving" :disabled="reading || !!slugError" @click="save">Save</v-btn>
        </div>
      </transition>
    </template>

    <input ref="file" type="file" class="d-none" :accept="accept" @change="onFile" />

    <v-dialog v-model="resetDialog" max-width="420">
      <v-card>
        <v-card-text class="pt-6 pb-2">
          <div class="section-title mb-1">Go back to scraperAI's look?</div>
          <div>Your logo, icons, colours, fonts and name are deleted for everyone on your team. The sign-in address stays.</div>
        </v-card-text>
        <v-card-actions class="px-6 pb-5 pt-4">
          <v-spacer />
          <v-btn outlined :disabled="saving" @click="resetDialog = false">Cancel</v-btn>
          <v-btn depressed color="error" :loading="saving" @click="reset">Reset</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import ColorField from "@/components/branding/ColorField.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import SkeletonView from "@/components/ui/SkeletonView.vue";
import ThingsToKnow from "@/components/ThingsToKnow.vue";
import { ACCEPT, brandFromLogo, brandImage } from "@/utils/brandFromLogo";
import { headingFrom, palette } from "@/utils/brandColors";
import {
  DEFAULT_FONTS,
  FONTS,
  assetUrl,
  emptyBrand,
  getBranding,
  normalizeBrand,
  removeBrandImage,
  resetBranding,
  saveBranding,
  setCompanyBrand,
  setPreview,
  uploadBrandImage,
} from "@/utils/branding";

const KINDS = ["logo", "logoDark", "icon", "favicon"];
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const copy = (v) => JSON.parse(JSON.stringify(v));
const messageOf = (err, fallback) => err?.response?.data?.message || fallback;

// The company's look (backend documentation/api/branding.md). Edits apply to
// the whole dashboard at once as a preview, only here, until saved.
export default {
  name: "BrandingPage",

  components: { ColorField, PageHeader, SkeletonView, ThingsToKnow },

  data: () => ({
    accept: ACCEPT,
    fonts: FONTS,
    defaultFonts: DEFAULT_FONTS,
    fontFields: [
      { key: "body", name: "Text" },
      { key: "heading", name: "Page titles" },
    ],
    loading: true,
    loadError: "",
    saved: null,
    form: emptyBrand(),
    swatches: [],
    setUp: null,
    reading: false,
    saving: false,
    dragging: false,
    resetDialog: false,
  }),

  computed: {
    busy() {
      return this.reading || this.saving;
    },
    dirty() {
      return !!this.saved && JSON.stringify(this.clean(this.form)) !== JSON.stringify(this.clean(this.saved));
    },
    hasLook() {
      const { name, colors, fonts, images } = this.saved;
      return !!name || [colors, fonts, images].some((g) => Object.values(g).some(Boolean));
    },
    pictures() {
      return [
        { kind: "logo", name: "Logo", hint: "Sidebar, sign-in page and invite emails", empty: "No logo" },
        { kind: "logoDark", name: "Logo for dark mode", hint: "Empty: your logo on a white plate", empty: "None", dark: true },
        { kind: "icon", name: "Icon", hint: "Square. Menu and browser tab", empty: "No icon", square: true },
        { kind: "favicon", name: "Favicon", hint: "Empty: your icon", empty: "Same as icon", square: true },
      ];
    },
    setUpText() {
      const { iconFrom, colors, logoDark } = this.setUp;
      const icon = {
        symbol: "the icon from the symbol or first letter in your logo",
        logo: "the icon from your logo",
        initial: "an icon with your initial (upload your own if you have one)",
      }[iconFrom];
      const parts = [icon, logoDark && "a version for dark mode", colors.length && "your colours"].filter(Boolean);
      const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];
      return `Done: we set ${list}.`;
    },
    autoHeading() {
      return this.form.colors.primary ? headingFrom(this.form.colors.primary) : "#152443";
    },
    adjusted() {
      const hex = this.form.colors.primary;
      const p = hex && palette(hex);
      return p && p.adjusted ? p.primary : "";
    },
    loginPrefix() {
      return `${window.location.host}/login?org=`;
    },
    suggestedSlug() {
      const s = (this.form.companyName || "your-company").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      return s.slice(0, 40).replace(/^-+|-+$/g, "") || "your-company";
    },
    slugError() {
      const s = this.form.slug;
      return s && !SLUG_RE.test(s) ? "3 to 40 lowercase letters, numbers and dashes" : "";
    },
  },

  watch: {
    form: {
      deep: true,
      handler() {
        setPreview(this.dirty ? normalizeBrand(this.clean(this.form)) : null);
      },
    },
  },

  created() {
    // Pictures chosen but not saved: kind → Blob (kept out of `data`)
    this.files = {};
    this.urls = [];
    this.load();
  },

  mounted() {
    window.addEventListener("beforeunload", this.onBeforeUnload);
  },

  beforeDestroy() {
    window.removeEventListener("beforeunload", this.onBeforeUnload);
    setPreview(null);
    this.urls.forEach((u) => URL.revokeObjectURL(u));
  },

  beforeRouteLeave(to, from, next) {
    if (this.dirty && !window.confirm("You have unsaved changes. Leave without saving?")) {
      next(false);
      return;
    }
    next();
  },

  methods: {
    clean(brand) {
      return { ...copy(brand), name: (brand.name || "").trim() || null, slug: brand.slug || null };
    },

    url(kind) {
      return assetUrl(this.form.images[kind]);
    },

    onBeforeUnload(e) {
      if (!this.dirty) return;
      e.preventDefault();
      e.returnValue = "";
    },

    show(data) {
      const brand = normalizeBrand(data);
      this.files = {};
      this.saved = brand;
      this.form = copy(brand);
      setPreview(null);
    },

    async load() {
      this.loading = true;
      this.loadError = "";
      try {
        this.show(await getBranding());
      } catch (err) {
        this.loadError =
          err?.response?.status === 404
            ? "Branding isn't available on your account yet. Try again in a little while."
            : messageOf(err, "Check your connection and try again.");
      } finally {
        this.loading = false;
      }
    },

    loadFonts() {
      FONTS.forEach((f) => f.load().catch(() => {}));
    },

    onSlug(v) {
      this.form.slug = String(v || "").trim().toLowerCase() || null;
    },

    /* ---------- pictures ---------- */

    pick(kind) {
      this.picking = kind;
      this.$refs.file.value = "";
      this.$refs.file.click();
    },

    onFile(e) {
      const file = e.target.files[0];
      if (file) this.take(this.picking, file);
    },

    onDrop(e) {
      this.dragging = false;
      const file = e.dataTransfer.files[0];
      if (file && !this.busy) this.take("auto", file);
    },

    setImage(kind, blob) {
      if (blob) {
        const url = URL.createObjectURL(blob);
        this.urls.push(url);
        this.files[kind] = blob;
        this.form.images[kind] = url;
      } else {
        delete this.files[kind];
        this.form.images[kind] = null;
      }
    },

    async take(kind, file) {
      this.reading = true;
      try {
        if (kind === "auto") await this.setUpFrom(file);
        else this.setImage(kind, await brandImage(kind, file));
      } catch (err) {
        this.$toast.error(err?.message || "We couldn't read this picture. Try a PNG.");
      } finally {
        this.reading = false;
      }
    },

    async setUpFrom(file) {
      const made = await brandFromLogo(file, this.form.companyName);
      this.setImage("logo", made.logo);
      this.setImage("logoDark", made.logoDark);
      this.setImage("icon", made.icon);
      this.setImage("favicon", null);
      this.swatches = made.colors;
      // A black and white logo has no colour of its own: scraperAI's stays
      this.form.colors = { primary: made.colors[0] || null, heading: null };
      this.setUp = { iconFrom: made.iconFrom, colors: made.colors, logoDark: !!made.logoDark };
    },

    /* ---------- saving ---------- */

    async save() {
      const form = this.clean(this.form);
      const body = {};
      ["name", "slug", "colors", "fonts"].forEach((k) => {
        if (JSON.stringify(form[k]) !== JSON.stringify(this.saved[k])) body[k] = form[k];
      });
      this.saving = true;
      try {
        // Settings first: they're what the server may refuse (a taken address).
        // Each step is kept in `saved`, so trying again only sends what's left.
        const keep = (data) => {
          this.saved = normalizeBrand(data);
        };
        if (Object.keys(body).length) keep(await saveBranding(body));
        for (const kind of KINDS) {
          if (this.files[kind]) {
            keep(await uploadBrandImage(kind, this.files[kind]));
            delete this.files[kind];
            this.form.images[kind] = this.saved.images[kind];
          } else if (this.saved.images[kind] && !this.form.images[kind]) {
            keep(await removeBrandImage(kind));
          }
        }
        setCompanyBrand(this.saved);
        this.show(this.saved);
        this.setUp = null;
        this.$toast.success("Branding saved");
      } catch (err) {
        setCompanyBrand(this.saved);
        this.$toast.error(messageOf(err, "Couldn't save. Check your connection and try again."));
      } finally {
        this.saving = false;
      }
    },

    discard() {
      this.setUp = null;
      this.swatches = [];
      this.show(this.saved);
    },

    async reset() {
      this.saving = true;
      try {
        this.show(await resetBranding());
        setCompanyBrand(this.saved);
        this.setUp = null;
        this.swatches = [];
        this.resetDialog = false;
        this.$toast.success("Back to scraperAI's look");
      } catch (err) {
        this.$toast.error(messageOf(err, "Couldn't reset. Try again."));
      } finally {
        this.saving = false;
      }
    },

    async copyLink() {
      const link = `${window.location.origin}/login?org=${this.saved.slug}`;
      try {
        await navigator.clipboard.writeText(link);
        this.$toast.success("Link copied");
      } catch {
        this.$toast.info(link);
      }
    },
  },
};
</script>

<style scoped>
.drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 100%;
  padding: 28px 20px;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-lg);
  background-color: var(--bg);
  color: var(--text);
  text-align: center;
  transition: border-color var(--duration) var(--ease), background-color var(--duration) var(--ease);
}
.drop:hover:not(:disabled),
.drop--over {
  border-color: var(--accent);
  background-color: var(--accent-soft);
}
.drop:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.drop__title {
  margin-top: 4px;
  font-size: 15px;
  font-weight: 500;
}
.set-up {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 14px;
}

.pictures {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 20px;
}
.picture {
  display: flex;
  flex-direction: column;
}
.picture__box {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 104px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background-color: #ffffff;
}
.picture__box--dark {
  background-color: #0f0f0f;
}
.picture__box img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
.picture__box img.is-square {
  width: 48px;
  height: 48px;
}
.picture__none {
  color: #858585;
  font-size: 13px;
}
.picture__name {
  margin-top: 10px;
  font-weight: 500;
}
.picture__hint {
  flex: 1;
}
.picture__actions {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 8px;
}

.swatches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.swatch {
  width: 28px;
  height: 28px;
  border: 1px solid var(--border-strong);
  border-radius: 50%;
}
.swatch--on,
.swatch:focus-visible {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}

.field-name {
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
}
.narrow {
  max-width: 360px;
}
.slug {
  max-width: 560px;
}
.sample {
  margin-top: 16px;
  padding: 20px;
  border-radius: var(--radius);
  background-color: var(--bg);
}

.save-bar {
  position: sticky;
  bottom: 16px;
  z-index: 5;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background-color: var(--surface);
  box-shadow: var(--shadow-pop);
}
.save-bar__text {
  flex: 1 1 220px;
}
.bar-enter-active,
.bar-leave-active {
  transition: opacity var(--duration) var(--ease);
}
.bar-enter,
.bar-leave-to {
  opacity: 0;
}
</style>
