import {
  addTime,
  clockSecondsLeft,
  pauseClock,
  restoreClock,
  resumeClock,
  startClock,
} from "./discussionClock.ts";

describe("discussion clock", () => {
  it("counts down and stops at zero", () => {
    const clock = startClock(60, 1000);
    expect(clockSecondsLeft(clock, 1000)).toBe(60);
    expect(clockSecondsLeft(clock, 11_000)).toBe(50);
    expect(clockSecondsLeft(clock, 900_000)).toBe(0);
  });

  it("holds its time while paused and carries on from there", () => {
    const paused = pauseClock(startClock(60, 0), 20_000);
    expect(clockSecondsLeft(paused, 500_000)).toBe(40);
    expect(clockSecondsLeft(resumeClock(paused, 500_000), 510_000)).toBe(30);
  });

  it("adds time without changing whether it is paused, but restarts a finished clock", () => {
    const paused = pauseClock(startClock(60, 0), 20_000);
    expect(addTime(paused, 30, 30_000)).toEqual({ remainingMs: 70_000, runningSince: null });
    const finished = pauseClock(startClock(60, 0), 60_000);
    expect(resumeClock(finished, 70_000)).toBe(finished);
    expect(addTime(finished, 30, 70_000)).toEqual({ remainingMs: 30_000, runningSince: 70_000 });
  });

  it("comes back paused, and rejects damaged data", () => {
    expect(restoreClock(startClock(90, 1000))).toEqual({ remainingMs: 90_000, runningSince: null });
    for (const bad of [null, {}, { remainingMs: "90" }, { remainingMs: -1 }, { remainingMs: NaN }]) {
      expect(restoreClock(bad)).toBeNull();
    }
  });
});
