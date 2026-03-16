<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Sidebar -->
    <aside class="fixed inset-y-0 left-0 w-56 bg-gray-900 text-white flex flex-col">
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
          class="flex items-center gap-2 px-3 py-2 rounded text-sm hover:bg-gray-800 transition-colors"
          active-class="bg-gray-800 text-arbor-500"
        >
          <span class="w-5 text-center">{{ item.icon }}</span>
          {{ item.label }}
        </NuxtLink>
      </nav>
      <div class="p-3 border-t border-gray-700 text-xs text-gray-500">
        v0.1.0
      </div>
    </aside>

    <!-- Main -->
    <main class="ml-56 p-6">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
const nav = [
  { to: '/', label: 'Dashboard', icon: '~' },
  { to: '/policies', label: 'Policies', icon: '#' },
  { to: '/test-bench', label: 'Test Bench', icon: '>' },
  { to: '/audit-log', label: 'Audit Log', icon: '=' },
  { to: '/schema', label: 'Schema', icon: '{}' },
];
</script>
