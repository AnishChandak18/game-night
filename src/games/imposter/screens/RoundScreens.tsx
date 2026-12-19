import type { ReactNode } from "react";
import type { DiscussionClock } from "../../../core/discussionClock.ts";
import type { Player } from "../../../core/players.ts";
import { Badge } from "../../../ui/Chip.tsx";
import { Button } from "../../../ui/Button.tsx";
import { DiscussionTimer } from "../../../ui/DiscussionTimer.tsx";
import { StickerCard } from "../../../ui/StickerCard.tsx";
import { cx } from "../../../ui/cx.ts";
import { VotePicker } from "../../../ui/VotePicker.tsx";
import styles from "./Imposter.module.css";

const tilts = [-1.5, 1.5, 1, -1];
const tiltFor = (index: number) => tilts[index % tilts.length] ?? 0;

export function Headline({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={styles.headline}>
      <h1 className={styles.bigTitle}>{title}</h1>
      {children && <p className={styles.lead}>{children}</p>}
    </div>
  );
}

export function CluesScreen({ speakers, onNext }: { speakers: readonly Player[]; onNext: () => void }) {
  return (
    <>
      <Headline title="One word each">
        Give a clue that proves you know the word, without giving it away. Go in this order.
      </Headline>
      <ol className={styles.grid}>
        {speakers.map((player, index) => (
          <StickerCard
            as="li"
            key={player.id}
            colour={player.colour === "violet" ? "white" : player.colour}
            shadow="sm"
            padded={false}
            tiltDegrees={tiltFor(index)}
            className={styles.speaker}
          >
            <span className={styles.speakerNumber}>{index + 1}</span>
            <span className={styles.playerName}>{player.name}</span>
          </StickerCard>
        ))}
      </ol>
      <div className={styles.spacer} />
      <Button variant="accent" size="hero" fullWidth onClick={onNext}>
        Everyone&apos;s had a turn
      </Button>
    </>
  );
}

export function GatherScreen({ onNext }: { onNext: () => void }) {
  return (
    <>
      <div className={styles.spacer} />
      <Headline title="All answers are in">Put the phone where everyone can see it.</Headline>
      <div className={styles.spacer} />
      <Button variant="accent" size="hero" fullWidth onClick={onNext}>
        Reveal the answers
      </Button>
    </>
  );
}

interface AnswersProps {
  question: string;
  players: readonly Player[];
  answers: Readonly<Record<string, string>>;
}

export function AnswersBoard({ question, players, answers }: AnswersProps) {
  return (
    <>
      <StickerCard hero shadow="lg" colour="paper" className={styles.questionCard}>
        <Badge colour="yellow" className={styles.cardBadge}>
          The real question
        </Badge>
        <h1 className={styles.question}>{question}</h1>
        <p className={styles.cardNote}>One answer was for a different question. Which one?</p>
      </StickerCard>
      <ul className={styles.grid}>
        {players.map((player, index) => {
          const answer = answers[player.id] ?? "";
          const isShort = answer.length <= 4;
          return (
            <StickerCard
              as="li"
              key={player.id}
              colour={player.colour === "violet" ? "white" : player.colour}
              shadow="sm"
              padded={false}
              tiltDegrees={tiltFor(index)}
              className={cx(styles.answer, !isShort && styles.longAnswer)}
            >
              <span className={styles.playerName}>{player.name}</span>
              <span className={styles.answerText}>{answer}</span>
            </StickerCard>
          );
        })}
      </ul>
    </>
  );
}

interface DiscussScreenProps {
  clock: DiscussionClock;
  answersBoard: ReactNode;
  onClock: (clock: DiscussionClock) => void;
  onTimeUp: () => void;
  onVote: () => void;
}

export function DiscussScreen({ clock, answersBoard, onClock, onTimeUp, onVote }: DiscussScreenProps) {
  return (
    <>
      {answersBoard ?? <Headline title="Who's faking it?">Whose clue was a bit too vague? Make your case.</Headline>}
      <DiscussionTimer clock={clock} onChange={onClock} onTimeUp={onTimeUp} />
      <div className={styles.spacer} />
      <Button variant="accent" size="hero" fullWidth onClick={onVote}>
        Vote out the Imposter
      </Button>
    </>
  );
}

export function VoteScreen({
  players,
  onVote,
  onBack,
}: {
  players: readonly Player[];
  onVote: (playerId: string | null) => void;
  onBack: () => void;
}) {
  return (
    <>
      <Headline title="Point on three">Everyone points at once. Tap whoever gets the most votes.</Headline>
      <VotePicker
        candidates={players}
        noneLabel="It's a tie"
        confirmLabel={(name) => `Vote out ${name}`}
        confirmVariant="accent"
        onConfirm={onVote}
      />
      <Button variant="ghost" fullWidth onClick={onBack}>
        Back to the discussion
      </Button>
    </>
  );
}

export function GuessScreen({ imposterName, onGuess }: { imposterName: string; onGuess: (right: boolean) => void }) {
  return (
    <>
      <div className={styles.spacer} />
      <Headline title={`Caught, ${imposterName}!`}>
        One last chance for a bonus point. Say out loud what you think the word was.
      </Headline>
      <div className={styles.spacer} />
      <Button
        variant="accent"
        size="hero"
        fullWidth
        onClick={() => {
          onGuess(true);
        }}
      >
        They got the word
      </Button>
      <Button
        variant="secondary"
        size="hero"
        fullWidth
        onClick={() => {
          onGuess(false);
        }}
      >
        Wrong guess
      </Button>
    </>
  );
}
