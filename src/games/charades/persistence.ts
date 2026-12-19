import { restoreClock } from "../../core/discussionClock.ts";
import { isRecord } from "../../core/isRecord.ts";
import { savedStrings } from "../../core/savedValues.ts";
import { restoreUsed } from "../../core/usedItems.ts";
import { deckById } from "../../decks/index.ts";
import { difficultyChoices } from "../../decks/wordPool.ts";
import {
  initialCharadesState,
  phases,
  type CharadesConfig,
  type CharadesState,
  type TitleResult,
  type Turn,
} from "./machine.ts";
import { endingChoices, MIN_TEAM_SIZE, turnChoices, type TeamIndex, type Teams } from "./rules.ts";

function savedTeam(value: unknown): TeamIndex | null {
  return value === 0 || value === 1 ? value : null;
}

function restoreConfig(saved: Record<string, unknown>): CharadesConfig {
  const defaults = initialCharadesState.config;
  const teamById: Record<string, TeamIndex> = {};
  if (isRecord(saved.teamById)) {
    for (const [id, value] of Object.entries(saved.teamById)) {
      const team = savedTeam(value);
      if (team !== null) teamById[id] = team;
    }
  }
  return {
    deckId: typeof saved.deckId === "string" && deckById(saved.deckId) ? saved.deckId : defaults.deckId,
    difficulty: difficultyChoices.find((choice) => choice.value === saved.difficulty)?.value ?? defaults.difficulty,
    seconds: turnChoices.find((seconds) => seconds === saved.seconds) ?? defaults.seconds,
    ending: endingChoices.find((choice) => choice.value === saved.ending)?.value ?? defaults.ending,
    sittingOutIds: savedStrings(saved.sittingOutIds),
    teamById,
  };
}

function restoreResults(saved: unknown): TitleResult[] {
  if (!Array.isArray(saved)) return [];
  return saved.filter(
    (result): result is TitleResult =>
      isRecord(result) && typeof result.title === "string" && typeof result.correct === "boolean",
  );
}

function restoreTurns(saved: unknown): Turn[] | null {
  if (!Array.isArray(saved)) return null;
  const turns = saved.flatMap((turn): Turn[] => {
    if (!isRecord(turn) || typeof turn.actorId !== "string") return [];
    const team = savedTeam(turn.team);
    return team === null ? [] : [{ team, actorId: turn.actorId, results: restoreResults(turn.results) }];
  });
  return turns.length === saved.length ? turns : null;
}

export function restoreCharadesState(saved: unknown): CharadesState {
  if (!isRecord(saved) || !isRecord(saved.config)) return initialCharadesState;
  const atSetup: CharadesState = {
    ...initialCharadesState,
    config: restoreConfig(saved.config),
    used: restoreUsed(saved.used),
  };

  const phase = phases.find((candidate) => candidate === saved.phase) ?? "setup";
  const savedTeams: unknown[] = Array.isArray(saved.teams) ? saved.teams : [];
  const teams: Teams = [savedStrings(savedTeams[0]), savedStrings(savedTeams[1])];
  const turns = restoreTurns(saved.turns);
  const actorId = teams.flat().find((id) => id === saved.actorId) ?? null;
  const title = typeof saved.title === "string" ? saved.title : null;
  const clock = restoreClock(saved.clock);

  const isPlayable =
    phase !== "setup" &&
    turns !== null &&
    teams.every((team) => team.length >= MIN_TEAM_SIZE) &&
    (phase === "over" || phase === "recap" || (actorId !== null && title !== null)) &&
    (phase !== "recap" || typeof saved.actorId === "string") &&
    (phase !== "act" || clock !== null);
  if (!isPlayable) return atSetup;

  return {
    ...atSetup,
    phase,
    startingTeam: savedTeam(saved.startingTeam) ?? 0,
    teams,
    turns,
    actorId: phase === "recap" && typeof saved.actorId === "string" ? saved.actorId : actorId,
    title,
    results: restoreResults(saved.results),
    clock,
  };
}
