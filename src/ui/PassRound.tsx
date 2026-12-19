import type { ReactNode } from "react";
import type { SurfaceColour } from "./colours.ts";
import { PassScreen } from "./PassScreen.tsx";
import type { TilePerson } from "./PlayerTile.tsx";

interface PassRoundProps<Person extends TilePerson> {
  players: readonly Person[];
  index: number;
  gameName: string;
  accent: SurfaceColour;
  lastDoneLabel: string;
  renderSecret: (player: Person) => ReactNode;
  onDone: () => void;
}

export function PassRound<Person extends TilePerson>({
  players,
  index,
  gameName,
  accent,
  lastDoneLabel,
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
      {...(isLast ? { doneLabel: lastDoneLabel } : {})}
      onDone={onDone}
    >
      {renderSecret(player)}
    </PassScreen>
  );
}
