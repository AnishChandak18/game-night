import { useEffect, useEffectEvent, useState } from "react";
import { clockSecondsLeft, type DiscussionClock } from "../../../core/discussionClock.ts";
import { Button } from "../../../ui/Button.tsx";
import { IconButton } from "../../../ui/IconButton.tsx";
import { Timer } from "../../../ui/Timer.tsx";
import { useHold } from "../../../ui/useHold.ts";
import { WARNING_SECONDS, wordCount, type Scores, type TeamIndex } from "../rules.ts";
import styles from "./Charades.module.css";
import { ScoreBoard } from "./StageFrame.tsx";

const TICK_MS = 200;

interface ActScreenProps {
  actorName: string;
  teamName: string;
  team: TeamIndex;
  title: string;
  clock: DiscussionClock;
  scores: Scores;
  onAnswer: (correct: boolean) => void;
  onPause: () => void;
  onResume: () => void;
  onWarning: () => void;
  onTimeUp: () => void;
}

export function ActScreen({
  actorName,
  teamName,
  team,
  title,
  clock,
  scores,
  onAnswer,
  onPause,
  onResume,
  onWarning,
  onTimeUp,
}: ActScreenProps) {
  const [now, setNow] = useState(() => Date.now());
  const { isHolding, holdProps } = useHold();
  const isRunning = clock.runningSince !== null;
  const words = wordCount(title);

  const tick = useEffectEvent((stop: () => void) => {
    const tickNow = Date.now();
    const before = clockSecondsLeft(clock, now);
    const left = clockSecondsLeft(clock, tickNow);
    setNow(tickNow);
    if (left === 0) {
      stop();
      onTimeUp();
    } else if (left < before && left <= WARNING_SECONDS) {
      onWarning();
    }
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

  return (
    <>
      <div className={styles.clockRow}>
        <Timer secondsLeft={clockSecondsLeft(clock, now)} warnAtSeconds={WARNING_SECONDS} />
        {isRunning && <IconButton icon="pause" label="Pause the clock" onClick={onPause} />}
      </div>
      <ScoreBoard scores={scores} playing={team} />

      <div className={styles.spacer} />
      <p className={styles.acting}>
        {actorName} is acting for {teamName}
      </p>
      <div className={styles.titleCard}>
        {isHolding ? (
          <span className={styles.title}>{title}</span>
        ) : (
          <>
            <span className={styles.bigNumber}>{words}</span>
            <span className={styles.titleNote}>{words === 1 ? "word" : "words"}</span>
          </>
        )}
      </div>
      <div className={styles.spacer} />

      {isRunning ? (
        <>
          <Button variant="secondary" fullWidth leadingIcon="eye" className={styles.hold} {...holdProps}>
            Hold to see the title
          </Button>
          <div className={styles.answers}>
            <Button
              variant="secondary"
              size="hero"
              onClick={() => {
                onAnswer(false);
              }}
            >
              Skip
            </Button>
            <Button
              variant="accent"
              size="hero"
              leadingIcon="check"
              onClick={() => {
                onAnswer(true);
              }}
            >
              Got it
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className={styles.lead}>The clock is paused.</p>
          <Button size="hero" fullWidth leadingIcon="play" onClick={onResume}>
            Carry on
          </Button>
        </>
      )}
    </>
  );
}
