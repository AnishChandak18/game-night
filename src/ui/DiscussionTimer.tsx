import { useEffect, useEffectEvent, useState } from "react";
import {
  addTime,
  clockSecondsLeft,
  pauseClock,
  resumeClock,
  type DiscussionClock,
} from "../core/discussionClock.ts";
import { cx } from "./cx.ts";
import styles from "./DiscussionTimer.module.css";
import { formatClock } from "./formatDuration.ts";
import { Icon } from "./Icon.tsx";

interface DiscussionTimerProps {
  clock: DiscussionClock;
  label?: string;
  onChange: (clock: DiscussionClock) => void;
  onTimeUp?: () => void;
}

const EXTRA_SECONDS = 30;
const TICK_MS = 200;

export function DiscussionTimer({ clock, label = "Argue it out", onChange, onTimeUp }: DiscussionTimerProps) {
  const [now, setNow] = useState(() => Date.now());
  const secondsLeft = clockSecondsLeft(clock, now);
  const isRunning = clock.runningSince !== null;
  const isOver = secondsLeft === 0;

  const tick = useEffectEvent((stop: () => void) => {
    const tickNow = Date.now();
    setNow(tickNow);
    if (clockSecondsLeft(clock, tickNow) > 0) return;
    stop();
    onChange(pauseClock(clock, tickNow));
    onTimeUp?.();
  });

  useEffect(() => {
    if (!isRunning) return;
    const stop = () => {
      window.clearInterval(interval);
    };
    const interval = window.setInterval(() => {
      tick(stop);
    }, TICK_MS);
    return stop;
  }, [isRunning]);

  function change(update: (current: DiscussionClock, at: number) => DiscussionClock) {
    const changedAt = Date.now();
    setNow(changedAt);
    onChange(update(clock, changedAt));
  }

  return (
    <div className={styles.bar}>
      <div className={styles.readout}>
        <span className={styles.icon} aria-hidden="true">
          <Icon name="stopwatch" size={22} strokeWidth={2.6} />
        </span>
        <span className={styles.label}>{isOver ? "Time's up" : isRunning ? label : "Paused"}</span>
        <span role="timer" aria-label="Discussion time left" className={cx(styles.digits, isOver && styles.over)}>
          {formatClock(secondsLeft)}
        </span>
      </div>
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.control}
          disabled={isOver}
          onClick={() => {
            change(isRunning ? pauseClock : resumeClock);
          }}
        >
          <Icon name={isRunning ? "pause" : "play"} size={18} strokeWidth={2.6} />
          {isRunning ? "Pause" : "Resume"}
        </button>
        <button
          type="button"
          className={styles.control}
          onClick={() => {
            change((current, at) => addTime(current, EXTRA_SECONDS, at));
          }}
        >
          <Icon name="plus" size={18} strokeWidth={2.6} />
          {EXTRA_SECONDS} seconds
        </button>
      </div>
    </div>
  );
}
