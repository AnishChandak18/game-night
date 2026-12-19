import { useEffect, useState } from "react";
import { MAX_CREW_NAME_LENGTH } from "../core/crews.ts";
import { games, type GameId } from "../core/games.ts";
import { useGameNight } from "../core/gameNightContext.ts";
import { MAX_PLAYER_NAME_LENGTH } from "../core/players.ts";
import { championIds } from "../core/stats.ts";
import { describeGroup } from "../ui/names.ts";
import { unfinishedGames } from "../core/unfinishedGames.ts";
import { useUnfinishedGames } from "../core/useUnfinishedGames.ts";
import { Avatar } from "../ui/Avatar.tsx";
import { Button, ButtonLink } from "../ui/Button.tsx";
import { Chip, ChipGroup } from "../ui/Chip.tsx";
import { cssColour } from "../ui/colours.ts";
import { Crown } from "../ui/Crown.tsx";
import { cx } from "../ui/cx.ts";
import { Icon } from "../ui/Icon.tsx";
import { IconLink } from "../ui/IconButton.tsx";
import { Sheet, SheetActions } from "../ui/Sheet.tsx";
import styles from "./Crew.module.css";
import { NameForm } from "./NameForm.tsx";

type SheetState =
  | { kind: "addPlayer" }
  | { kind: "editPlayer"; playerId: string }
  | { kind: "removePlayer"; playerId: string; endsGames: GameId[] }
  | { kind: "newCrew" }
  | { kind: "editCrew" }
  | { kind: "deleteCrew" }
  | null;

export function Crew() {
  const gameNight = useGameNight();
  const { crews, activeCrew, statsByPlayer } = gameNight;
  const [sheet, setSheet] = useState<SheetState>(null);
  const closeSheet = () => {
    setSheet(null);
  };

  async function askToRemove(playerId: string) {
    const waiting = activeCrew ? await unfinishedGames(activeCrew.id).catch(() => []) : [];
    const endsGames = waiting.filter((game) => game.seatedIds.includes(playerId)).map((game) => game.gameId);
    setSheet({ kind: "removePlayer", playerId, endsGames });
  }

  const gamesWaiting = useUnfinishedGames().map(({ gameId }) => games[gameId].name);

  useEffect(() => {
    document.title = "Who's in?";
  }, []);

  const players = activeCrew?.players ?? [];
  const champions = championIds(
    players.map((player) => player.id),
    statsByPlayer,
  );
  const sheetPlayer =
    sheet && "playerId" in sheet ? players.find((player) => player.id === sheet.playerId) : undefined;

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <IconLink to="/" icon="back" label="Back to home" />
        <h1 className={styles.title}>Who&apos;s in?</h1>
      </header>

      <div className={styles.tabs}>
        {activeCrew && (
          <ChipGroup
            label="Crew"
            value={activeCrew.id}
            options={crews.map((crew) => ({ value: crew.id, label: crew.name }))}
            onChange={(crewId) => {
              if (crewId === activeCrew.id) setSheet({ kind: "editCrew" });
              else gameNight.selectCrew(crewId);
            }}
          />
        )}
        <Chip
          dashed
          aria-label="New crew"
          onClick={() => {
            setSheet({ kind: "newCrew" });
          }}
        >
          <Icon name="plus" size={18} strokeWidth={2.8} />
        </Chip>
      </div>

      <ul className={styles.grid} aria-label="Players">
        {players.map((player) => {
          const isChampion = champions.has(player.id);
          return (
            <li key={player.id}>
              <button
                type="button"
                className={styles.tile}
                style={{ background: cssColour(player.colour) }}
                aria-label={`${player.name}${isChampion ? ", champion" : ""}. Rename or remove`}
                onClick={() => {
                  setSheet({ kind: "editPlayer", playerId: player.id });
                }}
              >
                {isChampion && <Crown className={styles.crown} />}
                <Avatar name={player.name} colour="paper" size="lg" decorative />
                <span className={styles.playerName}>{player.name}</span>
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            className={cx(styles.tile, styles.addTile)}
            onClick={() => {
              setSheet({ kind: "addPlayer" });
            }}
          >
            <span className={styles.addCircle} aria-hidden="true">
              <Icon name="plus" size={26} strokeWidth={2.6} />
            </span>
            <span className={styles.playerName}>Add player</span>
          </button>
        </li>
      </ul>

      <p className={styles.hint}>
        {players.length === 0
          ? "Add everyone who's playing tonight."
          : "Tap a player to rename or remove. The crown follows the all-time champion."}
      </p>

      <div className={styles.spacer} />
      {players.length > 0 && (
        <ButtonLink to="/crew/stats" variant="secondary" fullWidth>
          Crew stats
        </ButtonLink>
      )}
      <ButtonLink to="/" size="hero" fullWidth trailingIcon="arrowRight">
        Let&apos;s play
      </ButtonLink>

      <Sheet
        open={sheet?.kind === "addPlayer"}
        title="Add a player"
        description={
          gamesWaiting.length > 0
            ? `You're in the middle of ${describeGroup(gamesWaiting, gamesWaiting.length)}. New players join from the next game.`
            : undefined
        }
        onClose={closeSheet}
      >
        <NameForm
          label="Name"
          maxLength={MAX_PLAYER_NAME_LENGTH}
          submitLabel="Add"
          keepOpenAfterSubmit
          onSubmit={gameNight.addPlayer}
          onDone={closeSheet}
        />
      </Sheet>

      <Sheet open={sheet?.kind === "editPlayer" && !!sheetPlayer} title="Rename player" onClose={closeSheet}>
        {sheetPlayer && (
          <NameForm
            key={sheetPlayer.id}
            label="Name"
            initialValue={sheetPlayer.name}
            maxLength={MAX_PLAYER_NAME_LENGTH}
            submitLabel="Save"
            onSubmit={(name) => gameNight.renamePlayer(sheetPlayer.id, name)}
            onDone={closeSheet}
            secondaryAction={{
              label: `Remove ${sheetPlayer.name}`,
              onClick: () => {
                void askToRemove(sheetPlayer.id);
              },
            }}
          />
        )}
      </Sheet>

      <Sheet
        open={sheet?.kind === "removePlayer" && !!sheetPlayer}
        title={`Remove ${sheetPlayer?.name ?? "player"}?`}
        description={
          sheet?.kind === "removePlayer" && sheet.endsGames.length > 0
            ? `They're in an unfinished game of ${sheet.endsGames.map((id) => games[id].name).join(" and ")}, and removing them ends it. Their scores go too. To play on without them, open the game, tap the cross and choose "Someone's leaving".`
            : "Their scores are removed too."
        }
        onClose={closeSheet}
      >
        <SheetActions>
          <Button
            size="hero"
            fullWidth
            onClick={() => {
              if (sheetPlayer) gameNight.removePlayer(sheetPlayer.id);
              closeSheet();
            }}
          >
            Remove
          </Button>
          <Button variant="ghost" fullWidth onClick={closeSheet}>
            Cancel
          </Button>
        </SheetActions>
      </Sheet>

      <Sheet open={sheet?.kind === "newCrew"} title="New crew" onClose={closeSheet}>
        <NameForm
          label="Crew name"
          maxLength={MAX_CREW_NAME_LENGTH}
          submitLabel="Create crew"
          onSubmit={gameNight.createCrew}
          onDone={closeSheet}
        />
      </Sheet>

      <Sheet open={sheet?.kind === "editCrew" && !!activeCrew} title="Rename crew" onClose={closeSheet}>
        {activeCrew && (
          <NameForm
            key={activeCrew.id}
            label="Crew name"
            initialValue={activeCrew.name}
            maxLength={MAX_CREW_NAME_LENGTH}
            submitLabel="Save"
            onSubmit={(name) => gameNight.renameCrew(activeCrew.id, name)}
            onDone={closeSheet}
            secondaryAction={{
              label: `Delete ${activeCrew.name}`,
              onClick: () => {
                setSheet({ kind: "deleteCrew" });
              },
            }}
          />
        )}
      </Sheet>

      <Sheet
        open={sheet?.kind === "deleteCrew" && !!activeCrew}
        title={`Delete ${activeCrew?.name ?? "crew"}?`}
        description="Its players and their scores are deleted. This can't be undone."
        onClose={closeSheet}
      >
        <SheetActions>
          <Button
            size="hero"
            fullWidth
            onClick={() => {
              if (activeCrew) gameNight.deleteCrew(activeCrew.id);
              closeSheet();
            }}
          >
            Delete crew
          </Button>
          <Button variant="ghost" fullWidth onClick={closeSheet}>
            Cancel
          </Button>
        </SheetActions>
      </Sheet>
    </main>
  );
}
