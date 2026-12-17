import { cssColour, textColourOn, type SurfaceColour } from "./colours.ts";
import { cx } from "./cx.ts";
import styles from "./Avatar.module.css";
import { describeGroup, initialsOf } from "./names.ts";

export type AvatarSize = "sm" | "lg";

interface AvatarProps {
  name: string;
  colour: SurfaceColour;
  size?: AvatarSize;
  decorative?: boolean;
  className?: string | undefined;
}

export function Avatar({ name, colour, size = "sm", decorative = false, className }: AvatarProps) {
  const initials = initialsOf(name, size === "lg" ? 1 : 2);
  return (
    <span
      className={cx(styles.avatar, styles[size], className)}
      style={{ background: cssColour(colour), color: cssColour(textColourOn(colour)) }}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": name })}
    >
      {initials}
    </span>
  );
}

interface AvatarStackPerson {
  id: string;
  name: string;
  colour: SurfaceColour;
}

interface AvatarStackProps {
  people: readonly AvatarStackPerson[];
  maxVisible?: number;
}

export function AvatarStack({ people, maxVisible = 3 }: AvatarStackProps) {
  const overflowCount = people.length - maxVisible;
  const shown = overflowCount > 0 ? people.slice(0, maxVisible) : people;
  return (
    <span
      className={styles.stack}
      role="img"
      aria-label={describeGroup(
        people.map((person) => person.name),
        maxVisible,
      )}
    >
      {shown.map((person) => (
        <Avatar key={person.id} name={person.name} colour={person.colour} decorative />
      ))}
      {overflowCount > 0 && (
        <span
          aria-hidden="true"
          className={cx(styles.avatar, styles.sm)}
          style={{ background: cssColour("ink"), color: cssColour("white") }}
        >
          +{overflowCount}
        </span>
      )}
    </span>
  );
}
