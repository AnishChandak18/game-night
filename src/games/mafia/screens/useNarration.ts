import { useEffect } from "react";
import { speak, stopSpeaking } from "../../../core/narrator.ts";
import type { Cue } from "../narration.ts";

// Time to put the phone down and settle before the next role opens their eyes.
export const SETTLE_MS = 3500;

export function useNarration(cue: Cue | null, enabled: boolean, onWake: () => void): void {
  const text = enabled ? (cue?.text ?? null) : null;
  const thenWake = cue?.thenWake ?? false;

  useEffect(() => {
    if (text === null) return;
    let cancelled = false;
    let settle: number | undefined;
    void speak(text).then(() => {
      if (cancelled || !thenWake) return;
      settle = window.setTimeout(onWake, SETTLE_MS);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(settle);
      stopSpeaking();
    };
  }, [text, thenWake, onWake]);
}
