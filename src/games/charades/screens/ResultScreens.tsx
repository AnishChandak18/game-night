import type { Player } from "../../../core/players.ts";
import { Avatar } from "../../../ui/Avatar.tsx";
import { Button } from "../../../ui/Button.tsx";
import { cx } from "../../../ui/cx.ts";
import { Icon } from "../../../ui/Icon.tsx";
import { correctCount, type TitleResult } from "../machine.ts";
import { teamLooks, winningTeam, type Scores, type TeamIndex } from "../rules.ts";
import styles from "./Charades.module.css";
import { ScoreBoard } from "./StageFrame.tsx";

interface RecapScreenProps {
  team: TeamIndex;
  scores: Scores;
  results: readonly TitleResult[];
  nextLabel: string;
  onToggle: (index: number) => void;
  onNext: () => void;
}

export function RecapScreen({ team, scores, results, nextLabel, onToggle, onNext }: RecapScreenProps) {
  const guessed = correctCount(results);
  return (
    <>
      <h1 className={styles.bigTitle}>Time&apos;s up!</h1>
      <p className={styles.lead} role="status">
        {guessed} {guessed === 1 ? "point" : "points"} for {teamLooks[team].name}.
      </p>
      <ScoreBoard scores={scores} playing={team} />
      <ul className={styles.results} aria-label="Titles this turn">
        {results.map((result, index) => (
          <li key={`${result.title}-${String(index)}`}>
            <button
              type="button"
              aria-pressed={result.correct}
              className={cx(styles.result, !result.correct && styles.missed)}
              onClick={() => {
                onToggle(index);
              }}
            >
              <Icon name={result.correct ? "check" : "close"} size={18} strokeWidth={3} />
              {result.title}
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.lead}>Tap a title to fix a mistake.</p>
      <div className={styles.spacer} />
      <Button size="hero" fullWidth trailingIcon="arrowRight" onClick={onNext}>
        {nextLabel}
      </Button>
    </>
  );
}

interface OverScreenProps {
  scores: Scores;
  players: readonly Player[];
  points: Readonly<Record<string, number>>;
  onRematch: () => void;
  onChangeSettings: () => void;
}

export function OverScreen({ scores, players, points, onRematch, onChangeSettings }: OverScreenProps) {
  const winner = winningTeam(scores);
  const scorers = players.filter((player) => (points[player.id] ?? 0) > 0);
  return (
    <>
      <div className={styles.spacer} />
      <h1 className={styles.bigTitle}>{winner === null ? "It's a draw!" : `${teamLooks[winner].name} wins!`}</h1>
      <ScoreBoard scores={scores} playing={winner} />
      <ul className={styles.points} aria-label="Points this game">
        {scorers.map((player) => (
          <li key={player.id}>
            <Avatar name={player.name} colour={player.colour} decorative />
            {player.name} +{points[player.id]}
          </li>
        ))}
      </ul>
      <div className={styles.spacer} />
      <Button size="hero" fullWidth trailingIcon="arrowRight" onClick={onRematch}>
        Play again
      </Button>
      <Button variant="ghost" fullWidth onClick={onChangeSettings}>
        Change teams or settings
      </Button>
    </>
  );
}
