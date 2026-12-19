import { useState } from "react";
import { useGameNight } from "../core/gameNightContext.ts";
import { games } from "../core/games.ts";
import { Button } from "../ui/Button.tsx";
import { cssColour } from "../ui/colours.ts";
import { IconButton } from "../ui/IconButton.tsx";
import { ignoreTapsBriefly } from "../ui/ignoreTaps.ts";
import { Sheet, SheetActions } from "../ui/Sheet.tsx";
import { howToPlayCards, type LaunchGameId } from "./cards.ts";
import styles from "./HowToPlay.module.css";

export function HowToPlay({ gameId }: { gameId: LaunchGameId }) {
  const { status, settings, updateSettings } = useGameNight();
  const [reopened, setReopened] = useState(false);
  const [step, setStep] = useState(0);

  const { name, colour } = games[gameId];
  const cards = howToPlayCards[gameId];
  const card = cards[step];
  const isLast = step === cards.length - 1;
  const hasSeen = settings.howToPlaySeen.includes(gameId);

  function goTo(nextStep: number) {
    ignoreTapsBriefly();
    setStep(nextStep);
  }

  function close() {
    goTo(0);
    setReopened(false);
    if (!hasSeen) updateSettings({ howToPlaySeen: [...settings.howToPlaySeen, gameId] });
  }

  return (
    <>
      <IconButton
        icon="help"
        label="How to play"
        className={styles.open}
        onClick={() => {
          setReopened(true);
        }}
      />
      <Sheet open={reopened || (status !== "loading" && !hasSeen)} title={`How to play ${name}`} onClose={close}>
        {card && (
          <div aria-live="polite" className={styles.card}>
            <div className={styles.art} style={{ background: cssColour(colour) }}>
              <card.Art />
            </div>
            <div className={styles.step}>
              {step + 1} of {cards.length}
            </div>
            <h3 className={styles.title}>{card.title}</h3>
            <p className={styles.text}>{card.text}</p>
          </div>
        )}
        <SheetActions>
          <Button
            size="hero"
            fullWidth
            trailingIcon={isLast ? undefined : "arrowRight"}
            onClick={() => {
              if (isLast) close();
              else goTo(step + 1);
            }}
          >
            {isLast ? "Got it" : "Next"}
          </Button>
          <Button
            variant="ghost"
            fullWidth
            onClick={() => {
              if (isLast) goTo(0);
              else close();
            }}
          >
            {isLast ? "Read again" : "Skip"}
          </Button>
        </SheetActions>
      </Sheet>
    </>
  );
}
