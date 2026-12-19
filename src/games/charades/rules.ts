export type TeamIndex = 0 | 1;
export type Teams = [string[], string[]];
export type Scores = [number, number];

export const teamLooks = [
  { name: "Team Yellow", colour: "yellow" },
  { name: "Team Pink", colour: "pink" },
] as const;

export const MIN_TEAM_SIZE = 2;
export const TARGET_POINTS = 10;
export const WARNING_SECONDS = 5;
export const WIN_POINTS = 2;
export const DRAW_POINTS = 1;

export const turnChoices = [60, 120, 180] as const;
export type TurnSeconds = (typeof turnChoices)[number];

export const endingChoices = [
  { value: "three", label: "3 turns each", turnsEach: 3 },
  { value: "five", label: "5 turns each", turnsEach: 5 },
  { value: "target", label: `First to ${String(TARGET_POINTS)}`, turnsEach: null },
] as const;
export type Ending = (typeof endingChoices)[number]["value"];

export function otherTeam(team: TeamIndex): TeamIndex {
  return team === 0 ? 1 : 0;
}

export function wordCount(title: string): number {
  return title.trim().split(/\s+/).length;
}

export function splitTeams(playerIds: readonly string[], teamById: Readonly<Record<string, TeamIndex>>): Teams {
  const teams: Teams = [[], []];
  for (const id of playerIds) {
    const team = teamById[id];
    if (team !== undefined) teams[team].push(id);
  }
  for (const id of playerIds) {
    if (teamById[id] === undefined) teams[teams[1].length < teams[0].length ? 1 : 0].push(id);
  }
  return teams;
}

export function teamLookup(teams: Teams): Record<string, TeamIndex> {
  return Object.fromEntries(teams.flatMap((ids, team) => ids.map((id) => [id, team as TeamIndex])));
}

// Both teams always get the same number of turns, so the team that starts has no advantage.
export function isGameOver(ending: Ending, turnsPlayed: number, scores: Scores): boolean {
  if (turnsPlayed === 0 || turnsPlayed % 2 !== 0) return false;
  const turnsEach = endingChoices.find((choice) => choice.value === ending)?.turnsEach ?? null;
  return turnsEach === null ? Math.max(...scores) >= TARGET_POINTS : turnsPlayed >= turnsEach * 2;
}

export function winningTeam(scores: Scores): TeamIndex | null {
  if (scores[0] === scores[1]) return null;
  return scores[0] > scores[1] ? 0 : 1;
}

export function gamePoints(teams: Teams, scores: Scores): Record<string, number> {
  const winner = winningTeam(scores);
  return Object.fromEntries(
    teams.flatMap((ids, team) =>
      ids.map((id) => [id, winner === null ? DRAW_POINTS : team === winner ? WIN_POINTS : 0]),
    ),
  );
}
