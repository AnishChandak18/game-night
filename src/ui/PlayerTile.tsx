import type { ReactNode } from "react";
import { Avatar } from "./Avatar.tsx";
import { cssColour, type PlayerColour } from "./colours.ts";
import { cx } from "./cx.ts";
import { Icon } from "./Icon.tsx";
import styles from "./PlayerTile.module.css";

export interface TilePerson {
  id: string;
  name: string;
  colour: PlayerColour;
}

interface PlayerTileProps {
  person: TilePerson;
  pressed: boolean;
  muted?: boolean;
  dark?: boolean;
  onClick: () => void;
}

export function PlayerTile({ person, pressed, muted = false, dark = false, onClick }: PlayerTileProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cx(styles.tile, pressed && styles.pressed, muted && styles.muted, dark && styles.dark)}
      style={dark ? { borderColor: cssColour(person.colour) } : { background: muted ? "transparent" : cssColour(person.colour) }}
      onClick={onClick}
    >
      {pressed && (
        <span className={styles.check} aria-hidden="true">
          <Icon name="check" size={16} strokeWidth={2.8} />
        </span>
      )}
      <Avatar name={person.name} colour={dark ? person.colour : "paper"} size="lg" decorative />
      <span className={styles.name}>{person.name}</span>
    </button>
  );
}

export function TileGrid({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className={styles.grid}>
      {children}
    </div>
  );
}
