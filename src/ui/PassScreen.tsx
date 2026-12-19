import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Button } from "./Button.tsx";
import { cx } from "./cx.ts";
import { cssColour, textColourOn, type SurfaceColour } from "./colours.ts";
import { initialsOf } from "./names.ts";
import styles from "./PassScreen.module.css";

interface PassScreenProps {
  playerName: string;
  gameName: string;
  accent?: SurfaceColour;
  progressLabel?: string;
  hint?: string;
  doneLabel?: string;
  onReveal?: () => void;
  onDone: () => void;
  headerAction?: ReactNode;
  secondaryAction?: ReactNode;
  children: ReactNode;
  className?: string | undefined;
}

const holdKeys = new Set([" ", "Enter"]);

export function PassScreen({
  playerName,
  gameName,
  accent = "red",
  progressLabel,
  hint,
  doneLabel = "Done, pass it on",
  onReveal,
  onDone,
  headerAction,
  secondaryAction,
  children,
  className,
}: PassScreenProps) {
  const [isHolding, setIsHolding] = useState(false);
  const [hasPeeked, setHasPeeked] = useState(false);

  function open() {
    if (isHolding) return;
    setIsHolding(true);
    setHasPeeked(true);
    onReveal?.();
  }

  function seal() {
    setIsHolding(false);
  }

  function startHold(event: PointerEvent<HTMLButtonElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    open();
  }

  function keyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!holdKeys.has(event.key)) return;
    event.preventDefault();
    if (!event.repeat) open();
  }

  function keyUp(event: KeyboardEvent<HTMLButtonElement>) {
    if (!holdKeys.has(event.key)) return;
    event.preventDefault();
    seal();
  }

  const showDone = hasPeeked && !isHolding;

  return (
    <section className={cx(styles.screen, className)} aria-label={`${gameName}: pass the phone to ${playerName}`}>
      <svg className={styles.spotlight} viewBox="0 0 390 520" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        <path d="M150 0h90l130 520H20z" fill="var(--beam)" />
        <ellipse cx="195" cy="470" rx="175" ry="36" fill="var(--beam-floor)" />
      </svg>

      <header className={styles.header}>
        <span className={styles.gameName} style={{ color: cssColour(accent === "ink" ? "paper" : accent) }}>
          {gameName}
        </span>
        <span className={styles.headerEnd}>
          {progressLabel && <span className={styles.progress}>{progressLabel}</span>}
          {headerAction}
        </span>
      </header>

      <div className={styles.stage}>
        <div className={styles.eyebrow}>{isHolding ? "Only you" : "Pass the phone to"}</div>
        <h1 className={styles.name}>{playerName}</h1>

        <div aria-live="polite">
          {isHolding ? (
            <div className={styles.secret} style={{ boxShadow: `6px 6px 0 ${cssColour(accent)}` }}>
              {children}
            </div>
          ) : (
            <div className={styles.envelope} style={{ boxShadow: `6px 6px 0 ${cssColour(accent)}` }} aria-hidden="true">
              <svg className={styles.flap} viewBox="0 0 250 170" preserveAspectRatio="none">
                <path d="M0 0l125 88L250 0" fill="#e6cb9c" stroke="var(--ink)" strokeWidth="3" />
              </svg>
              <span
                className={styles.seal}
                style={{ background: cssColour(accent), color: cssColour(textColourOn(accent)) }}
              >
                {initialsOf(playerName, 1)}
              </span>
              <span className={styles.stamp}>TOP SECRET · INSIDE</span>
            </div>
          )}
        </div>

        <p className={styles.hint}>
          {hint ?? `Only ${playerName} looks. Everyone else, eyes off the screen.`}
        </p>
      </div>

      <div className={styles.footer}>
        {showDone && (
          <Button size="hero" fullWidth onClick={onDone} trailingIcon="arrowRight">
            {doneLabel}
          </Button>
        )}
        <Button
          size="hero"
          fullWidth
          variant={showDone ? "secondary" : "primary"}
          leadingIcon="eye"
          className={styles.holdButton}
          style={showDone ? undefined : { boxShadow: `4px 4px 0 ${cssColour("yellow")}` }}
          aria-pressed={isHolding}
          onPointerDown={startHold}
          onPointerUp={seal}
          onPointerCancel={seal}
          onLostPointerCapture={seal}
          onKeyDown={keyDown}
          onKeyUp={keyUp}
          onBlur={seal}
          onContextMenu={(event) => {
            event.preventDefault();
          }}
        >
          {showDone ? "Hold to look again" : "Hold to open"}
        </Button>
        {showDone && secondaryAction}
        {!showDone && <div className={styles.footnote}>Let go to seal it again</div>}
      </div>
    </section>
  );
}
