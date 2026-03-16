<template>
  <div>
    <h2 class="text-2xl font-bold mb-6">Test Bench</h2>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Left: Input -->
      <div class="space-y-4">
        <div class="bg-white rounded-lg shadow p-4 space-y-3">
          <div>
            <label class="block text-sm font-medium mb-1">Principal</label>
            <input v-model="principal" placeholder='Customer::"alice"' class="border rounded w-full px-3 py-1.5 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Action</label>
            <input v-model="action" placeholder='Action::"viewPayment"' class="border rounded w-full px-3 py-1.5 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Resource</label>
            <input v-model="resource" placeholder='Payment::"pay-123"' class="border rounded w-full px-3 py-1.5 text-sm font-mono" />
          </div>
        </div>

        <div class="bg-white rounded-lg shadow p-4">
          <label class="block text-sm font-medium mb-1">Context (JSON)</label>
          <textarea
            v-model="contextJson"
            rows="4"
            class="border rounded w-full px-3 py-2 font-mono text-sm bg-gray-50"
            spellcheck="false"
          />
        </div>

        <div class="bg-white rounded-lg shadow p-4">
          <label class="block text-sm font-medium mb-1">Entities (JSON array)</label>
          <textarea
            v-model="entitiesJson"
            rows="10"
            class="border rounded w-full px-3 py-2 font-mono text-sm bg-gray-50"
            spellcheck="false"
          />
        </div>

        <button
          @click="handleEvaluate"
          :disabled="loading"
          class="bg-arbor-600 text-white px-6 py-2 rounded text-sm hover:bg-arbor-700 disabled:opacity-50"
        >
          {{ loading ? 'Evaluating...' : 'Evaluate' }}
        </button>

        <div v-if="error" class="bg-red-50 text-red-600 p-3 rounded text-sm">{{ error }}</div>
      </div>

      <!-- Right: Result -->
      <div>
        <h3 class="text-sm font-medium text-gray-500 mb-2">Result</h3>
        <div v-if="result" class="bg-white rounded-lg shadow p-6 space-y-4">
          <div class="text-center">
            <span
              :class="result.decision === 'Allow' ? 'text-green-600 bg-green-50 border-green-200' : 'text-red-600 bg-red-50 border-red-200'"
              class="inline-block px-6 py-3 rounded-lg border text-2xl font-bold"
            >
              {{ result.decision }}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-3 text-sm">
            <div class="bg-gray-50 rounded p-3">
              <p class="text-gray-500 text-xs mb-1">Policies Evaluated</p>
              <p class="font-bold">{{ result.all_policies_evaluated }}</p>
            </div>
            <div class="bg-gray-50 rounded p-3">
              <p class="text-gray-500 text-xs mb-1">Entities Received</p>
              <p class="font-bold">{{ result.entities_received }}</p>
            </div>
            <div class="bg-gray-50 rounded p-3">
              <p class="text-gray-500 text-xs mb-1">Evaluation Time</p>
              <p class="font-bold">{{ result.evaluation_time_ms }}ms</p>
            </div>
            <div class="bg-gray-50 rounded p-3">
              <p class="text-gray-500 text-xs mb-1">Determining Policies</p>
              <p class="font-bold">{{ result.determining_policies.length }}</p>
            </div>
          </div>

          <div v-if="result.determining_policies.length">
            <p class="text-sm font-medium mb-1">Determining Policies</p>
            <ul class="text-sm text-gray-600 space-y-1">
              <li v-for="p in result.determining_policies" :key="p" class="font-mono text-xs bg-gray-50 rounded px-2 py-1">
                {{ p }}
              </li>
            </ul>
          </div>
        </div>
        <div v-else class="bg-white rounded-lg shadow p-12 text-center text-gray-400">
          Run an evaluation to see results
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const testBench = useTestBench();

const principal = ref('Customer::"alice"');
const action = ref('Action::"viewPayment"');
const resource = ref('Payment::"pay-123"');
const contextJson = ref('{}');
const entitiesJson = ref(`[
  {
    "uid": { "type": "Customer", "id": "alice" },
    "attrs": { "verified": true, "dailyLimit": 1000 },
    "parents": []
  },
  {
    "uid": { "type": "Payment", "id": "pay-123" },
    "attrs": { "amount": 500, "status": "pending" },
    "parents": []
  }
]`);

const result = ref<any>(null);
const loading = ref(false);
const error = ref('');

async function handleEvaluate() {
  error.value = '';
  loading.value = true;
  try {
    const ctx = JSON.parse(contextJson.value);
    const entities = JSON.parse(entitiesJson.value);
    result.value = await testBench.evaluate({
      principal: principal.value,
      action: action.value,
      resource: resource.value,
      context: ctx,
      entities,
    });
  } catch (err: any) {
    error.value = err.data?.message || err.message || 'Evaluation failed';
  } finally {
    loading.value = false;
  }
}
</script>
