import type { DiscussionClock } from "../../../core/discussionClock.ts";
import type { Player } from "../../../core/players.ts";
import { AvatarStack } from "../../../ui/Avatar.tsx";
import { Button } from "../../../ui/Button.tsx";
import { DiscussionTimer } from "../../../ui/DiscussionTimer.tsx";
import { StickerCard } from "../../../ui/StickerCard.tsx";
import { VotePicker } from "../../../ui/VotePicker.tsx";
import { roleNames, winLines } from "../narration.ts";
import type { Role, Side } from "../rules.ts";
import styles from "./Mafia.module.css";
import { Headline } from "./TableFrame.tsx";

interface LeavingScreenProps {
  eyebrow: string;
  line: string;
  leaver: { name: string; role: Role } | null;
  nobodyTitle: string;
  nextLabel: string;
  onNext: () => void;
}

export function LeavingScreen({ eyebrow, line, leaver, nobodyTitle, nextLabel, onNext }: LeavingScreenProps) {
  return (
    <>
      <div className={styles.spacer} />
      <Headline eyebrow={eyebrow} title={leaver ? `${leaver.name} is out` : nobodyTitle}>
        {line}
      </Headline>
      {leaver && (
        <StickerCard hero shadow="lg" colour={leaver.role === "mafia" ? "red" : "teal"} tiltDegrees={-2}>
          <div className={styles.roleCard}>{roleNames[leaver.role]}</div>
        </StickerCard>
      )}
      <div className={styles.spacer} />
      <Button size="hero" fullWidth trailingIcon="arrowRight" onClick={onNext}>
        {nextLabel}
      </Button>
    </>
  );
}

interface DiscussScreenProps {
  living: readonly Player[];
  mafiaLeft: number;
  clock: DiscussionClock;
  onClock: (clock: DiscussionClock) => void;
  onTimeUp: () => void;
  onVote: () => void;
}

export function DiscussScreen({ living, mafiaLeft, clock, onClock, onTimeUp, onVote }: DiscussScreenProps) {
  return (
    <>
      <Headline title="Who do you trust?">
        {mafiaLeft} Mafia {mafiaLeft === 1 ? "is" : "are"} still hiding among the {living.length} of you.
      </Headline>
      <StickerCard shadow="sm" className={styles.living}>
        <AvatarStack people={living} maxVisible={6} />
        <span>{living.length} still in</span>
      </StickerCard>
      <DiscussionTimer clock={clock} onChange={onClock} onTimeUp={onTimeUp} />
      <div className={styles.spacer} />
      <Button size="hero" fullWidth trailingIcon="arrowRight" onClick={onVote}>
        Time to vote
      </Button>
    </>
  );
}

export function VoteScreen({
  living,
  onVote,
  onBack,
}: {
  living: readonly Player[];
  onVote: (playerId: string | null) => void;
  onBack: () => void;
}) {
  return (
    <>
      <Headline title="Point on three">
        Everyone still in points at once. Tap whoever gets the most votes. If it&apos;s a tie, no one leaves.
      </Headline>
      <VotePicker
        candidates={living}
        noneLabel="No one leaves"
        confirmLabel={(name) => `Vote out ${name}`}
        onConfirm={onVote}
      />
      <Button variant="ghost" fullWidth onClick={onBack}>
        Back to the discussion
      </Button>
    </>
  );
}

interface OverScreenProps {
  winner: Side;
  players: readonly Player[];
  roleById: Readonly<Record<string, Role>>;
  outIds: readonly string[];
  points: Readonly<Record<string, number>>;
  onRematch: () => void;
  onChangeSettings: () => void;
}

export function OverScreen({ winner, players, roleById, outIds, points, onRematch, onChangeSettings }: OverScreenProps) {
  return (
    <>
      <Headline eyebrow="Game over" title={winner === "village" ? "The village wins!" : "The Mafia win!"}>
        {winLines[winner]}
      </Headline>
      <ul className={styles.roles} aria-label="Everyone's role">
        {players.map((player) => {
          const role = roleById[player.id] ?? "villager";
          const earned = points[player.id] ?? 0;
          return (
            <StickerCard
              as="li"
              key={player.id}
              shadow="sm"
              padded={false}
              colour={role === "mafia" ? "ink" : "white"}
              className={styles.roleRow}
            >
              <span className={styles.rowName}>{player.name}</span>
              <span className={styles.rowRole}>
                {roleNames[role]}
                {outIds.includes(player.id) ? " · out" : ""}
              </span>
              {earned > 0 && <span className={styles.rowPoints}>+{earned}</span>}
            </StickerCard>
          );
        })}
      </ul>
      <div className={styles.spacer} />
      <Button size="hero" fullWidth trailingIcon="arrowRight" onClick={onRematch}>
        Play again
      </Button>
      <Button variant="ghost" fullWidth onClick={onChangeSettings}>
        Change players or settings
      </Button>
    </>
  );
}
