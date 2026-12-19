import type { GameInfo } from "./games.ts";

// Games store who sits out, not who plays, so someone added to the crew later is in by default.
export function playersIn<Person extends { id: string }>(
  players: readonly Person[],
  sittingOutIds: readonly string[],
): Person[] {
  return players.filter((player) => !sittingOutIds.includes(player.id));
}

export function seatedPlayers<Person extends { id: string }>(ids: readonly string[], crew: readonly Person[]): Person[] {
  return ids.flatMap((id) => crew.find((player) => player.id === id) ?? []);
}

export function toggleSittingOut(sittingOutIds: readonly string[], playerId: string): string[] {
  return sittingOutIds.includes(playerId)
    ? sittingOutIds.filter((id) => id !== playerId)
    : [...sittingOutIds, playerId];
}

export function seatingProblem(
  game: Pick<GameInfo, "name" | "minPlayers" | "maxPlayers">,
  playingCount: number,
): string | null {
  if (playingCount >= game.minPlayers && playingCount <= game.maxPlayers) return null;
  return `${game.name} needs ${game.minPlayers} to ${game.maxPlayers} players. You have ${playingCount}.`;
}
