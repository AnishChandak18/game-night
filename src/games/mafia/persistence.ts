import { restoreClock } from "../../core/discussionClock.ts";
import { isRecord } from "../../core/isRecord.ts";
import type { MafiaExit } from "../../core/rounds.ts";
import { savedCount, savedStrings } from "../../core/savedValues.ts";
import { initialMafiaState, phases, type MafiaConfig, type MafiaState, type Night } from "./machine.ts";
import { discussionChoices, nightOrder, roles, type NightRole, type Role } from "./rules.ts";

function restoreConfig(saved: Record<string, unknown>): MafiaConfig {
  const defaults = initialMafiaState.config;
  return {
    mafiaCount: savedCount(saved.mafiaCount) || null,
    withDoctor: saved.withDoctor !== false,
    withDetective: saved.withDetective !== false,
    seconds: discussionChoices.find((seconds) => seconds === saved.seconds) ?? defaults.seconds,
    sittingOutIds: savedStrings(saved.sittingOutIds),
  };
}

function nightRole(value: unknown): NightRole | null {
  return nightOrder.find((role) => role === value) ?? null;
}

function restoreFirstExit(saved: unknown, outIds: readonly string[]): MafiaExit | null {
  if (!isRecord(saved)) return null;
  const playerId = outIds.find((id) => id === saved.playerId);
  if (!playerId) return null;
  if (saved.cause !== "night" && saved.cause !== "vote") return null;
  return { playerId, day: Math.max(1, savedCount(saved.day)), cause: saved.cause };
}

// Every stage comes back as "paused", so a reload never lands on somebody's secret.
function restoreNight(saved: unknown, playerIds: readonly string[]): Night | null {
  if (!isRecord(saved) || !isRecord(saved.picks)) return null;
  const picks: Night["picks"] = {};
  for (const role of nightOrder) {
    const pick = playerIds.find((id) => id === (saved.picks as Record<string, unknown>)[role]);
    if (pick) picks[role] = pick;
  }
  return { stage: "paused", step: nightRole(saved.step), closingRole: null, picks };
}

export function restoreMafiaState(saved: unknown): MafiaState {
  if (!isRecord(saved) || !isRecord(saved.config)) return initialMafiaState;
  const atSetup: MafiaState = {
    ...initialMafiaState,
    config: restoreConfig(saved.config),
    gameCount: savedCount(saved.gameCount),
  };

  const phase = phases.find((candidate) => candidate === saved.phase) ?? "setup";
  const playerIds = savedStrings(saved.playerIds);
  const roleById: Record<string, Role> = {};
  if (isRecord(saved.roleById)) {
    for (const id of playerIds) {
      const role = roles.find((candidate) => candidate === (saved.roleById as Record<string, unknown>)[id]);
      if (role) roleById[id] = role;
    }
  }
  const passIndex = savedCount(saved.passIndex);
  const night = phase === "night" ? restoreNight(saved.night, playerIds) : null;
  const clock = restoreClock(saved.clock);

  const isPlayable =
    phase !== "setup" &&
    playerIds.length > 0 &&
    Object.keys(roleById).length === playerIds.length &&
    Object.values(roleById).includes("mafia") &&
    passIndex < playerIds.length &&
    (phase !== "night" || night !== null) &&
    (phase !== "discuss" || clock !== null);
  if (!isPlayable) return atSetup;

  const outIds = savedStrings(saved.outIds).filter((id) => playerIds.includes(id));

  return {
    ...atSetup,
    phase,
    playerIds,
    roleById,
    passIndex,
    dayNumber: Math.max(1, savedCount(saved.dayNumber)),
    night,
    outIds,
    firstExit: restoreFirstExit(saved.firstExit, outIds),
    checkedIds: savedStrings(saved.checkedIds).filter((id) => playerIds.includes(id)),
    lastProtectedId: playerIds.find((id) => id === saved.lastProtectedId) ?? null,
    lastOutId: playerIds.find((id) => id === saved.lastOutId) ?? null,
    hadToGo: phase === "verdict" && saved.hadToGo === true,
    clock,
  };
}
