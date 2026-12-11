<template>
  <AppShell>
    <transition name="page" mode="out-in">
      <router-view />
    </transition>
  </AppShell>
</template>

<script>
// Sidebar, top bar and section tabs come from AppShell (shared by all
// dashboard layouts, see utils/navigation.js).
import AppShell from "@/components/layout/AppShell.vue";

export default {
  name: "DashboardLayout",
  components: { AppShell },
};
</script>
