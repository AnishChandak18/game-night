export const roles = ["mafia", "doctor", "detective", "villager"] as const;
export type Role = (typeof roles)[number];
export type NightRole = Exclude<Role, "villager">;
export type Side = "mafia" | "village";

export const nightOrder: readonly NightRole[] = ["mafia", "doctor", "detective"];

export const discussionChoices = [120, 180, 300] as const;
export type DiscussionSeconds = (typeof discussionChoices)[number];

export const WINNING_SIDE_POINTS = 2;

export interface RoleChoices {
  mafiaCount: number | null;
  withDoctor: boolean;
  withDetective: boolean;
}

export type RoleMix = Record<Role, number>;

export function suggestedMafiaCount(playerCount: number): number {
  if (playerCount >= 10) return 3;
  return playerCount >= 7 ? 2 : 1;
}

export function maxMafiaCount(playerCount: number): number {
  return Math.max(1, Math.floor((playerCount - 1) / 2));
}

export function roleMix(playerCount: number, choices: RoleChoices): RoleMix {
  const wanted = choices.mafiaCount ?? suggestedMafiaCount(playerCount);
  const mafia = Math.min(Math.max(1, wanted), maxMafiaCount(playerCount));
  const doctor = choices.withDoctor ? 1 : 0;
  const detective = choices.withDetective ? 1 : 0;
  return { mafia, doctor, detective, villager: Math.max(0, playerCount - mafia - doctor - detective) };
}

export function sideOf(role: Role): Side {
  return role === "mafia" ? "mafia" : "village";
}

export function winnerAmong(livingRoles: readonly Role[]): Side | null {
  const mafia = livingRoles.filter((role) => role === "mafia").length;
  if (mafia === 0) return "village";
  return mafia >= livingRoles.length - mafia ? "mafia" : null;
}

export function gamePoints(roleById: Readonly<Record<string, Role>>, winner: Side): Record<string, number> {
  return Object.fromEntries(
    Object.entries(roleById).map(([id, role]) => [id, sideOf(role) === winner ? WINNING_SIDE_POINTS : 0]),
  );
}
