/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { APP_DESCRIPTION, APP_NAME, APP_SHORT_NAME } from "./src/core/appInfo.ts";

const paper = "#FFF1DC";
const red = "#E8364F";

function injectAppInfo(): Plugin {
  return {
    name: "inject-app-info",
    transformIndexHtml: (html) =>
      html.replaceAll("%APP_NAME%", APP_NAME).replaceAll("%APP_DESCRIPTION%", APP_DESCRIPTION),
  };
}

export default defineConfig({
  plugins: [
    react(),
    injectAppInfo(),
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      includeManifestIcons: false,
      manifest: {
        id: "/",
        name: APP_NAME,
        short_name: APP_SHORT_NAME,
        description: APP_DESCRIPTION,
        lang: "en-IN",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "any",
        background_color: paper,
        theme_color: red,
        categories: ["games", "entertainment"],
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          { src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,svg,png,ico}"],
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
        clientsClaim: false,
        skipWaiting: false,
      },
    }),
  ],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: { include: [/tokens\.css/] },
  },
});
