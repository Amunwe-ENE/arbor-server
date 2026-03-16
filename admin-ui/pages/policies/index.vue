<template>
  <div>
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-2xl font-bold">Policies</h2>
      <NuxtLink to="/policies/new" class="bg-arbor-600 text-white px-4 py-2 rounded hover:bg-arbor-700 text-sm">
        + New Policy
      </NuxtLink>
    </div>

    <!-- Filters -->
    <div class="flex gap-3 mb-4">
      <input
        v-model="search"
        type="text"
        placeholder="Search by name..."
        class="border rounded px-3 py-1.5 text-sm flex-1 max-w-xs"
      />
      <select v-model="activeFilter" class="border rounded px-3 py-1.5 text-sm">
        <option value="">All</option>
        <option value="true">Active</option>
        <option value="false">Inactive</option>
      </select>
    </div>

    <div v-if="loading" class="bg-white rounded-lg shadow p-12 text-center text-gray-400">Loading policies...</div>

    <!-- Table -->
    <div v-else class="bg-white rounded-lg shadow overflow-hidden">
      <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 text-left text-gray-500">
          <tr>
            <th class="px-5 py-3">Name</th>
            <th class="px-5 py-3">Tags</th>
            <th class="px-5 py-3">Active</th>
            <th class="px-5 py-3">Created By</th>
            <th class="px-5 py-3">Updated</th>
            <th class="px-5 py-3 w-20"></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="policy in filtered"
            :key="policy.id"
            class="border-t hover:bg-gray-50 cursor-pointer"
            @click="navigateTo(`/policies/${policy.id}`)"
          >
            <td class="px-5 py-3">
              <div class="font-medium">{{ policy.name }}</div>
              <div class="text-xs text-gray-400 mt-0.5">{{ policy.description }}</div>
            </td>
            <td class="px-5 py-3">
              <span
                v-for="tag in policy.tags"
                :key="tag"
                class="inline-block bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs mr-1"
              >
                {{ tag }}
              </span>
            </td>
            <td class="px-5 py-3">
              <button
                @click.stop="handleToggle(policy)"
                :class="policy.isActive ? 'bg-arbor-500' : 'bg-gray-300'"
                class="w-10 h-5 rounded-full relative transition-colors"
              >
                <span
                  :class="policy.isActive ? 'translate-x-5' : 'translate-x-0.5'"
                  class="inline-block w-4 h-4 rounded-full bg-white shadow transform transition-transform absolute top-0.5"
                />
              </button>
            </td>
            <td class="px-5 py-3 text-gray-500">{{ policy.createdBy || '-' }}</td>
            <td class="px-5 py-3 text-gray-400 text-xs">
              {{ new Date(policy.updatedAt).toLocaleDateString() }}
            </td>
            <td class="px-5 py-3">
              <button
                @click.stop="handleDelete(policy)"
                class="text-red-400 hover:text-red-600 text-xs"
              >
                Delete
              </button>
            </td>
          </tr>
          <tr v-if="filtered.length === 0">
            <td colspan="6" class="px-5 py-8 text-center text-gray-400">
              No policies found
            </td>
          </tr>
        </tbody>
      </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const policiesApi = usePolicies();
const allPolicies = ref<any[]>([]);
const loading = ref(true);
const search = ref('');
const activeFilter = ref('');

const filtered = computed(() => {
  return allPolicies.value.filter(p => {
    if (search.value && !p.name.toLowerCase().includes(search.value.toLowerCase())) return false;
    if (activeFilter.value === 'true' && !p.isActive) return false;
    if (activeFilter.value === 'false' && p.isActive) return false;
    return true;
  });
});

async function load() {
  try {
    allPolicies.value = await policiesApi.list();
  } catch (err) {
    console.error('Failed to load policies', err);
  } finally {
    loading.value = false;
  }
}

async function handleToggle(policy: any) {
  await policiesApi.toggle(policy.id, !policy.isActive);
  policy.isActive = !policy.isActive;
}

async function handleDelete(policy: any) {
  if (!confirm(`Delete policy "${policy.name}"?`)) return;
  await policiesApi.remove(policy.id);
  allPolicies.value = allPolicies.value.filter(p => p.id !== policy.id);
}

onMounted(load);
</script>
