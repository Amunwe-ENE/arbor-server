<template>
  <div>
    <h2 class="text-2xl font-bold mb-6">Audit Log</h2>

    <!-- Filters -->
    <div class="flex gap-3 mb-4 flex-wrap">
      <input v-model="filters.principal" placeholder="Principal..." class="border rounded px-3 py-1.5 text-sm" />
      <input v-model="filters.action" placeholder="Action..." class="border rounded px-3 py-1.5 text-sm" />
      <select v-model="filters.decision" class="border rounded px-3 py-1.5 text-sm">
        <option value="">All decisions</option>
        <option value="Allow">Allow</option>
        <option value="Deny">Deny</option>
      </select>
      <input v-model="filters.from" type="date" class="border rounded px-3 py-1.5 text-sm" />
      <input v-model="filters.to" type="date" class="border rounded px-3 py-1.5 text-sm" />
      <button @click="load" class="bg-gray-200 px-4 py-1.5 rounded text-sm hover:bg-gray-300">Search</button>
    </div>

    <!-- Table -->
    <div class="bg-white rounded-lg shadow overflow-hidden">
      <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 text-left text-gray-500">
          <tr>
            <th class="px-4 py-3">Time</th>
            <th class="px-4 py-3">Principal</th>
            <th class="px-4 py-3">Action</th>
            <th class="px-4 py-3">Resource</th>
            <th class="px-4 py-3">Decision</th>
            <th class="px-4 py-3">Duration</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="entry in entries"
            :key="entry.id"
            class="border-t hover:bg-gray-50 cursor-pointer"
            @click="selected = selected?.id === entry.id ? null : entry"
          >
            <td class="px-4 py-2 text-xs text-gray-500">{{ new Date(entry.createdAt).toLocaleString() }}</td>
            <td class="px-4 py-2 font-mono text-xs">{{ entry.principal }}</td>
            <td class="px-4 py-2 font-mono text-xs">{{ entry.action }}</td>
            <td class="px-4 py-2 font-mono text-xs">{{ entry.resource }}</td>
            <td class="px-4 py-2">
              <span
                :class="entry.decision === 'Allow' ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'"
                class="px-2 py-0.5 rounded text-xs font-medium"
              >
                {{ entry.decision }}
              </span>
            </td>
            <td class="px-4 py-2 text-xs text-gray-400">{{ entry.durationMs }}ms</td>
          </tr>
          <tr v-if="entries.length === 0">
            <td colspan="6" class="px-4 py-8 text-center text-gray-400">No audit entries found</td>
          </tr>
        </tbody>
      </table>

      </div>
      <!-- Pagination -->
      <div class="px-4 py-3 border-t flex items-center justify-between text-sm text-gray-500">
        <span>{{ total }} total entries</span>
        <div class="flex gap-2">
          <button @click="page > 0 && (page--, load())" :disabled="page === 0" class="px-3 py-1 border rounded disabled:opacity-30">Prev</button>
          <button @click="page++; load()" :disabled="entries.length < pageSize" class="px-3 py-1 border rounded disabled:opacity-30">Next</button>
        </div>
      </div>
    </div>

    <!-- Detail panel -->
    <div v-if="selected" class="mt-4 bg-white rounded-lg shadow p-4">
      <h3 class="font-semibold mb-3">Decision Detail</h3>
      <div class="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p class="text-gray-500 text-xs">Context Hash</p>
          <p class="font-mono text-xs">{{ selected.contextHash }}</p>
        </div>
        <div>
          <p class="text-gray-500 text-xs">Caller IP</p>
          <p class="font-mono text-xs">{{ selected.callerIp || '-' }}</p>
        </div>
        <div class="col-span-2">
          <p class="text-gray-500 text-xs mb-1">Diagnostics</p>
          <pre class="bg-gray-50 rounded p-2 text-xs font-mono overflow-auto">{{ JSON.stringify(selected.reasons, null, 2) }}</pre>
        </div>
        <div class="col-span-2">
          <p class="text-gray-500 text-xs mb-1">Signed Token</p>
          <textarea readonly :value="selected.signedToken" rows="3" class="w-full bg-gray-50 rounded p-2 text-xs font-mono border-0" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const auditLog = useAuditLog();

const pageSize = 25;
const page = ref(0);
const total = ref(0);
const entries = ref<any[]>([]);
const selected = ref<any>(null);

const filters = reactive({
  principal: '',
  action: '',
  decision: '',
  from: '',
  to: '',
});

async function load() {
  try {
    const result = await auditLog.query({
      ...filters,
      principal: filters.principal || undefined,
      action: filters.action || undefined,
      decision: filters.decision || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      limit: pageSize,
      offset: page.value * pageSize,
    });
    entries.value = result.data;
    total.value = result.total;
  } catch (err) {
    console.error('Failed to load audit log', err);
  }
}

onMounted(load);
</script>
