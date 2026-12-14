// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",

  // Client-rendered SPA with mock API integration and browser-local preferences.
  ssr: false,
  spaLoadingTemplate: false,
  devtools: { enabled: false },
  modules: ["@pinia/nuxt"],

  runtimeConfig: {
    public: {
      apiBase: "http://localhost:3001",
    },
  },

  css: [
    "~/assets/css/reset.css",
    "~/assets/css/main.css",
    "~/assets/css/footer.css",
    "~/assets/css/bookings.css",
    "~/assets/css/motion.css",
    "~/assets/css/accessibility.css",
  ],

  app: {
    pageTransition: { name: "page", mode: "out-in" },
    layoutTransition: { name: "layout", mode: "out-in" },
    head: {
      htmlAttrs: { lang: "en" },
      title: "Baklay Butuan",
      meta: [
        {
          name: "description",
          content:
            "Discover tourist spots, hotels, cafés, and restaurants in Butuan City, and share experiences with a community that loves Butuan.",
        },
        { name: "theme-color", content: "#ece9df" },
        { property: "og:type", content: "website" },
        { property: "og:title", content: "Baklay Butuan" },
        {
          property: "og:description",
          content: "Discover tourist spots, hotels, cafés, and restaurants in Butuan City.",
        },
      ],
      link: [
        { rel: "icon", type: "image/png", href: "/favicon.png" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&display=swap",
        },
      ],
    },
  },
});
