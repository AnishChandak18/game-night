import { Button } from "../../../ui/Button.tsx";
import { cx } from "../../../ui/cx.ts";
import { Icon } from "../../../ui/Icon.tsx";
import { correctCount, type RoundResult } from "../machine.ts";
import styles from "./Forehead.module.css";

interface SummaryScreenProps {
  guesserName: string;
  roundLabel: string;
  results: readonly RoundResult[];
  nextGuesserName: string | undefined;
  onToggle: (index: number) => void;
  onSaveAndPass: () => void;
  onSave: () => void;
  onDiscard: () => void;
}

export function SummaryScreen({
  guesserName,
  roundLabel,
  results,
  nextGuesserName,
  onToggle,
  onSaveAndPass,
  onSave,
  onDiscard,
}: SummaryScreenProps) {
  const points = correctCount({ results: [...results] });
  return (
    <main className={styles.portrait}>
      <h1 className={styles.title} style={{ textAlign: "center" }}>
        {guesserName}&apos;s round
      </h1>
      <div className={styles.bigScore} role="status" aria-label={`${points} ${points === 1 ? "point" : "points"}`}>
        {points}
      </div>
      <p className={styles.summaryLine}>
        {points === 1 ? "point" : "points"} for {guesserName} · {roundLabel}
      </p>

      {results.length > 0 ? (
        <>
          <ul className={styles.results} aria-label="Words this round">
            {results.map((result, index) => (
              <li key={`${result.word}-${String(index)}`}>
                <button
                  type="button"
                  aria-pressed={result.correct}
                  className={cx(styles.resultChip, result.correct ? styles.resultCorrect : styles.resultPassed)}
                  onClick={() => {
                    onToggle(index);
                  }}
                >
                  <Icon name={result.correct ? "check" : "close"} size={16} strokeWidth={3} />
                  {result.word}
                </button>
              </li>
            ))}
          </ul>
          <p className={styles.summaryLine}>Tap a word to fix a mistake.</p>
        </>
      ) : (
        <p className={styles.summaryLine}>No words this round.</p>
      )}

      <div className={styles.spacer} />
      <div className={styles.actions}>
        {nextGuesserName && (
          <Button size="hero" fullWidth trailingIcon="arrowRight" onClick={onSaveAndPass}>
            {nextGuesserName === guesserName ? "Save and play again" : `Save and pass to ${nextGuesserName}`}
          </Button>
        )}
        <Button
          variant={nextGuesserName ? "secondary" : "primary"}
          size={nextGuesserName ? "md" : "hero"}
          fullWidth
          onClick={onSave}
        >
          Save score
        </Button>
        <Button variant="ghost" fullWidth onClick={onDiscard}>
          Discard round
        </Button>
      </div>
    </main>
  );
}
