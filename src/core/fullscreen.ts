interface LockableOrientation {
  lock?: (orientation: "landscape") => Promise<void>;
  unlock?: () => void;
}

export async function enterLandscapeFullscreen(): Promise<void> {
  try {
    if (!document.fullscreenElement && typeof document.documentElement.requestFullscreen === "function") {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    }
  } catch {
    return;
  }
  try {
    await (screen.orientation as LockableOrientation | undefined)?.lock?.("landscape");
  } catch {
    // iOS and desktop browsers refuse orientation locks; the rotate prompt covers them.
  }
}

export function exitFullscreen(): void {
  try {
    (screen.orientation as LockableOrientation | undefined)?.unlock?.();
  } catch {
    // Nothing to undo.
  }
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
}
