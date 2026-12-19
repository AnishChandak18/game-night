import type { ReactNode } from "react";
import type { SurfaceColour } from "./colours.ts";
import { PassScreen } from "./PassScreen.tsx";
import type { TilePerson } from "./PlayerTile.tsx";

interface PassRoundProps<Person extends TilePerson> {
  players: readonly Person[];
  index: number;
  gameName: string;
  accent: SurfaceColour;
  doneLabel?: string;
  lastDoneLabel?: string;
  headerAction?: ReactNode;
  secondaryAction?: ReactNode;
  renderSecret: (player: Person) => ReactNode;
  onDone: () => void;
}

export function PassRound<Person extends TilePerson>({
  players,
  index,
  gameName,
  accent,
  doneLabel = "Done, pass it on",
  lastDoneLabel = doneLabel,
  headerAction,
  secondaryAction,
  renderSecret,
  onDone,
}: PassRoundProps<Person>) {
  const player = players[index];
  if (!player) return null;
  const isLast = index === players.length - 1;
  // The key remounts the screen for each player, so it always starts sealed.
  return (
    <PassScreen
      key={player.id}
      playerName={player.name}
      gameName={gameName}
      accent={accent}
      progressLabel={`${index} of ${players.length} seen`}
      doneLabel={isLast ? lastDoneLabel : doneLabel}
      headerAction={headerAction}
      secondaryAction={secondaryAction}
      onDone={onDone}
    >
      {renderSecret(player)}
    </PassScreen>
  );
}
