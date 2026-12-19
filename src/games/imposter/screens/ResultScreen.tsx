import type { Player } from "../../../core/players.ts";
import { Avatar } from "../../../ui/Avatar.tsx";
import { Button } from "../../../ui/Button.tsx";
import { StickerCard } from "../../../ui/StickerCard.tsx";
import styles from "./Imposter.module.css";
import { Headline } from "./RoundScreens.tsx";

interface ResultScreenProps {
  caught: boolean;
  imposter: Player;
  votedOut: Player | undefined;
  facts: readonly { label: string; value: string }[];
  players: readonly Player[];
  points: Readonly<Record<string, number>>;
  onNextRound: () => void;
  onChangeSettings: () => void;
}

export function ResultScreen({
  caught,
  imposter,
  votedOut,
  facts,
  players,
  points,
  onNextRound,
  onChangeSettings,
}: ResultScreenProps) {
  const scorers = players.filter((player) => (points[player.id] ?? 0) > 0);
  const voteLine = votedOut ? `You voted out ${votedOut.name}.` : "The vote was tied.";

  return (
    <>
      <Headline title={caught ? "Imposter caught!" : "The Imposter got away!"}>
        {caught ? `It was ${imposter.name} all along.` : `${voteLine} It was ${imposter.name}.`}
      </Headline>

      <StickerCard hero shadow="lg" colour="paper">
        <dl className={styles.facts}>
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </StickerCard>

      <ul className={styles.points} aria-label="Points this round">
        {scorers.map((player) => (
          <li key={player.id}>
            <Avatar name={player.name} colour={player.colour} decorative />
            {player.name} +{points[player.id]}
          </li>
        ))}
      </ul>

      <div className={styles.spacer} />
      <Button variant="accent" size="hero" fullWidth trailingIcon="arrowRight" onClick={onNextRound}>
        Next round
      </Button>
      <Button variant="ghost" fullWidth onClick={onChangeSettings}>
        Change players or settings
      </Button>
    </>
  );
}
