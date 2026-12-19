import { SCREEN_SETTLE_MS } from "./screenSettle.ts";

// A closing sheet uncovers the button beneath it, where the second half of a double tap would land.
export function ignoreTapsBriefly(durationMs = SCREEN_SETTLE_MS): void {
  if (durationMs === 0) return;
  const block = (event: MouseEvent) => {
    const isFromKeyboard = event.detail === 0;
    if (isFromKeyboard) return;
    event.preventDefault();
    event.stopPropagation();
  };
  document.addEventListener("click", block, true);
  window.setTimeout(() => {
    document.removeEventListener("click", block, true);
  }, durationMs);
}
