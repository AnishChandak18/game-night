/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { APP_NAME } from "./src/core/appInfo.ts";

function injectAppName(): Plugin {
  return {
    name: "inject-app-name",
    transformIndexHtml: (html) => html.replaceAll("%APP_NAME%", APP_NAME),
  };
}

export default defineConfig({
  plugins: [react(), injectAppName()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: { include: [/tokens\.css/] },
  },
});
