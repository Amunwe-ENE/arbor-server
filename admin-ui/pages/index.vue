<template>
  <div>
    <h2 class="text-2xl font-bold mb-6">Dashboard</h2>

    <div v-if="loading" class="text-center text-gray-400 py-12">Loading dashboard...</div>

    <template v-else>
      <!-- Stats -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div class="bg-white rounded-lg shadow p-5">
          <p class="text-sm text-gray-500">Active Policies</p>
          <p class="text-3xl font-bold text-arbor-700">{{ stats.active }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-5">
          <p class="text-sm text-gray-500">Inactive Policies</p>
          <p class="text-3xl font-bold text-gray-400">{{ stats.inactive }}</p>
        </div>
        <div class="bg-white rounded-lg shadow p-5">
          <p class="text-sm text-gray-500">Decisions (recent)</p>
          <p class="text-3xl font-bold">
            <span class="text-green-600">{{ stats.allows }}</span>
            /
            <span class="text-red-500">{{ stats.denies }}</span>
          </p>
        </div>
      </div>

      <!-- Recent Decisions -->
      <div class="bg-white rounded-lg shadow overflow-hidden">
        <div class="px-5 py-4 border-b">
          <h3 class="font-semibold">Recent Decisions</h3>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="bg-gray-50 text-left text-gray-500">
              <tr>
                <th class="px-5 py-2">Principal</th>
                <th class="px-5 py-2">Action</th>
                <th class="px-5 py-2">Resource</th>
                <th class="px-5 py-2">Decision</th>
                <th class="px-5 py-2">Time</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="entry in recentDecisions" :key="entry.id" class="border-t hover:bg-gray-50">
                <td class="px-5 py-2 font-mono text-xs">{{ entry.principal }}</td>
                <td class="px-5 py-2 font-mono text-xs">{{ entry.action }}</td>
                <td class="px-5 py-2 font-mono text-xs">{{ entry.resource }}</td>
                <td class="px-5 py-2">
                  <span
                    :class="entry.decision === 'Allow' ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'"
                    class="px-2 py-0.5 rounded text-xs font-medium"
                  >
                    {{ entry.decision }}
                  </span>
                </td>
                <td class="px-5 py-2 text-gray-400 text-xs">
                  {{ new Date(entry.createdAt).toLocaleTimeString() }}
                </td>
              </tr>
              <tr v-if="recentDecisions.length === 0">
                <td colspan="5" class="px-5 py-8 text-center text-gray-400">No recent decisions</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
const policies = usePolicies();
const auditLog = useAuditLog();

const loading = ref(true);
const stats = ref({ active: 0, inactive: 0, allows: 0, denies: 0 });
const recentDecisions = ref<any[]>([]);

onMounted(async () => {
  try {
    const [all, audit] = await Promise.all([
      policies.list(),
      auditLog.query({ limit: 20 }),
    ]);

    stats.value.active = all.filter(p => p.isActive).length;
    stats.value.inactive = all.filter(p => !p.isActive).length;
    recentDecisions.value = audit.data;
    stats.value.allows = audit.data.filter(a => a.decision === 'Allow').length;
    stats.value.denies = audit.data.filter(a => a.decision === 'Deny').length;
  } catch (err) {
    console.error('Dashboard load failed', err);
  } finally {
    loading.value = false;
  }
});
</script>
