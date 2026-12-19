import { ignoreTapsBriefly } from "./ignoreTaps.ts";

describe("ignoreTapsBriefly", () => {
  it("ignores taps for a moment but never the keyboard", () => {
    vi.useFakeTimers();
    const button = document.createElement("button");
    const onClick = vi.fn();
    button.addEventListener("click", onClick);
    document.body.append(button);
    const click = (detail: number) => button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail }));
    try {
      ignoreTapsBriefly(500);
      click(1);
      expect(onClick).not.toHaveBeenCalled();
      click(0);
      expect(onClick).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(500);
      click(1);
      expect(onClick).toHaveBeenCalledTimes(2);
    } finally {
      button.remove();
      vi.useRealTimers();
    }
  });
});
