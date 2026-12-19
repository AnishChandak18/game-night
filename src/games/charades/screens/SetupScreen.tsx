import { useEffect } from "react";
import type { Crew } from "../../../core/crews.ts";
import { games } from "../../../core/games.ts";
import { randomSeed } from "../../../core/random.ts";
import { playersIn, seatedPlayers, seatingProblem } from "../../../core/seating.ts";
import { decks } from "../../../decks/index.ts";
import { difficultyChoices } from "../../../decks/wordPool.ts";
import { HowToPlay } from "../../../howToPlay/HowToPlay.tsx";
import { Button, ButtonLink } from "../../../ui/Button.tsx";
import { ChipGroup } from "../../../ui/Chip.tsx";
import { PlayerPicker } from "../../../ui/PlayerPicker.tsx";
import { SetupField, SetupLayout } from "../../../ui/SetupLayout.tsx";
import type { CharadesAction, CharadesConfig } from "../machine.ts";
import { endingChoices, MIN_TEAM_SIZE, otherTeam, splitTeams, turnChoices, type TeamIndex, type Teams } from "../rules.ts";
import { TeamColumns } from "./TeamColumns.tsx";

interface SetupScreenProps {
  crew: Crew | null;
  config: CharadesConfig;
  dispatch: (action: CharadesAction) => void;
  onStart: (teams: Teams) => void;
}

const game = games.charades;

export function SetupScreen({ crew, config, dispatch, onStart }: SetupScreenProps) {
  const players = crew?.players ?? [];
  const playingIds = playersIn(players, config.sittingOutIds).map((player) => player.id);
  const teams = splitTeams(playingIds, config.teamById);
  const problem = seatingProblem(game, playingIds.length);
  const teamProblem = teams.some((team) => team.length < MIN_TEAM_SIZE)
    ? `Each team needs at least ${String(MIN_TEAM_SIZE)} players.`
    : null;

  const needsTeams = problem === null && playingIds.every((id) => config.teamById[id] === undefined);
  const playingKey = playingIds.join();
  useEffect(() => {
    if (needsTeams) dispatch({ type: "shuffleTeams", playerIds: playingKey.split(","), seed: randomSeed() });
  }, [needsTeams, playingKey, dispatch]);

  function move(playerId: string, from: TeamIndex) {
    const next: Teams = [teams[0].filter((id) => id !== playerId), teams[1].filter((id) => id !== playerId)];
    next[otherTeam(from)].push(playerId);
    dispatch({ type: "setTeams", teams: next });
  }

  const footer =
    players.length < game.minPlayers ? (
      <ButtonLink to="/crew" size="hero" fullWidth trailingIcon="arrowRight">
        Add players
      </ButtonLink>
    ) : (
      <Button
        size="hero"
        fullWidth
        trailingIcon="arrowRight"
        disabled={problem !== null || teamProblem !== null}
        onClick={() => {
          onStart(teams);
        }}
      >
        Start
      </Button>
    );

  return (
    <SetupLayout title={game.name} headerAction={<HowToPlay gameId="charades" />} footer={footer}>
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
      <SetupField label="Time to act">
        <ChipGroup
          label="Time to act"
          value={config.seconds}
          options={turnChoices.map((seconds) => ({ value: seconds, label: `${String(seconds / 60)} min` }))}
          onChange={(seconds) => {
            dispatch({ type: "configure", changes: { seconds } });
          }}
        />
      </SetupField>
      <SetupField label="Game ends after">
        <ChipGroup
          label="Game ends after"
          value={config.ending}
          options={endingChoices}
          onChange={(ending) => {
            dispatch({ type: "configure", changes: { ending } });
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
      {problem === null && (
        <SetupField label="Teams" hint={teamProblem ?? "Tap a name to switch teams."}>
          <TeamColumns teams={[seatedPlayers(teams[0], players), seatedPlayers(teams[1], players)]} onMove={move} />
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              dispatch({ type: "shuffleTeams", playerIds: playingIds, seed: randomSeed() });
            }}
          >
            Shuffle teams
          </Button>
        </SetupField>
      )}
    </SetupLayout>
  );
}
