<template>
  <div class="skv sk-fade" :class="`skv--${variant}`" role="status" aria-busy="true">
    <span class="d-sr-only">{{ label }}</span>

    <!-- LIST: rows of avatar + two lines + a pill, in one card -->
    <div v-if="variant === 'list'" :class="{ 'skv-card': card }">
      <div v-for="n in rows" :key="n" class="skv-row">
        <span v-if="avatar" class="sk sk--circle" :style="box(36, 36)" />
        <div class="skv-grow">
          <span class="sk" :style="line(w(n, [38, 52, 30, 46]), 12)" />
          <span class="sk mt-2" :style="line(w(n, [70, 58, 76, 62]), 10)" />
        </div>
        <span v-if="trailing" class="sk sk--pill d-none d-sm-block" :style="box(64, 22)" />
      </div>
    </div>

    <!-- STACK: one card per row (issues, notices, test questions) -->
    <template v-else-if="variant === 'stack'">
      <div v-for="n in rows" :key="n" class="skv-card skv-card--pad mb-3">
        <div class="skv-row skv-row--flat">
          <span v-if="avatar" class="sk" :style="box(36, 36, 10)" />
          <div class="skv-grow">
            <span class="sk" :style="line(w(n, [44, 58, 36]), 13)" />
            <span class="sk mt-2" :style="line(w(n, [82, 70, 88]), 10)" />
            <span class="sk mt-2" :style="line(w(n, [56, 48, 64]), 10)" />
          </div>
          <span class="sk sk--pill" :style="box(84, 30)" />
        </div>
      </div>
    </template>

    <!-- CARDS: a grid of cards (sources, actions, integrations) -->
    <div v-else-if="variant === 'cards'" class="skv-grid">
      <div v-for="n in rows" :key="n" class="skv-card skv-card--pad">
        <div class="d-flex align-center">
          <span class="sk" :style="box(40, 40, 12)" />
          <div class="skv-grow ml-3">
            <span class="sk" :style="line(w(n, [62, 48, 70]), 13)" />
            <span class="sk mt-2" :style="line(w(n, [38, 46, 30]), 10)" />
          </div>
        </div>
        <span class="sk mt-5" :style="line(92, 10)" />
        <span class="sk mt-2" :style="line(w(n, [64, 74, 56]), 10)" />
        <div class="d-flex mt-5" style="gap: 8px">
          <span class="sk sk--pill" :style="box(72, 24)" />
          <span class="sk sk--pill" :style="box(56, 24)" />
        </div>
      </div>
    </div>

    <!-- TILES: small link tiles (dashboard home) -->
    <div v-else-if="variant === 'tiles'" class="skv-grid skv-grid--tiles">
      <div v-for="n in rows" :key="n" class="skv-card skv-card--pad d-flex align-center">
        <span class="sk" :style="box(40, 40, 12)" />
        <div class="skv-grow ml-3">
          <span class="sk" :style="line(w(n, [52, 40, 60]), 13)" />
          <span class="sk mt-2" :style="line(w(n, [76, 66, 84]), 10)" />
        </div>
      </div>
    </div>

    <!-- TABLE: a header and rows of columns -->
    <div v-else-if="variant === 'table'" :class="{ 'skv-card': card }">
      <div v-if="head" class="skv-trow skv-trow--head">
        <span v-for="c in cols" :key="c" class="skv-cell">
          <span class="sk" :style="line(c === 1 ? 40 : 55, 9)" />
        </span>
      </div>
      <div v-for="n in rows" :key="n" class="skv-trow">
        <span v-for="c in cols" :key="c" class="skv-cell">
          <span
            class="sk"
            :class="{ 'sk--pill': c === cols && cols > 2 }"
            :style="c === cols && cols > 2 ? box(64, 22) : line(w(n + c, [72, 54, 86, 62, 44]), 11)"
          />
        </span>
      </div>
    </div>

    <!-- FORM: settings cards with labelled fields and a save button -->
    <template v-else-if="variant === 'form'">
      <div class="skv-card skv-card--pad mb-4 d-flex align-center">
        <span class="sk" :style="box(44, 44, 12)" />
        <div class="skv-grow ml-3">
          <span class="sk" :style="line(32, 14)" />
          <span class="sk mt-2" :style="line(54, 10)" />
        </div>
        <span class="sk sk--pill d-none d-sm-block" :style="box(76, 26)" />
      </div>
      <div class="skv-card skv-card--pad">
        <span class="sk" :style="line(26, 15)" />
        <span class="sk mt-2 mb-6" :style="line(48, 10)" />
        <div v-for="n in rows" :key="n" class="mb-5">
          <span class="sk mb-2" :style="box(w(n, [96, 120, 80]), 10)" />
          <span class="sk" :style="{ width: '100%', height: '42px', borderRadius: '12px' }" />
        </div>
        <div class="d-flex justify-end mt-2">
          <span class="sk sk--pill" :style="box(112, 38)" />
        </div>
      </div>
    </template>

    <!-- STATS: KPI tiles, then a chart -->
    <template v-else-if="variant === 'stats'">
      <div class="skv-stats mb-4">
        <div v-for="n in cols" :key="n" class="skv-card skv-card--pad">
          <span class="sk" :style="line(w(n, [56, 44, 62]), 10)" />
          <span class="sk mt-3" :style="box(w(n, [72, 56, 88]), 26)" />
          <span class="sk mt-3" :style="line(w(n, [70, 60, 52]), 9)" />
        </div>
      </div>
      <div v-if="chart" class="skv-card skv-card--pad">
        <span class="sk" :style="line(22, 14)" />
        <span class="sk mt-2" :style="line(36, 10)" />
        <div class="skv-bars mt-6">
          <span v-for="(h, i) in bars" :key="i" class="sk" :style="{ height: `${h}%` }" />
        </div>
      </div>
    </template>

    <!-- CHART: one chart card -->
    <div v-else-if="variant === 'chart'" :class="{ 'skv-card skv-card--pad': card }">
      <div class="skv-bars" :style="{ height: `${height}px` }">
        <span v-for="(h, i) in bars" :key="i" class="sk" :style="{ height: `${h}%` }" />
      </div>
    </div>

    <!-- DONUT: a pie/donut chart with its legend -->
    <div
      v-else-if="variant === 'donut'"
      class="skv-donut"
      :class="{ 'skv-card skv-card--pad': card }"
      :style="{ height: `${height}px` }"
    >
      <span class="sk sk--circle skv-donut__ring" />
      <div class="skv-donut__legend">
        <div v-for="n in 4" :key="n" class="d-flex align-center">
          <span class="sk sk--circle" :style="box(10, 10)" />
          <span class="sk ml-2" :style="box(w(n, [72, 56, 84, 64]), 10)" />
        </div>
      </div>
    </div>

    <!-- CHAT: message bubbles, theirs left and ours right -->
    <div v-else-if="variant === 'chat'" class="skv-chat">
      <div
        v-for="n in rows"
        :key="n"
        class="skv-bubble-row"
        :class="{ 'skv-bubble-row--me': n % 3 === 2 }"
      >
        <span v-if="n % 3 !== 2" class="sk sk--circle" :style="box(28, 28)" />
        <span
          class="sk skv-bubble"
          :style="{ width: `${w(n, [46, 34, 58, 40, 28])}%`, height: `${n % 2 ? 44 : 64}px` }"
        />
      </div>
    </div>

    <!-- DETAIL: main column and a side card -->
    <div v-else-if="variant === 'detail'" class="skv-detail">
      <div>
        <div class="skv-card skv-card--pad mb-4">
          <span class="sk" :style="line(40, 16)" />
          <span class="sk mt-4" :style="line(96, 10)" />
          <span class="sk mt-2" :style="line(88, 10)" />
          <span class="sk mt-2" :style="line(64, 10)" />
        </div>
        <div class="skv-card">
          <div v-for="n in rows" :key="n" class="skv-row">
            <div class="skv-grow">
              <span class="sk" :style="line(w(n, [46, 58, 38]), 12)" />
              <span class="sk mt-2" :style="line(w(n, [72, 64, 80]), 10)" />
            </div>
          </div>
        </div>
      </div>
      <div class="skv-card skv-card--pad">
        <span class="sk" :style="line(46, 14)" />
        <span class="sk mt-4" :style="{ width: '100%', height: '140px', borderRadius: '12px' }" />
        <span class="sk sk--pill mt-4" :style="{ width: '100%', height: '38px' }" />
      </div>
    </div>

    <!-- PAGE: a generic page while its code loads -->
    <template v-else>
      <div class="skv-card skv-card--pad mb-4">
        <span class="sk" :style="line(30, 15)" />
        <span class="sk mt-3" :style="line(72, 10)" />
        <span class="sk mt-2" :style="line(56, 10)" />
      </div>
      <div class="skv-card">
        <div v-for="n in 5" :key="n" class="skv-row">
          <span class="sk sk--circle" :style="box(36, 36)" />
          <div class="skv-grow">
            <span class="sk" :style="line(w(n, [38, 52, 30, 46]), 12)" />
            <span class="sk mt-2" :style="line(w(n, [70, 58, 76, 62]), 10)" />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
// Loading placeholder shaped like the content it stands in for. Pick the
// variant that matches the page: list, stack, cards, tiles, table, form,
// stats, chart, donut, chat, detail or page. Bones shimmer in step (app.css .sk)
// and the whole thing fades in after a beat, so quick loads don't flash.
export default {
  name: "SkeletonView",

  props: {
    variant: { type: String, default: "page" },
    // Rows (list, stack, table, form fields, chat) or cards (cards, tiles)
    rows: { type: Number, default: 5 },
    // Table columns, or stat tiles
    cols: { type: Number, default: 4 },
    // list: show the leading avatar / trailing pill
    avatar: { type: Boolean, default: true },
    trailing: { type: Boolean, default: true },
    // list, table, chart: draw the outlined card around it
    card: { type: Boolean, default: true },
    // table: draw the header row (off inside a v-data-table, which has its own)
    head: { type: Boolean, default: true },
    // stats: add a chart card under the tiles
    chart: { type: Boolean, default: true },
    // chart, donut: plot height in px
    height: { type: Number, default: 220 },
    label: { type: String, default: "Loading…" },
  },

  data: () => ({
    bars: [42, 58, 36, 72, 64, 88, 54, 70, 46, 82, 60, 76],
  }),

  methods: {
    // Varied widths, so rows don't look stamped out
    w(n, list) {
      return list[(n - 1) % list.length];
    },
    line(pct, h) {
      return { width: `${pct}%`, height: `${h}px` };
    },
    box(wpx, h, r) {
      const s = { width: `${wpx}px`, height: `${h}px` };
      if (r) s.borderRadius = `${r}px`;
      return s;
    },
  },
};
</script>

<style scoped>
.skv-card {
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background-color: var(--surface);
  overflow: hidden;
}

.skv-card--pad {
  padding: 20px;
}

.skv-grow {
  flex: 1 1 auto;
  min-width: 0;
}

.skv-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
}

.skv-row + .skv-row {
  border-top: 1px solid var(--border);
}

.skv-row--flat {
  padding: 0;
}

.skv-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
}

.skv-grid--tiles {
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.skv-trow {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
}

.skv-trow + .skv-trow {
  border-top: 1px solid var(--border);
}

.skv-trow--head {
  padding-top: 14px;
  padding-bottom: 14px;
  background-color: var(--surface-2);
}

.skv-trow--head .sk {
  opacity: 0.7;
}

.skv-cell {
  flex: 1 1 0;
  min-width: 0;
}

.skv-cell:first-child {
  flex-grow: 1.6;
}

.skv-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}

.skv-bars {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  height: 220px;
}

.skv-bars .sk {
  flex: 1 1 0;
  border-radius: 8px 8px 4px 4px;
}

.skv-donut {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 28px;
}

.skv-donut__ring {
  width: min(200px, 60%);
  aspect-ratio: 1;
  -webkit-mask: radial-gradient(circle, transparent 46%, #000 47%);
  mask: radial-gradient(circle, transparent 46%, #000 47%);
}

.skv-donut__legend {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.skv-chat {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 4px;
}

.skv-bubble-row {
  display: flex;
  align-items: flex-end;
  gap: 10px;
}

.skv-bubble-row--me {
  justify-content: flex-end;
}

.skv-bubble {
  min-width: 120px;
  border-radius: 18px 18px 18px 6px;
}

.skv-bubble-row--me .skv-bubble {
  border-radius: 18px 18px 6px 18px;
}

.skv-detail {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 959px) {
  .skv-detail {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 599px) {
  .skv-row,
  .skv-trow {
    padding: 14px 16px;
  }

  .skv-trow .skv-cell:nth-child(n + 4) {
    display: none;
  }
}
</style>
