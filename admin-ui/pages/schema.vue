<template>
  <div>
    <h2 class="text-2xl font-bold mb-6">Schema Editor</h2>

    <div v-if="loading" class="bg-white rounded-lg shadow p-12 text-center text-gray-400">
      Loading schema...
    </div>

    <div v-else class="bg-white rounded-lg shadow p-4 space-y-4">
      <div>
        <label class="block text-sm font-medium mb-1">Cedar Schema</label>
        <p class="text-xs text-gray-400 mb-2">Human-readable Cedar schema format. Define entity types, attributes, and actions.</p>
        <textarea
          v-model="schemaText"
          rows="20"
          class="border rounded w-full px-3 py-2 font-mono text-sm bg-gray-50"
          spellcheck="false"
          placeholder="entity User { name: String, active: Bool };&#10;entity Document { owner: User };&#10;action read appliesTo { principal: User, resource: Document };"
        />
      </div>

      <div class="flex gap-2">
        <button @click="handleSave" :disabled="saving" class="bg-arbor-600 text-white px-4 py-2 rounded text-sm hover:bg-arbor-700 disabled:opacity-50">
          {{ saving ? 'Saving...' : 'Save Schema' }}
        </button>
      </div>

      <div v-if="error" class="bg-red-50 text-red-600 p-3 rounded text-sm">{{ error }}</div>
      <div v-if="success" class="bg-green-50 text-green-600 p-3 rounded text-sm">{{ success }}</div>

      <div v-if="lastUpdated" class="text-xs text-gray-400">
        Last updated: {{ lastUpdated }} by {{ updatedBy || 'unknown' }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const schemaApi = useSchema();

const schemaText = ref('');
const error = ref('');
const success = ref('');
const lastUpdated = ref('');
const updatedBy = ref('');
const loading = ref(true);
const saving = ref(false);

onMounted(async () => {
  try {
    const schema = await schemaApi.get();
    schemaText.value = schema.schemaText || '';
    if (schema.updatedAt) lastUpdated.value = new Date(schema.updatedAt).toLocaleString();
    updatedBy.value = schema.updatedBy;
  } catch (err) {
    console.error('Failed to load schema', err);
  } finally {
    loading.value = false;
  }
});

async function handleSave() {
  error.value = '';
  success.value = '';
  saving.value = true;
  try {
    const result = await schemaApi.update(schemaText.value, 'admin');
    success.value = 'Schema saved!';
    if (result.updatedAt) lastUpdated.value = new Date(result.updatedAt).toLocaleString();
    updatedBy.value = result.updatedBy;
  } catch (err: any) {
    error.value = err.data?.message || err.message || 'Failed to save schema';
  } finally {
    saving.value = false;
  }
}
</script>
