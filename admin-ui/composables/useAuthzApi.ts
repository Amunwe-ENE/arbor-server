export function useAuthzApi() {
  const config = useRuntimeConfig();
  const baseUrl = config.public.apiBaseUrl;

  // API key stored in a cookie/localStorage by the login page
  const apiKey = useCookie('arbor-api-key');

  function headers(): Record<string, string> {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey.value) h['x-api-key'] = apiKey.value;
    return h;
  }

  async function api<T>(path: string, opts: RequestInit = {}): Promise<T> {
    const res = await $fetch<T>(`${baseUrl}${path}`, {
      ...opts,
      headers: { ...headers(), ...(opts.headers as Record<string, string> || {}) },
    });
    return res;
  }

  return { api, apiKey, baseUrl };
}
