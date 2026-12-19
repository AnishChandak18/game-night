import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { App } from "./app/App.tsx";
import { router } from "./app/router.ts";
import { announceUpdate } from "./core/appUpdate.ts";
import { listenForInstallPrompt } from "./core/install.ts";
import { startUsageCounts } from "./core/usageCounts.ts";
import "./ui/global.css";

listenForInstallPrompt();
if (import.meta.env.PROD && window.location.hostname !== "localhost") startUsageCounts(router);

const updateServiceWorker = registerSW({
  onNeedRefresh() {
    announceUpdate(() => updateServiceWorker(true));
  },
});

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Missing #root element");

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
