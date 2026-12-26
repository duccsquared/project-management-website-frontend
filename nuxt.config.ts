import { defineNuxtConfig } from "nuxt/config";

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  srcDir: 'app',
  modules: ['@nuxtjs/tailwindcss', '@nuxt/image'],
  css: ['~/assets/tokens.css'],
  runtimeConfig: {
    public: {
      // Exposed to the browser. Build-time default from BACKEND_URL in .env.*,
      // overridable at runtime with NUXT_PUBLIC_BACKEND_URL.
      backendUrl: process.env.BACKEND_URL || ''
    }
  },
  app: {
    head: {
      link: [
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap'
        }
      ]
    }
  }
})