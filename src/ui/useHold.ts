import { useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";

const holdKeys = new Set([" ", "Enter"]);

export function useHold(onOpen?: () => void) {
  const [isHolding, setIsHolding] = useState(false);

  function open() {
    if (isHolding) return;
    setIsHolding(true);
    onOpen?.();
  }

  function seal() {
    setIsHolding(false);
  }

  return {
    isHolding,
    holdProps: {
      "aria-pressed": isHolding,
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        open();
      },
      onPointerUp: seal,
      onPointerCancel: seal,
      onLostPointerCapture: seal,
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
        if (!holdKeys.has(event.key)) return;
        event.preventDefault();
        if (!event.repeat) open();
      },
      onKeyUp: (event: KeyboardEvent<HTMLButtonElement>) => {
        if (!holdKeys.has(event.key)) return;
        event.preventDefault();
        seal();
      },
      onBlur: seal,
      onContextMenu: (event: MouseEvent) => {
        event.preventDefault();
      },
    },
  };
}
