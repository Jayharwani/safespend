import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import pkg from "./package.json";

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script-defer",
      includeAssets: [
        "favicon.svg",
        "favicon-48.png",
        "apple-touch-icon.png",
        "apple-splash-*.png",
      ],
      manifest: {
        name: "Headroom",
        short_name: "Headroom",
        description: "Know what you can safely spend before payday.",
        id: "/",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#EEF6F1",
        theme_color: "#EEF6F1",
        categories: ["finance", "productivity"],
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        // Scripts the app's own text never uses. They still load if needed.
        globIgnores: ["**/google-sans-flex-{canadian-aboriginal,cherokee,extra,math,nushu,symbols,syriac,tifinagh}-*"],
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        // Custom SW code for handling notification taps.
        importScripts: ["notification-sw.js"],
      },
      devOptions: { enabled: false },
    }),
  ],
});
