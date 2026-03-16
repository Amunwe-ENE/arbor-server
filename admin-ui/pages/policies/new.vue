<template>
  <div>
    <div class="flex items-center gap-3 mb-6">
      <NuxtLink to="/policies" class="text-gray-400 hover:text-gray-600">&larr;</NuxtLink>
      <h2 class="text-2xl font-bold">New Policy</h2>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Left: Form / Code -->
      <div class="space-y-4">
        <div class="flex gap-2 mb-2">
          <button
            @click="mode = 'form'"
            :class="mode === 'form' ? 'bg-gray-900 text-white' : 'bg-gray-100'"
            class="px-3 py-1 rounded text-sm"
          >
            Form
          </button>
          <button
            @click="mode = 'code'"
            :class="mode === 'code' ? 'bg-gray-900 text-white' : 'bg-gray-100'"
            class="px-3 py-1 rounded text-sm"
          >
            Code
          </button>
        </div>

        <!-- Metadata (always visible) -->
        <div class="bg-white rounded-lg shadow p-4 space-y-3">
          <div>
            <label class="block text-sm font-medium mb-1">Name</label>
            <input v-model="form.name" class="border rounded w-full px-3 py-1.5 text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Description</label>
            <input v-model="form.description" class="border rounded w-full px-3 py-1.5 text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Tags (comma-separated)</label>
            <input v-model="tagsInput" class="border rounded w-full px-3 py-1.5 text-sm" placeholder="staff, payments" />
          </div>
        </div>

        <!-- Form mode -->
        <div v-if="mode === 'form'" class="bg-white rounded-lg shadow p-4 space-y-4">
          <div>
            <label class="block text-sm font-medium mb-1">Effect</label>
            <select v-model="formState.effect" class="border rounded px-3 py-1.5 text-sm">
              <option value="permit">Permit</option>
              <option value="forbid">Forbid</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium mb-1">Principal</label>
            <div class="flex gap-2">
              <select v-model="formState.principal.mode" class="border rounded px-3 py-1.5 text-sm">
                <option value="any">Any</option>
                <option value="specific">Specific</option>
                <option value="in_group">In Group</option>
              </select>
              <input
                v-if="formState.principal.mode !== 'any'"
                v-model="formState.principal.type"
                placeholder="Type (e.g. Customer)"
                class="border rounded px-3 py-1.5 text-sm flex-1"
              />
              <input
                v-if="formState.principal.mode === 'specific'"
                v-model="formState.principal.id"
                placeholder="ID"
                class="border rounded px-3 py-1.5 text-sm flex-1"
              />
            </div>
            <div v-if="formState.principal.mode === 'in_group'" class="flex gap-2 mt-2">
              <input v-model="formState.principal.groupType" placeholder="Group Type" class="border rounded px-3 py-1.5 text-sm flex-1" />
              <input v-model="formState.principal.groupId" placeholder="Group ID" class="border rounded px-3 py-1.5 text-sm flex-1" />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium mb-1">Actions (comma-separated)</label>
            <input v-model="actionsInput" placeholder="createPayment, viewPayment" class="border rounded w-full px-3 py-1.5 text-sm" />
          </div>

          <div>
            <label class="block text-sm font-medium mb-1">Resource</label>
            <div class="flex gap-2">
              <select v-model="formState.resource.mode" class="border rounded px-3 py-1.5 text-sm">
                <option value="any">Any</option>
                <option value="specific">Specific</option>
                <option value="is_type">Is Type</option>
              </select>
              <input
                v-if="formState.resource.mode !== 'any'"
                v-model="formState.resource.type"
                placeholder="Type"
                class="border rounded px-3 py-1.5 text-sm flex-1"
              />
              <input
                v-if="formState.resource.mode === 'specific'"
                v-model="formState.resource.id"
                placeholder="ID"
                class="border rounded px-3 py-1.5 text-sm flex-1"
              />
            </div>
          </div>

          <!-- Conditions -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label class="block text-sm font-medium">Conditions</label>
              <button @click="addCondition" class="text-xs text-arbor-600 hover:underline">+ Add</button>
            </div>
            <div v-for="(cond, i) in formState.conditions" :key="i" class="flex gap-2 mb-2 items-center">
              <select v-model="cond.type" class="border rounded px-2 py-1 text-xs w-20">
                <option value="when">when</option>
                <option value="unless">unless</option>
              </select>
              <input v-model="cond.field" placeholder="field" class="border rounded px-2 py-1 text-xs flex-1" />
              <select v-model="cond.operator" class="border rounded px-2 py-1 text-xs w-16">
                <option v-for="op in ['==','!=','<','>','<=','>=','in','contains']" :key="op" :value="op">{{ op }}</option>
              </select>
              <input v-model="cond.value" placeholder="value" class="border rounded px-2 py-1 text-xs flex-1" />
              <select v-model="cond.valueType" class="border rounded px-2 py-1 text-xs w-20">
                <option value="string">string</option>
                <option value="number">number</option>
                <option value="boolean">bool</option>
              </select>
              <button @click="formState.conditions.splice(i, 1)" class="text-red-400 text-xs">x</button>
            </div>
          </div>
        </div>

        <!-- Code mode -->
        <div v-if="mode === 'code'" class="bg-white rounded-lg shadow p-4">
          <label class="block text-sm font-medium mb-1">Cedar Policy</label>
          <textarea
            v-model="codeText"
            rows="12"
            class="border rounded w-full px-3 py-2 font-mono text-sm bg-gray-50"
            spellcheck="false"
          />
        </div>

        <!-- Actions -->
        <div class="flex gap-2">
          <button @click="handleValidate" class="bg-gray-200 px-4 py-2 rounded text-sm hover:bg-gray-300">
            Validate
          </button>
          <button @click="handleSave" class="bg-arbor-600 text-white px-4 py-2 rounded text-sm hover:bg-arbor-700">
            Save &amp; Activate
          </button>
        </div>

        <div v-if="error" class="bg-red-50 text-red-600 p-3 rounded text-sm">{{ error }}</div>
        <div v-if="success" class="bg-green-50 text-green-600 p-3 rounded text-sm">{{ success }}</div>
      </div>

      <!-- Right: Cedar Preview -->
      <div>
        <h3 class="text-sm font-medium text-gray-500 mb-2">Cedar Preview</h3>
        <pre class="bg-gray-900 text-green-400 rounded-lg p-4 text-sm font-mono overflow-auto min-h-[200px]">{{ cedarPreview }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const policiesApi = usePolicies();
const { generate } = useCedarGenerator();

const mode = ref<'form' | 'code'>('form');
const form = reactive({ name: '', description: '', tags: [] as string[] });
const tagsInput = ref('');
const actionsInput = ref('');
const codeText = ref('');
const error = ref('');
const success = ref('');

const formState = reactive({
  effect: 'permit' as 'permit' | 'forbid',
  principal: { type: '', id: '', mode: 'any' as 'any' | 'specific' | 'in_group', groupType: '', groupId: '' },
  actions: [] as string[],
  resource: { type: '', id: '', mode: 'any' as 'any' | 'specific' | 'is_type' },
  conditions: [] as Array<{ type: 'when' | 'unless'; field: string; operator: string; value: string; valueType: 'string' | 'number' | 'boolean' }>,
});

function addCondition() {
  formState.conditions.push({ type: 'when', field: '', operator: '==', value: '', valueType: 'string' });
}

// Sync actions input
watch(actionsInput, (v) => {
  formState.actions = v.split(',').map(a => a.trim()).filter(Boolean);
});

// Sync tags input
watch(tagsInput, (v) => {
  form.tags = v.split(',').map(t => t.trim()).filter(Boolean);
});

const cedarPreview = computed(() => {
  if (mode.value === 'code') return codeText.value;
  return generate(formState as any);
});

const policyText = computed(() => {
  return mode.value === 'code' ? codeText.value : generate(formState as any);
});

async function handleValidate() {
  error.value = '';
  success.value = '';
  const result = await policiesApi.validate(policyText.value);
  if (result.valid) {
    success.value = 'Policy is valid';
  } else {
    error.value = result.errors.join(', ');
  }
}

async function handleSave() {
  error.value = '';
  success.value = '';
  try {
    await policiesApi.create({
      name: form.name,
      description: form.description,
      policyText: policyText.value,
      tags: form.tags,
      isActive: true,
    });
    success.value = 'Policy created!';
    setTimeout(() => navigateTo('/policies'), 1000);
  } catch (err: any) {
    error.value = err.data?.message || err.message || 'Failed to create policy';
  }
}
</script>
