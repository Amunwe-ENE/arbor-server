export function useAuthzApi() {
  const config = useRuntimeConfig();

  // Nuxt prefixes *relative* $fetch URLs with app.baseURL ('/admin'), which would
  // send API calls to the admin UI's own routes and get HTML back. When no API
  // URL is configured — the bundled, same-origin case — resolve the absolute
  // origin instead so no prefix is applied.
  function resolveBaseUrl(): string {
    const configured = config.public.apiBaseUrl as string;
    if (configured) return configured;
    return import.meta.client ? window.location.origin : '';
  }

  // API key stored in a cookie/localStorage by the login page
  const apiKey = useCookie('arbor-api-key');

  function headers(): Record<string, string> {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey.value) h['x-api-key'] = apiKey.value;
    return h;
  }

  async function api<T>(path: string, opts: any = {}): Promise<T> {
    const res = await $fetch<T>(`${resolveBaseUrl()}${path}`, {
      ...opts,
      headers: { ...headers(), ...(opts.headers || {}) },
    });
    return res;
  }

  return { api, apiKey, resolveBaseUrl };
}
