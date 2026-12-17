import { useSyncExternalStore } from "react";
import { createExternalStore } from "./externalStore.ts";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const deferredPrompt = createExternalStore<BeforeInstallPromptEvent | null>(null);
const installedThisSession = createExternalStore(false);

export function listenForInstallPrompt(): void {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt.set(event as BeforeInstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt.set(null);
    installedThisSession.set(true);
  });
}

export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  const event = deferredPrompt.get();
  if (!event) return "unavailable";
  deferredPrompt.set(null);
  await event.prompt();
  return (await event.userChoice).outcome;
}

interface NavigatorWithStandalone {
  standalone?: boolean;
}

export function isRunningInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as NavigatorWithStandalone).standalone === true
  );
}

export function isAppleTouchDevice(userAgent = navigator.userAgent, maxTouchPoints = navigator.maxTouchPoints): boolean {
  return /iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
}

export type InstallOffer = "none" | "prompt" | "iosHint";

export function useInstallOffer(): InstallOffer {
  const prompt = useSyncExternalStore(deferredPrompt.subscribe, deferredPrompt.get, () => null);
  const installed = useSyncExternalStore(installedThisSession.subscribe, installedThisSession.get, () => false);
  if (installed || isRunningInstalled()) return "none";
  if (prompt) return "prompt";
  if (isAppleTouchDevice()) return "iosHint";
  return "none";
}
