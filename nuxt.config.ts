// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // Runtime config: server-only values (nothing here is exposed to the browser)
  runtimeConfig: {
    supabaseUrl: process.env.SUPABASE_URL || "",
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
    // Device login password (case-insensitive), MCP access token, cookie signing secret.
    listPassword: process.env.LIST_PASSWORD || "",
    mcpToken: process.env.MCP_TOKEN || "",
    sessionSecret: process.env.SESSION_SECRET || "",
  },
  routeRules: {
    "/**": {
      headers: {
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Content-Security-Policy": "frame-ancestors 'none'",
        "Referrer-Policy": "no-referrer",
      },
    },
  },
  compatibilityDate: "2025-07-15",
  devtools: { enabled: false },
  css: ["~/assets/css/main.css"],
  devServer: {
    port: 3000,
    // Listen on localhost only; for testing on a phone run `npx nuxi dev --host` in a trusted network.
  },
  modules: ["@nuxtjs/tailwindcss", "@nuxtjs/color-mode"],
  tailwindcss: {
    exposeConfig: true,
    viewer: false,
  },
});
