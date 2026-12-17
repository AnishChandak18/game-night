import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cssColour, textColourOn, type SurfaceColour } from "./colours.ts";
import { cx } from "./cx.ts";
import styles from "./StickerCard.module.css";

export type ShadowSize = "none" | "sm" | "md" | "lg" | "xl";

const shadowOffsets: Record<ShadowSize, number> = { none: 0, sm: 3, md: 4, lg: 6, xl: 8 };

interface StickerCardProps extends HTMLAttributes<HTMLElement> {
  as?: "div" | "section" | "article" | "li";
  colour?: SurfaceColour;
  shadow?: ShadowSize;
  shadowColour?: SurfaceColour;
  hero?: boolean;
  dashed?: boolean;
  padded?: boolean;
  tiltDegrees?: number;
  children?: ReactNode;
}

export function StickerCard({
  as: Element = "div",
  colour = "white",
  shadow = "md",
  shadowColour = "ink",
  hero = false,
  dashed = false,
  padded = true,
  tiltDegrees = 0,
  className,
  style,
  children,
  ...elementProps
}: StickerCardProps) {
  const offset = shadowOffsets[shadow];
  const cardStyle: CSSProperties = {
    background: dashed ? "transparent" : cssColour(colour),
    color: cssColour(textColourOn(colour)),
    boxShadow: offset && !dashed ? `${offset}px ${offset}px 0 ${cssColour(shadowColour)}` : "none",
    ...(tiltDegrees ? { transform: `rotate(${tiltDegrees}deg)` } : {}),
    ...style,
  };

  return (
    <Element
      className={cx(styles.card, hero && styles.hero, dashed && styles.dashed, padded && styles.padded, className)}
      style={cardStyle}
      {...elementProps}
    >
      {children}
    </Element>
  );
}
