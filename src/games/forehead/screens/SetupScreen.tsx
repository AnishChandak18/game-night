import type { Crew } from "../../../core/crews.ts";
import type { PlayerStats } from "../../../core/stats.ts";
import { decks } from "../../../decks/index.ts";
import { difficultyChoices } from "../../../decks/wordPool.ts";
import { HowToPlay } from "../../../howToPlay/HowToPlay.tsx";
import { Avatar } from "../../../ui/Avatar.tsx";
import { Button, ButtonLink } from "../../../ui/Button.tsx";
import { ChipGroup } from "../../../ui/Chip.tsx";
import { IconLink } from "../../../ui/IconButton.tsx";
import type { ForeheadConfig } from "../machine.ts";
import { timerChoices } from "../rules.ts";
import styles from "./Forehead.module.css";

interface SetupScreenProps {
  crew: Crew | null;
  config: ForeheadConfig;
  statsByPlayer: ReadonlyMap<string, PlayerStats>;
  onConfigure: (changes: Partial<ForeheadConfig>) => void;
  onStart: () => void;
}

export function SetupScreen({ crew, config, statsByPlayer, onConfigure, onStart }: SetupScreenProps) {
  const players = crew?.players ?? [];
  const guesser = players.find((player) => player.id === config.guesserId);
  const scored = players
    .map((player) => ({ player, points: statsByPlayer.get(player.id)?.pointsByGame.forehead ?? 0 }))
    .filter((entry) => entry.points > 0)
    .sort((a, b) => b.points - a.points);

  return (
    <main className={styles.portrait}>
      <header className={styles.header}>
        <IconLink to="/" icon="back" label="Back to home" />
        <h1 className={styles.title}>Forehead</h1>
        <HowToPlay gameId="forehead" />
      </header>

      {players.length === 0 ? (
        <>
          <p className={styles.notice}>Add who&apos;s playing first. Everyone takes a turn as the guesser.</p>
          <div className={styles.spacer} />
          <ButtonLink to="/crew" size="hero" fullWidth trailingIcon="arrowRight">
            Add players
          </ButtonLink>
        </>
      ) : (
        <>
          <div className={styles.fieldLabel}>Guesser</div>
          <ChipGroup
            label="Guesser"
            scroll
            value={guesser?.id ?? ""}
            options={players.map((player) => ({ value: player.id, label: player.name }))}
            onChange={(guesserId) => {
              onConfigure({ guesserId });
            }}
          />

          <div className={styles.fieldLabel}>Category</div>
          <ChipGroup
            label="Category"
            value={config.deckId}
            options={decks.map((deck) => ({ value: deck.id, label: deck.label }))}
            onChange={(deckId) => {
              onConfigure({ deckId });
            }}
          />

          <div className={styles.fieldLabel}>Difficulty</div>
          <ChipGroup
            label="Difficulty"
            value={config.difficulty}
            options={difficultyChoices}
            onChange={(difficulty) => {
              onConfigure({ difficulty });
            }}
          />

          <div className={styles.fieldLabel}>Timer</div>
          <ChipGroup
            label="Timer"
            value={config.seconds}
            options={timerChoices.map((seconds) => ({ value: seconds, label: `${seconds}s` }))}
            onChange={(seconds) => {
              onConfigure({ seconds });
            }}
          />

          {scored.length > 0 && (
            <>
              <div className={styles.fieldLabel}>Forehead scores</div>
              <ul className={styles.scores}>
                {scored.map(({ player, points }) => (
                  <li key={player.id} className={styles.scoreItem}>
                    <Avatar name={player.name} colour={player.colour} decorative />
                    {player.name} · {points}
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className={styles.spacer} />
          <Button size="hero" fullWidth trailingIcon="arrowRight" disabled={!guesser} onClick={onStart}>
            {guesser ? `Start round for ${guesser.name}` : "Pick a guesser"}
          </Button>
        </>
      )}
    </main>
  );
}
