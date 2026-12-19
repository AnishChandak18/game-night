import type { Player } from "../../../core/players.ts";
import { Button } from "../../../ui/Button.tsx";
import { VotePicker } from "../../../ui/VotePicker.tsx";
import { closingLine, openingLines, roleNames } from "../narration.ts";
import type { NightRole } from "../rules.ts";
import styles from "./Mafia.module.css";
import { Headline } from "./TableFrame.tsx";

export function DuskScreen({ nightNumber, canSpeak, onStart }: { nightNumber: number; canSpeak: boolean; onStart: () => void }) {
  return (
    <>
      <div className={styles.spacer} />
      <Headline eyebrow={`Night ${nightNumber}`} title="Night is falling">
        {canSpeak
          ? "Put the phone in the middle, where everyone can reach it, and turn the volume up. Close your eyes when the app tells you to."
          : "Give the phone to the person reading aloud. Everyone else, get ready to close your eyes."}
      </Headline>
      <div className={styles.spacer} />
      <Button size="hero" fullWidth onClick={onStart}>
        Start the night
      </Button>
    </>
  );
}

export function PausedNightScreen({ canSpeak, onResume }: { canSpeak: boolean; onResume: () => void }) {
  return (
    <>
      <div className={styles.spacer} />
      <Headline title="The night was paused">
        {canSpeak
          ? "Nothing is lost. Put the phone back in the middle and the app will call the next person."
          : "Nothing is lost. Give the phone back to the person reading aloud."}
      </Headline>
      <div className={styles.spacer} />
      <Button size="hero" fullWidth onClick={onResume}>
        Continue the night
      </Button>
    </>
  );
}

interface AsleepScreenProps {
  closingRole: NightRole | null;
  nextRole: NightRole | null;
  canSpeak: boolean;
  onNext: () => void;
}

export function AsleepScreen({ closingRole, nextRole, canSpeak, onNext }: AsleepScreenProps) {
  if (canSpeak) {
    return (
      <>
        <div className={styles.spacer} />
        <Headline title="Eyes closed">{closingLine(closingRole)}</Headline>
        <div className={styles.spacer} />
      </>
    );
  }
  return (
    <>
      <div className={styles.spacer} />
      <div className={styles.headline}>
        <div className={styles.eyebrow}>Read this aloud</div>
        <p className={styles.script}>{closingLine(closingRole)}</p>
        <p className={styles.script}>{nextRole ? openingLines[nextRole] : "Everyone, open your eyes."}</p>
      </div>
      <div className={styles.spacer} />
      <Button size="hero" fullWidth onClick={onNext}>
        {nextRole ? `Hand the phone to the ${roleNames[nextRole]}` : "Show what happened"}
      </Button>
    </>
  );
}

const choices: Record<NightRole, { title: string; hint: string; confirm: (name: string) => string; refusal: (name: string) => string }> = {
  mafia: {
    title: "Who goes tonight?",
    hint: "Agree without a word, then put the phone back.",
    confirm: (name) => `Take out ${name}`,
    refusal: (name) => `${name} is on your side. Pick someone else.`,
  },
  doctor: {
    title: "Who will you protect?",
    hint: "You can pick yourself, but not the same person two nights running.",
    confirm: (name) => `Protect ${name}`,
    refusal: (name) => `You protected ${name} last night. Pick someone else.`,
  },
  detective: {
    title: "Who will you check?",
    hint: "You'll see straight away if they're Mafia.",
    confirm: (name) => `Check ${name}`,
    refusal: () => "That's you. Check someone else.",
  },
};

export function ChooseScreen({
  role,
  living,
  pickableIds,
  onPick,
}: {
  role: NightRole;
  living: readonly Player[];
  pickableIds: readonly string[];
  onPick: (playerId: string) => void;
}) {
  const choice = choices[role];
  return (
    <>
      <Headline eyebrow={roleNames[role]} title={choice.title}>
        {choice.hint}
      </Headline>
      <VotePicker
        dark
        label={choice.title}
        candidates={living}
        // Leaving these names out would give the role away to anyone who glanced at the screen.
        refusal={({ id, name }) => (pickableIds.includes(id) ? null : choice.refusal(name))}
        confirmLabel={choice.confirm}
        onConfirm={(playerId) => {
          if (playerId) onPick(playerId);
        }}
      />
    </>
  );
}

export function CheckedScreen({ name, isMafia, onDone }: { name: string; isMafia: boolean; onDone: () => void }) {
  return (
    <>
      <div className={styles.spacer} />
      <Headline eyebrow="Only for the Detective" title={isMafia ? `${name} is Mafia` : `${name} is not Mafia`}>
        Keep a straight face. Put the phone back and close your eyes.
      </Headline>
      <div className={styles.spacer} />
      <Button size="hero" fullWidth onClick={onDone}>
        Got it
      </Button>
    </>
  );
}
