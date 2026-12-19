import styles from "./Button.module.css";
import { cx } from "./cx.ts";

export type ButtonVariant = "primary" | "accent" | "secondary" | "dark" | "ghost" | "dashed";
export type ButtonSize = "md" | "hero";

export interface ButtonLook {
  variant?: ButtonVariant | undefined;
  size?: ButtonSize | undefined;
  fullWidth?: boolean | undefined;
}

export function buttonClassName({ variant = "primary", size = "md", fullWidth = false }: ButtonLook, extra?: string) {
  return cx(styles.button, styles[variant], size === "hero" && styles.hero, fullWidth && styles.fullWidth, extra);
}

export const iconButtonClassName = styles.iconButton;
