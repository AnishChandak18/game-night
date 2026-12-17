export function holdScreenAwake(): () => void {
  let sentinel: WakeLockSentinel | null = null;
  let released = false;

  async function acquire() {
    if (released || document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
    try {
      sentinel = await navigator.wakeLock.request("screen");
    } catch {
      sentinel = null;
    }
  }

  const reacquireWhenVisible = () => {
    if (document.visibilityState === "visible" && (!sentinel || sentinel.released)) void acquire();
  };

  void acquire();
  document.addEventListener("visibilitychange", reacquireWhenVisible);

  return () => {
    released = true;
    document.removeEventListener("visibilitychange", reacquireWhenVisible);
    void sentinel?.release().catch(() => undefined);
    sentinel = null;
  };
}
