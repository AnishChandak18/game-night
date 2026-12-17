import { playerColours, type PlayerColour } from "../ui/colours.ts";

export interface Player {
  id: string;
  name: string;
  colour: PlayerColour;
}

export const MAX_PLAYER_NAME_LENGTH = 20;

export type NameError = "empty" | "tooLong" | "duplicate";

export function normaliseName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function validateName(
  raw: string,
  existingNames: readonly string[],
  maxLength: number,
): { ok: true; name: string } | { ok: false; error: NameError } {
  const name = normaliseName(raw);
  if (!name) return { ok: false, error: "empty" };
  if (Array.from(name).length > maxLength) return { ok: false, error: "tooLong" };
  const lowerName = name.toLocaleLowerCase();
  if (existingNames.some((existing) => existing.toLocaleLowerCase() === lowerName)) {
    return { ok: false, error: "duplicate" };
  }
  return { ok: true, name };
}

export function nextPlayerColour(players: readonly Player[]): PlayerColour {
  const counts = new Map<PlayerColour, number>(playerColours.map((colour) => [colour, 0]));
  for (const player of players) counts.set(player.colour, (counts.get(player.colour) ?? 0) + 1);
  const fewest = Math.min(...counts.values());
  const lastColour = players.at(-1)?.colour;
  const lastIndex = lastColour ? playerColours.indexOf(lastColour) : -1;
  for (let offset = 1; offset <= playerColours.length; offset += 1) {
    const candidate = playerColours[(lastIndex + offset) % playerColours.length];
    if (candidate && counts.get(candidate) === fewest) return candidate;
  }
  return playerColours[0];
}
