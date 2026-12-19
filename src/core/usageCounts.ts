import { inject, pageview, type BeforeSendEvent } from "@vercel/analytics";
import type { createBrowserRouter } from "react-router";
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

type Router = Pick<ReturnType<typeof createBrowserRouter>, "state" | "subscribe">;

// Vercel's script keeps the last path it was given and reuses it for pages it tracks by itself, so once
// one path is named by hand, every page has to be.
function countPages(router: Router): void {
  let lastPath: string | null = null;
  const countCurrentPage = ({ location, matches }: Router["state"]) => {
    const isKnownPage = matches.length > 0 && matches.at(-1)?.route.path !== "*";
    if (!isKnownPage || location.pathname === lastPath) return;
    lastPath = location.pathname;
    pageview({ path: lastPath });
  };
  countCurrentPage(router.state);
  router.subscribe(countCurrentPage);
}

export function startUsageCounts(router: Router): void {
  inject({ mode: "production", beforeSend: withoutQuery, disableAutoTrack: true });
  countPages(router);
  window.addEventListener("appinstalled", () => {
    pageview({ path: INSTALLED_PATH });
  });
  if (isRunningInstalled() && isFirstLoadOfThisOpen()) pageview({ path: HOME_SCREEN_PATH });
}
