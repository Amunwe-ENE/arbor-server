<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Mobile header -->
    <div class="lg:hidden bg-gray-900 text-white px-4 py-3 flex items-center justify-between">
      <h1 class="text-lg font-bold"><span class="text-arbor-500">Arbor</span> Admin</h1>
      <button @click="sidebarOpen = !sidebarOpen" class="p-1 rounded hover:bg-gray-800">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
    </div>

    <!-- Sidebar overlay (mobile) -->
    <div v-if="sidebarOpen" class="fixed inset-0 bg-black/50 z-30 lg:hidden" @click="sidebarOpen = false" />

    <!-- Sidebar -->
    <aside
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
      class="fixed inset-y-0 left-0 w-56 bg-gray-900 text-white flex flex-col z-40 transition-transform lg:translate-x-0"
    >
      <div class="p-4 border-b border-gray-700">
        <h1 class="text-lg font-bold tracking-wide">
          <span class="text-arbor-500">Arbor</span> Admin
        </h1>
        <p class="text-xs text-gray-400 mt-1">Cedar Authorization</p>
      </div>
      <nav class="flex-1 p-3 space-y-1">
        <NuxtLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 px-3 py-2 rounded text-sm hover:bg-gray-800 transition-colors"
          active-class="bg-gray-800 text-arbor-500"
          @click="sidebarOpen = false"
        >
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" v-html="item.icon" />
          {{ item.label }}
        </NuxtLink>
      </nav>
      <div class="p-3 border-t border-gray-700">
        <button @click="handleLogout" class="flex items-center gap-3 px-3 py-2 rounded text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-colors w-full">
          <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
          Logout
        </button>
        <p class="text-xs text-gray-600 mt-2 px-3">v0.1.0</p>
      </div>
    </aside>

    <!-- Main -->
    <main class="lg:ml-56 p-4 sm:p-6">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
const sidebarOpen = ref(false);
const apiKey = useCookie('arbor-api-key');

const nav = [
  { to: '/', label: 'Dashboard', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1" />' },
  { to: '/policies', label: 'Policies', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />' },
  { to: '/test-bench', label: 'Test Bench', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />' },
  { to: '/audit-log', label: 'Audit Log', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />' },
  { to: '/schema', label: 'Schema', icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7C5 4 4 5 4 7zm4 1h8m-8 4h8m-8 4h4" />' },
];

function handleLogout() {
  apiKey.value = null;
  navigateTo('/login');
}
</script>
