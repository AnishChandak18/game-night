import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { startClock } from "../core/discussionClock.ts";
import { DiscussionTimer } from "./DiscussionTimer.tsx";

function Discussion({ onTimeUp }: { onTimeUp: () => void }) {
  const [clock, setClock] = useState(() => startClock(60, Date.now()));
  return <DiscussionTimer clock={clock} onChange={setClock} onTimeUp={onTimeUp} />;
}

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

describe("DiscussionTimer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("pauses, resumes and reports time up once", () => {
    const onTimeUp = vi.fn();
    render(<Discussion onTimeUp={onTimeUp} />);
    const timer = screen.getByRole("timer");

    advance(10_000);
    expect(timer).toHaveTextContent("0:50");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    advance(30_000);
    expect(timer).toHaveTextContent("0:50");

    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    advance(60_000);
    expect(timer).toHaveTextContent("0:00");
    expect(screen.getByText("Time's up")).toBeInTheDocument();
    expect(onTimeUp).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "30 seconds" }));
    advance(5_000);
    expect(timer).toHaveTextContent("0:25");
  });
});
