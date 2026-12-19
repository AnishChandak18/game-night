import { useState } from "react";
import { Button } from "./Button.tsx";
import type { ButtonVariant } from "./buttonClasses.ts";
import { Chip } from "./Chip.tsx";
import { PlayerTile, TileGrid, type TilePerson } from "./PlayerTile.tsx";
import styles from "./VotePicker.module.css";

interface VotePickerProps {
  label?: string;
  candidates: readonly TilePerson[];
  noneLabel?: string;
  confirmLabel: (name: string) => string;
  confirmVariant?: ButtonVariant | undefined;
  dark?: boolean;
  refusal?: (candidate: TilePerson) => string | null;
  onConfirm: (playerId: string | null) => void;
}

const NOBODY = "nobody";

export function VotePicker({
  label = "Who has the most votes?",
  candidates,
  noneLabel,
  confirmLabel,
  confirmVariant,
  dark = false,
  refusal,
  onConfirm,
}: VotePickerProps) {
  const [choice, setChoice] = useState<string | null>(null);
  const tapped = candidates.find((candidate) => candidate.id === choice);
  const refused = tapped ? (refusal?.(tapped) ?? null) : null;
  const chosen = refused === null ? tapped : undefined;
  const choseNobody = noneLabel !== undefined && choice === NOBODY;

  return (
    <div className={styles.picker}>
      <TileGrid label={label}>
        {candidates.map((candidate) => (
          <PlayerTile
            key={candidate.id}
            person={candidate}
            pressed={candidate.id === chosen?.id}
            dark={dark}
            onClick={() => {
              setChoice(candidate.id);
            }}
          />
        ))}
      </TileGrid>
      {noneLabel !== undefined && (
        <Chip
          aria-pressed={choseNobody}
          selected={choseNobody}
          className={styles.nobody}
          onClick={() => {
            setChoice(NOBODY);
          }}
        >
          {noneLabel}
        </Chip>
      )}
      {refusal && (
        <p role="status" className={styles.refusal}>
          {refused}
        </p>
      )}
      <div className={styles.spacer} />
      <Button
        variant={confirmVariant}
        size="hero"
        fullWidth
        disabled={!chosen && !choseNobody}
        onClick={() => {
          onConfirm(chosen?.id ?? null);
        }}
      >
        {chosen ? confirmLabel(chosen.name) : choseNobody ? noneLabel : "Tap a name"}
      </Button>
    </div>
  );
}
