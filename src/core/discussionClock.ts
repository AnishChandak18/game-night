import { isRecord } from "./isRecord.ts";

export interface DiscussionClock {
  remainingMs: number;
  runningSince: number | null;
}

export function startClock(seconds: number, now: number): DiscussionClock {
  return { remainingMs: seconds * 1000, runningSince: now };
}

export function remainingMs(clock: DiscussionClock, now: number): number {
  if (clock.runningSince === null) return clock.remainingMs;
  return Math.max(0, clock.remainingMs - Math.max(0, now - clock.runningSince));
}

export function clockSecondsLeft(clock: DiscussionClock, now: number): number {
  return Math.ceil(remainingMs(clock, now) / 1000);
}

export function pauseClock(clock: DiscussionClock, now: number): DiscussionClock {
  return clock.runningSince === null ? clock : { remainingMs: remainingMs(clock, now), runningSince: null };
}

export function resumeClock(clock: DiscussionClock, now: number): DiscussionClock {
  if (clock.runningSince !== null || clock.remainingMs === 0) return clock;
  return { ...clock, runningSince: now };
}

export function addTime(clock: DiscussionClock, seconds: number, now: number): DiscussionClock {
  const left = remainingMs(clock, now);
  const keepRunning = clock.runningSince !== null || left === 0;
  return { remainingMs: left + seconds * 1000, runningSince: keepRunning ? now : null };
}

// Time spent with the app closed is not counted, so a reload hands back the time left at the last tap.
export function restoreClock(saved: unknown): DiscussionClock | null {
  if (!isRecord(saved)) return null;
  const { remainingMs: left } = saved;
  if (typeof left !== "number" || !Number.isFinite(left) || left < 0) return null;
  return { remainingMs: left, runningSince: null };
}
