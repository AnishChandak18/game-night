import { useEffect } from "react";
import { cx } from "../../../ui/cx.ts";
import { Icon } from "../../../ui/Icon.tsx";
import { IconButton } from "../../../ui/IconButton.tsx";
import { Timer } from "../../../ui/Timer.tsx";
import { correctCount, countdownValue, isLocked, lastResult, secondsLeft, type ForeheadState } from "../machine.ts";
import { WARNING_SECONDS } from "../rules.ts";
import styles from "./Forehead.module.css";
import { Sunburst } from "./Sunburst.tsx";

interface PlayScreenProps {
  state: ForeheadState;
  now: number;
  cardLabel: string;
  tiltAvailable: boolean;
  showRotatePrompt: boolean;
  onAnswer: (correct: boolean) => void;
  onEnd: () => void;
}

const LONG_WORD_LENGTH = 18;

export function PlayScreen({ state, now, cardLabel, tiltAvailable, showRotatePrompt, onAnswer, onEnd }: PlayScreenProps) {
  const isPlaying = state.phase === "play";
  const flash = isPlaying && isLocked(state, now) ? lastResult(state) : undefined;

  useEffect(() => {
    if (!isPlaying) return;
    const answerWithKeys = (event: KeyboardEvent) => {
      if (event.key === "ArrowDown") onAnswer(true);
      else if (event.key === "ArrowUp") onAnswer(false);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", answerWithKeys);
    return () => {
      window.removeEventListener("keydown", answerWithKeys);
    };
  }, [isPlaying, onAnswer]);

  let cardContent;
  if (state.phase === "countdown") {
    cardContent = (
      <>
        <span className={styles.cardEyebrow}>Get ready</span>
        <span className={styles.countdownNumber} aria-live="assertive">
          {countdownValue(state, now)}
        </span>
      </>
    );
  } else if (state.phase === "timeUp") {
    cardContent = <span className={styles.word}>Time&apos;s up!</span>;
  } else if (flash) {
    cardContent = <span className={styles.word}>{flash.correct ? "Correct!" : "Pass"}</span>;
  } else {
    const word = state.word ?? "";
    cardContent = (
      <>
        <span className={styles.cardEyebrow}>{cardLabel}</span>
        <span className={cx(styles.word, word.length > LONG_WORD_LENGTH && styles.wordLong)}>{word}</span>
      </>
    );
  }

  return (
    <main
      className={cx(
        styles.play,
        flash?.correct === true && styles.flashCorrect,
        flash?.correct === false && styles.flashPass,
      )}
      aria-label="Forehead round"
    >
      {!flash && <Sunburst className={styles.sunburst} />}

      {isPlaying && (
        <>
          <button
            type="button"
            className={cx(styles.zone, styles.zoneTop)}
            aria-label="Pass"
            onPointerDown={(event) => {
              event.preventDefault();
              onAnswer(false);
            }}
          />
          <button
            type="button"
            className={cx(styles.zone, styles.zoneBottom)}
            aria-label="Got it"
            onPointerDown={(event) => {
              event.preventDefault();
              onAnswer(true);
            }}
          />
        </>
      )}

      <IconButton className={styles.endButton} icon="close" label="End round" iconStrokeWidth={3} onClick={onEnd} />

      {state.phase !== "countdown" && (
        <Timer className={styles.timer} secondsLeft={secondsLeft(state, now)} warnAtSeconds={WARNING_SECONDS} />
      )}

      <div className={styles.scoreSticker} aria-label={`${correctCount(state)} correct`} role="status">
        <span className={styles.scoreNumber}>{correctCount(state)}</span>
        <span className={styles.scoreLabel}>Got</span>
      </div>

      <div className={styles.wordCard}>{cardContent}</div>

      {isPlaying && !flash && (
        <>
          <span className={cx(styles.hintPill, styles.hintPass)} aria-hidden="true">
            <Icon name="arrowUp" size={16} strokeWidth={2.8} />
            {tiltAvailable ? "Tilt up · Pass" : "Tap top · Pass"}
          </span>
          <span className={cx(styles.hintPill, styles.hintGot)} aria-hidden="true">
            <Icon name="arrowDown" size={16} strokeWidth={2.8} />
            {tiltAvailable ? "Tilt down · Got it" : "Tap bottom · Got it"}
          </span>
        </>
      )}

      {!tiltAvailable && state.phase !== "timeUp" && (
        <span className={styles.tiltNotice}>Tilt is off on this phone, so tap instead.</span>
      )}

      {showRotatePrompt && (
        <div className={styles.rotatePrompt} role="alert">
          <Icon name="arrowRight" size={48} className={styles.rotateIcon} />
          <h2>Turn your phone sideways</h2>
          <p>Forehead plays in landscape. The clock is already running.</p>
        </div>
      )}
    </main>
  );
}
