import type { ReactNode } from "react";
import { cssColour } from "../../../ui/colours.ts";
import { cx } from "../../../ui/cx.ts";
import { teamLooks, type Scores, type TeamIndex } from "../rules.ts";
import styles from "./Charades.module.css";

interface StageFrameProps {
  label?: string;
  quitButton?: ReactNode;
  children: ReactNode;
}

export function StageFrame({ label, quitButton, children }: StageFrameProps) {
  return (
    <main className={styles.stage}>
      <div className={styles.content}>
        <header className={styles.header}>
          <span className={styles.gameName}>Dumb Charades</span>
          <span className={styles.headerEnd}>
            {label && <span className={styles.badge}>{label}</span>}
            {quitButton}
          </span>
        </header>
        {children}
      </div>
    </main>
  );
}

export function ScoreBoard({ scores, playing }: { scores: Scores; playing: TeamIndex | null }) {
  return (
    <ul className={styles.scores} aria-label="Scores">
      {teamLooks.map((look, team) => (
        <li
          key={look.name}
          className={cx(styles.score, playing === team && styles.scorePlaying)}
          style={{ background: cssColour(look.colour) }}
        >
          <span>{look.name}</span>
          <span className={styles.scoreNumber}>{scores[team]}</span>
        </li>
      ))}
    </ul>
  );
}
