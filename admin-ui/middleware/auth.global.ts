export default defineNuxtRouteMiddleware((to) => {
  // Skip on server-side during static generation
  if (import.meta.server) return;

  if (to.path === '/login') return;

  const apiKey = useCookie('arbor-api-key');
  if (!apiKey.value) {
    return navigateTo('/login');
  }
});
