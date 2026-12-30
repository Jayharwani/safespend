import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import pkg from "./package.json";

/**
 * Moves the built stylesheet below the loader. The loader only needs its own
 * inline CSS, so it can appear while everything else is still downloading.
 */
function loaderFirst(): Plugin {
  return {
    name: "loader-first",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const sheet = html.match(/[ \t]*<link rel="stylesheet"[^>]*>\n?/)?.[0];
        if (!sheet) throw new Error("loader-first: no stylesheet found in the built page");
        return html.replace(sheet, "").replace("</body>", `  ${sheet.trim()}\n  </body>`);
      },
    },
  };
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    tailwindcss(),
    loaderFirst(),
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
        background_color: "#0E43A3",
        theme_color: "#0E43A3",
        categories: ["finance", "productivity"],
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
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
