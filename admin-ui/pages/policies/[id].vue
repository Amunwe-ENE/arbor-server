<template>
  <div v-if="loading" class="text-center text-gray-400 py-12">Loading policy...</div>
  <div v-else-if="policy">
    <div class="flex items-center gap-3 mb-6">
      <NuxtLink to="/policies" class="text-gray-400 hover:text-gray-600">&larr;</NuxtLink>
      <h2 class="text-2xl font-bold">{{ policy.name }}</h2>
      <span
        :class="policy.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'"
        class="px-2 py-0.5 rounded text-xs font-medium"
      >
        {{ policy.isActive ? 'Active' : 'Inactive' }}
      </span>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Left: Edit form -->
      <div class="space-y-4">
        <div class="bg-white rounded-lg shadow p-4 space-y-3">
          <div>
            <label class="block text-sm font-medium mb-1">Name</label>
            <input v-model="policy.name" class="border rounded w-full px-3 py-1.5 text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Description</label>
            <input v-model="policy.description" class="border rounded w-full px-3 py-1.5 text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Tags</label>
            <input v-model="tagsInput" class="border rounded w-full px-3 py-1.5 text-sm" />
          </div>
        </div>

        <div class="bg-white rounded-lg shadow p-4">
          <label class="block text-sm font-medium mb-1">Cedar Policy</label>
          <textarea
            v-model="policy.policyText"
            rows="12"
            class="border rounded w-full px-3 py-2 font-mono text-sm bg-gray-50"
            spellcheck="false"
          />
        </div>

        <div class="flex gap-2">
          <button @click="handleSave" class="bg-arbor-600 text-white px-4 py-2 rounded text-sm hover:bg-arbor-700">
            Save Changes
          </button>
          <button @click="handleToggle" class="bg-gray-200 px-4 py-2 rounded text-sm hover:bg-gray-300">
            {{ policy.isActive ? 'Deactivate' : 'Activate' }}
          </button>
        </div>

        <div v-if="error" class="bg-red-50 text-red-600 p-3 rounded text-sm">{{ error }}</div>
        <div v-if="success" class="bg-green-50 text-green-600 p-3 rounded text-sm">{{ success }}</div>
      </div>

      <!-- Right: Preview -->
      <div>
        <h3 class="text-sm font-medium text-gray-500 mb-2">Cedar Preview</h3>
        <pre class="bg-gray-900 text-green-400 rounded-lg p-4 text-sm font-mono overflow-auto min-h-[200px]">{{ policy.policyText }}</pre>

        <div class="mt-4 bg-white rounded-lg shadow p-4 text-sm text-gray-500 space-y-1">
          <p>Created by: {{ policy.createdBy || '-' }}</p>
          <p>Created: {{ new Date(policy.createdAt).toLocaleString() }}</p>
          <p>Updated: {{ new Date(policy.updatedAt).toLocaleString() }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const route = useRoute();
const policiesApi = usePolicies();

const policy = ref<any>(null);
const tagsInput = ref('');
const error = ref('');
const success = ref('');
const loading = ref(true);

onMounted(async () => {
  try {
    policy.value = await policiesApi.get(route.params.id as string);
    tagsInput.value = policy.value.tags.join(', ');
  } catch (err) {
    console.error('Failed to load policy', err);
  } finally {
    loading.value = false;
  }
});

watch(tagsInput, (v) => {
  if (policy.value) {
    policy.value.tags = v.split(',').map((t: string) => t.trim()).filter(Boolean);
  }
});

async function handleSave() {
  error.value = '';
  success.value = '';
  try {
    await policiesApi.update(policy.value.id, {
      name: policy.value.name,
      description: policy.value.description,
      policyText: policy.value.policyText,
      tags: policy.value.tags,
    });
    success.value = 'Saved!';
  } catch (err: any) {
    error.value = err.data?.message || err.message || 'Save failed';
  }
}

async function handleToggle() {
  await policiesApi.toggle(policy.value.id, !policy.value.isActive);
  policy.value.isActive = !policy.value.isActive;
}
</script>
