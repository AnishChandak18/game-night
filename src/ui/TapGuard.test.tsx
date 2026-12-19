import { fireEvent, render, screen } from "@testing-library/react";
import { TapGuard } from "./TapGuard.tsx";

function renderGuard() {
  const onTap = vi.fn();
  const view = (screenKey: string) => (
    <TapGuard screenKey={screenKey} settleMs={500}>
      <button type="button" onClick={onTap}>
        Next
      </button>
    </TapGuard>
  );
  const { rerender } = render(view("one"));
  const tap = (detail = 1) => {
    fireEvent.click(screen.getByRole("button", { name: "Next" }), { detail });
  };
  return {
    onTap,
    tap,
    show: (screenKey: string) => {
      rerender(view(screenKey));
    },
  };
}

describe("TapGuard", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["performance"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("ignores taps until a new screen has settled", () => {
    const { onTap, tap, show } = renderGuard();
    vi.advanceTimersByTime(500);
    tap();
    expect(onTap).toHaveBeenCalledTimes(1);
    show("two");
    vi.advanceTimersByTime(200);
    tap();
    expect(onTap).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(300);
    tap();
    tap();
    expect(onTap).toHaveBeenCalledTimes(3);
  });

  it("never blocks the keyboard", () => {
    const { onTap, tap } = renderGuard();
    tap(0);
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});
