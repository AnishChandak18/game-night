import type { Crew } from "../../../core/crews.ts";
import { games } from "../../../core/games.ts";
import { playersIn, seatingProblem } from "../../../core/seating.ts";
import { decks } from "../../../decks/index.ts";
import { difficultyChoices } from "../../../decks/wordPool.ts";
import { HowToPlay } from "../../../howToPlay/HowToPlay.tsx";
import { Button, ButtonLink } from "../../../ui/Button.tsx";
import { ChipGroup } from "../../../ui/Chip.tsx";
import { PlayerPicker } from "../../../ui/PlayerPicker.tsx";
import { SetupField, SetupLayout } from "../../../ui/SetupLayout.tsx";
import type { ImposterAction, ImposterConfig } from "../machine.ts";
import { discussionChoices, modeChoices, type ImposterMode } from "../rules.ts";

interface SetupScreenProps {
  crew: Crew | null;
  config: ImposterConfig;
  dispatch: (action: ImposterAction) => void;
  onStart: (playerIds: string[]) => void;
}

const game = games.imposter;

const modeHints: Record<ImposterMode, string> = {
  words: "Everyone sees the same word except the Imposter. Give one-word clues, then vote.",
  questions: "Everyone answers in secret. The Imposter gets a slightly different question and isn't told.",
};

export function SetupScreen({ crew, config, dispatch, onStart }: SetupScreenProps) {
  const players = crew?.players ?? [];
  const playing = playersIn(players, config.sittingOutIds);
  const problem = seatingProblem(game, playing.length);
  const crewTooSmall = players.length < game.minPlayers;

  const footer = crewTooSmall ? (
    <ButtonLink to="/crew" size="hero" fullWidth trailingIcon="arrowRight">
      Add players
    </ButtonLink>
  ) : (
    <Button
      size="hero"
      fullWidth
      trailingIcon="arrowRight"
      disabled={problem !== null}
      onClick={() => {
        onStart(playing.map((player) => player.id));
      }}
    >
      Start
    </Button>
  );

  return (
    <SetupLayout title={game.name} headerAction={<HowToPlay gameId="imposter" />} footer={footer}>
      <SetupField label="Mode" hint={modeHints[config.mode]}>
        <ChipGroup
          label="Mode"
          value={config.mode}
          options={modeChoices}
          onChange={(mode) => {
            dispatch({ type: "configure", changes: { mode } });
          }}
        />
      </SetupField>

      {config.mode === "words" && (
        <>
          <SetupField label="Category">
            <ChipGroup
              label="Category"
              value={config.deckId}
              options={decks.map((deck) => ({ value: deck.id, label: deck.label }))}
              onChange={(deckId) => {
                dispatch({ type: "configure", changes: { deckId } });
              }}
            />
          </SetupField>
          <SetupField label="Difficulty">
            <ChipGroup
              label="Difficulty"
              value={config.difficulty}
              options={difficultyChoices}
              onChange={(difficulty) => {
                dispatch({ type: "configure", changes: { difficulty } });
              }}
            />
          </SetupField>
        </>
      )}

      <SetupField label="Time to argue">
        <ChipGroup
          label="Time to argue"
          value={config.seconds}
          options={discussionChoices.map((seconds) => ({ value: seconds, label: `${seconds / 60} min` }))}
          onChange={(seconds) => {
            dispatch({ type: "configure", changes: { seconds } });
          }}
        />
      </SetupField>

      <SetupField label="Who's playing">
        <PlayerPicker
          players={players}
          sittingOutIds={config.sittingOutIds}
          problem={problem}
          onToggle={(playerId) => {
            dispatch({ type: "toggleSeat", playerId });
          }}
        />
      </SetupField>
    </SetupLayout>
  );
}
