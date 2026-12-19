import type { ReactNode } from "react";
import styles from "./Imposter.module.css";

interface RoundFrameProps {
  roundLabel: string;
  quitButton?: ReactNode;
  children: ReactNode;
}

export function RoundFrame({ roundLabel, quitButton, children }: RoundFrameProps) {
  return (
    <main className={styles.round}>
      <svg className={styles.sparkles} viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g fill="#7e58f5">
          <circle cx="40" cy="120" r="3" />
          <circle cx="350" cy="90" r="3" />
          <circle cx="360" cy="420" r="3" />
          <circle cx="24" cy="520" r="3" />
          <circle cx="330" cy="640" r="3" />
        </g>
      </svg>
      <div className={styles.content}>
        <header className={styles.header}>
          <span className={styles.gameName}>Imposter</span>
          <span className={styles.headerEnd}>
            <span className={styles.roundBadge}>{roundLabel}</span>
            {quitButton}
          </span>
        </header>
        {children}
      </div>
    </main>
  );
}
