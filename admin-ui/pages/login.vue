<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-900">
    <div class="bg-white rounded-lg shadow-lg p-8 w-full max-w-sm">
      <h1 class="text-xl font-bold mb-1">
        <span class="text-arbor-600">Arbor</span> Admin
      </h1>
      <p class="text-sm text-gray-500 mb-6">Enter your admin API key to continue</p>

      <div class="space-y-4">
        <input
          v-model="key"
          type="password"
          placeholder="API Key"
          class="border rounded w-full px-3 py-2 text-sm"
          @keyup.enter="handleLogin"
        />
        <button
          @click="handleLogin"
          class="w-full bg-arbor-600 text-white py-2 rounded text-sm hover:bg-arbor-700"
        >
          Login
        </button>
        <div v-if="error" class="text-red-500 text-sm">{{ error }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: false });

const key = ref('');
const error = ref('');
const apiKeyCookie = useCookie('arbor-api-key');

async function handleLogin() {
  error.value = '';
  if (!key.value) {
    error.value = 'API key is required';
    return;
  }

  // Test the key against the real API. Going through useAuthzApi keeps the URL
  // resolution in one place; building it inline here previously resolved to the
  // admin UI's own /admin/policies route, which returns HTML 200 for any key.
  const { api } = useAuthzApi();
  try {
    await api('/policies', {
      headers: { 'x-api-key': key.value },
    });
    apiKeyCookie.value = key.value;
    navigateTo('/');
  } catch {
    error.value = 'Invalid API key';
  }
}

// If already authenticated, redirect
onMounted(() => {
  if (apiKeyCookie.value) navigateTo('/');
});
</script>
