import type { ReactNode } from "react";
import { IconLink } from "./IconButton.tsx";
import styles from "./SetupLayout.module.css";

interface SetupLayoutProps {
  title: string;
  headerAction: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

export function SetupLayout({ title, headerAction, footer, children }: SetupLayoutProps) {
  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <IconLink to="/" icon="back" label="Back to home" />
        <h1 className={styles.title}>{title}</h1>
        {headerAction}
      </header>
      {children}
      <div className={styles.spacer} />
      <div className={styles.footer}>{footer}</div>
    </main>
  );
}

export function SetupField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <div className={styles.label}>{label}</div>
      {children}
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}
