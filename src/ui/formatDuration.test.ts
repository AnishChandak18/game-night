import { formatClock } from "./formatDuration.ts";

describe("formatClock", () => {
  it.each([
    [0, "0:00"],
    [5, "0:05"],
    [42, "0:42"],
    [60, "1:00"],
    [119.2, "2:00"],
    [-3, "0:00"],
  ])("formats %s seconds as %s", (seconds, expected) => {
    expect(formatClock(seconds)).toBe(expected);
  });
});
