import { inject, pageview, type BeforeSendEvent } from "@vercel/analytics";
import { isRunningInstalled } from "./install.ts";

// The free plan has no custom events, so these show up in the dashboard as pages.
export const INSTALLED_PATH = "/installed";
export const HOME_SCREEN_PATH = "/opened-from-home-screen";

const COUNTED_KEY = "home-screen-open-counted";

export function withoutQuery(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  return { ...event, url: url.origin + url.pathname };
}

function isFirstLoadOfThisOpen(): boolean {
  try {
    if (sessionStorage.getItem(COUNTED_KEY)) return false;
    sessionStorage.setItem(COUNTED_KEY, "yes");
  } catch {
    return true;
  }
  return true;
}

export function startUsageCounts(): void {
  inject({ mode: "production", beforeSend: withoutQuery });
  window.addEventListener("appinstalled", () => {
    pageview({ path: INSTALLED_PATH });
  });
  if (isRunningInstalled() && isFirstLoadOfThisOpen()) pageview({ path: HOME_SCREEN_PATH });
}
