export const vibrationPatterns = {
  correct: 60,
  pass: [40, 60, 40],
  timeUp: 400,
} as const satisfies Record<string, VibratePattern>;

export function vibrate(pattern: VibratePattern): void {
  if (typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers throw when vibration is blocked; it is optional feedback.
  }
}
