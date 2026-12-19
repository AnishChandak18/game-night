import type { Crew } from "../../../core/crews.ts";
import { games } from "../../../core/games.ts";
import { playersIn, seatingProblem } from "../../../core/seating.ts";
import { HowToPlay } from "../../../howToPlay/HowToPlay.tsx";
import { Button, ButtonLink } from "../../../ui/Button.tsx";
import { ChipGroup } from "../../../ui/Chip.tsx";
import { PlayerPicker } from "../../../ui/PlayerPicker.tsx";
import { SetupField, SetupLayout } from "../../../ui/SetupLayout.tsx";
import { Switch } from "../../../ui/Switch.tsx";
import type { MafiaAction, MafiaConfig } from "../machine.ts";
import { discussionChoices, maxMafiaCount, roleMix, suggestedMafiaCount } from "../rules.ts";
import styles from "./Mafia.module.css";

interface SetupScreenProps {
  crew: Crew | null;
  config: MafiaConfig;
  narratorNotice: string | null;
  dispatch: (action: MafiaAction) => void;
  onStart: (playerIds: string[]) => void;
}

const game = games.mafia;

export function SetupScreen({ crew, config, narratorNotice, dispatch, onStart }: SetupScreenProps) {
  const players = crew?.players ?? [];
  const playing = playersIn(players, config.sittingOutIds);
  const problem = seatingProblem(game, playing.length);
  const mixSize = Math.min(Math.max(playing.length, game.minPlayers), game.maxPlayers);
  const mix = roleMix(mixSize, config);
  const suggested = suggestedMafiaCount(mixSize);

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
        disabled={problem !== null}
        onClick={() => {
          onStart(playing.map((player) => player.id));
        }}
      >
        Deal the roles
      </Button>
    );

  return (
    <SetupLayout title={game.name} headerAction={<HowToPlay gameId="mafia" />} footer={footer}>
      {narratorNotice && <p className={styles.notice}>{narratorNotice}</p>}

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

      <SetupField
        label="How many Mafia"
        hint={`Suggested for ${mixSize} players: ${suggested}. Everyone else: ${mix.villager} plain Villagers.`}
      >
        <ChipGroup
          label="How many Mafia"
          value={mix.mafia}
          options={Array.from({ length: maxMafiaCount(mixSize) }, (_, index) => ({
            value: index + 1,
            label: String(index + 1),
          }))}
          onChange={(count) => {
            dispatch({ type: "configure", changes: { mafiaCount: count === suggested ? null : count } });
          }}
        />
      </SetupField>

      <SetupField label="Special roles">
        <Switch
          label="Doctor"
          hint="Protects one person each night"
          checked={config.withDoctor}
          onChange={(withDoctor) => {
            dispatch({ type: "configure", changes: { withDoctor } });
          }}
        />
        <Switch
          label="Detective"
          hint="Checks one person each night"
          checked={config.withDetective}
          onChange={(withDetective) => {
            dispatch({ type: "configure", changes: { withDetective } });
          }}
        />
      </SetupField>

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
    </SetupLayout>
  );
}
