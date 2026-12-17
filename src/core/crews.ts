import { MAX_PLAYER_NAME_LENGTH, nextPlayerColour, validateName, type NameError, type Player } from "./players.ts";

export interface Crew {
  id: string;
  name: string;
  players: Player[];
  createdAt: number;
  updatedAt: number;
}

export const MAX_CREW_NAME_LENGTH = 24;
export const DEFAULT_CREW_NAME = "My crew";

export type CrewResult = { ok: true; crew: Crew } | { ok: false; error: NameError };

function otherNames(items: readonly { id: string; name: string }[], exceptId?: string): string[] {
  return items.filter((item) => item.id !== exceptId).map((item) => item.name);
}

export function validateCrewName(raw: string, crews: readonly Crew[], exceptId?: string) {
  return validateName(raw, otherNames(crews, exceptId), MAX_CREW_NAME_LENGTH);
}

export function createCrew(raw: string, crews: readonly Crew[], id: string, now: number): CrewResult {
  const result = validateCrewName(raw, crews);
  if (!result.ok) return result;
  return { ok: true, crew: { id, name: result.name, players: [], createdAt: now, updatedAt: now } };
}

export function renameCrew(crew: Crew, raw: string, crews: readonly Crew[], now: number): CrewResult {
  const result = validateCrewName(raw, crews, crew.id);
  if (!result.ok) return result;
  return { ok: true, crew: { ...crew, name: result.name, updatedAt: now } };
}

export function addPlayer(crew: Crew, raw: string, playerId: string, now: number): CrewResult {
  const result = validateName(raw, otherNames(crew.players), MAX_PLAYER_NAME_LENGTH);
  if (!result.ok) return result;
  const player: Player = { id: playerId, name: result.name, colour: nextPlayerColour(crew.players) };
  return { ok: true, crew: { ...crew, players: [...crew.players, player], updatedAt: now } };
}

export function renamePlayer(crew: Crew, playerId: string, raw: string, now: number): CrewResult {
  const result = validateName(raw, otherNames(crew.players, playerId), MAX_PLAYER_NAME_LENGTH);
  if (!result.ok) return result;
  return {
    ok: true,
    crew: {
      ...crew,
      players: crew.players.map((player) => (player.id === playerId ? { ...player, name: result.name } : player)),
      updatedAt: now,
    },
  };
}

export function removePlayer(crew: Crew, playerId: string, now: number): Crew {
  return { ...crew, players: crew.players.filter((player) => player.id !== playerId), updatedAt: now };
}

export const nameErrorMessages: Record<NameError, string> = {
  empty: "Type a name first.",
  tooLong: "That name is too long.",
  duplicate: "That name is already taken.",
};
