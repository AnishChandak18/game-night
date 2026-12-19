import type { ReactNode } from "react";
import { cx } from "../../../ui/cx.ts";
import styles from "./Mafia.module.css";

interface TableFrameProps {
  time: "night" | "day";
  label: string;
  quitButton?: ReactNode;
  children: ReactNode;
}

export function TableFrame({ time, label, quitButton, children }: TableFrameProps) {
  return (
    <main className={cx(styles.table, time === "night" ? styles.night : styles.day)}>
      <div className={styles.content}>
        <header className={styles.header}>
          <span className={styles.gameName}>Mafia</span>
          <span className={styles.headerEnd}>
            <span className={styles.pill}>{label}</span>
            {quitButton}
          </span>
        </header>
        {children}
      </div>
    </main>
  );
}

export function Headline({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className={styles.headline}>
      {eyebrow && <div className={styles.eyebrow}>{eyebrow}</div>}
      <h1 className={styles.bigTitle}>{title}</h1>
      {children && <p className={styles.lead}>{children}</p>}
    </div>
  );
}
