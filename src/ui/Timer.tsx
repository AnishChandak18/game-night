import { cx } from "./cx.ts";
import { formatClock } from "./formatDuration.ts";
import { Icon } from "./Icon.tsx";
import styles from "./Timer.module.css";

interface TimerProps {
  secondsLeft: number;
  warnAtSeconds?: number;
  className?: string | undefined;
}

export function Timer({ secondsLeft, warnAtSeconds = 5, className }: TimerProps) {
  const isLow = secondsLeft > 0 && secondsLeft <= warnAtSeconds;
  return (
    <div role="timer" aria-label="Time left" className={cx(styles.timer, isLow && styles.low, className)}>
      <Icon name="stopwatch" size={20} strokeWidth={2.6} />
      <span className={styles.digits}>{formatClock(secondsLeft)}</span>
    </div>
  );
}
