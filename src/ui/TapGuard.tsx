import { useLayoutEffect, useRef, type ReactNode } from "react";
import { SCREEN_SETTLE_MS } from "./screenSettle.ts";

interface TapGuardProps {
  screenKey: string;
  settleMs?: number;
  children: ReactNode;
}

// The main button sits in the same place on every screen, so the second half of a double tap would press the next one.
export function TapGuard({ screenKey, settleMs = SCREEN_SETTLE_MS, children }: TapGuardProps) {
  const shownAt = useRef(Number.NEGATIVE_INFINITY);

  useLayoutEffect(() => {
    shownAt.current = performance.now();
  }, [screenKey]);

  return (
    <div
      role="presentation"
      style={{ display: "contents" }}
      onClickCapture={(event) => {
        const isFromKeyboard = event.detail === 0;
        if (isFromKeyboard || performance.now() - shownAt.current >= settleMs) return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {children}
    </div>
  );
}
