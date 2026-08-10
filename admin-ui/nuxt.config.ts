export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },
  modules: ['@nuxtjs/tailwindcss'],

  app: {
    baseURL: '/admin',
    head: {
      title: 'Arbor — Admin',
      meta: [
        { name: 'description', content: 'Arbor Cedar Authorization Platform Admin' },
      ],
    },
  },

  runtimeConfig: {
    public: {
      // Set ARBOR_API_URL='' when bundling into the server image: the UI is then
      // served same-origin, so requests should be relative. Unset (dev) keeps :3100.
      apiBaseUrl: process.env.ARBOR_API_URL ?? 'http://localhost:3100',
    },
  },

  tailwindcss: {
    config: {
      theme: {
        extend: {
          colors: {
            arbor: {
              50: '#f0fdf4',
              100: '#dcfce7',
              200: '#bbf7d0',
              500: '#22c55e',
              600: '#16a34a',
              700: '#15803d',
              800: '#166534',
              900: '#14532d',
            },
          },
        },
      },
    },
  },
});
