<template>
  <v-card outlined rounded="lg">
    <div class="px-5 py-4">
      <div class="text-body-2 font-weight-bold grey--text text--darken-4">
        {{ errors ? `${errors.toLocaleString("en-IN")} row${errors === 1 ? "" : "s"} left out` : "Worth checking" }}
      </div>
      <div class="text-caption grey--text text--darken-1">{{ hint }}</div>
    </div>
    <v-divider />
    <v-simple-table dense>
      <thead>
        <tr><th>Row</th><th>Product</th><th>What's wrong</th></tr>
      </thead>
      <tbody>
        <tr v-for="(p, i) in shown" :key="i">
          <td>{{ p.row }}</td>
          <td>{{ p.name || "—" }}</td>
          <td>
            <span v-if="p.level === 'warning'" class="grey--text text--darken-1">Kept: </span>{{ p.message }}
          </td>
        </tr>
      </tbody>
    </v-simple-table>
    <v-btn v-if="problems.length > shown.length" text small color="primary" class="ma-2" @click="all = true">
      Show all {{ problems.length }}
    </v-btn>
  </v-card>
</template>

<script>
const FEW = 10;

// Rows of a product sheet the bot can't use, or uses in part (ProductsSetup)
export default {
  name: "ProductProblems",

  props: {
    problems: { type: Array, required: true },
    errors: { type: Number, default: 0 },
    hint: { type: String, default: "" },
  },

  data: () => ({ all: false }),

  computed: {
    shown() {
      return this.all ? this.problems : this.problems.slice(0, FEW);
    },
  },
};
</script>
