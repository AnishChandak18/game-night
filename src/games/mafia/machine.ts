import { startClock, type DiscussionClock } from "../../core/discussionClock.ts";
import { seededShuffle } from "../../core/random.ts";
import type { FinishedRound, MafiaExit } from "../../core/rounds.ts";
import { toggleSittingOut } from "../../core/seating.ts";
import {
  gamePoints,
  nightOrder,
  roleMix,
  roles,
  winnerAmong,
  type DiscussionSeconds,
  type NightRole,
  type Role,
  type RoleChoices,
  type Side,
} from "./rules.ts";

export const phases = ["setup", "roles", "dusk", "night", "dawn", "discuss", "vote", "verdict", "over"] as const;
export type Phase = (typeof phases)[number];

export interface MafiaConfig extends RoleChoices {
  seconds: DiscussionSeconds;
  sittingOutIds: string[];
}

// "asleep" is the gap while eyes are closed. "recalled" is the Detective called back to a result they already had.
// A null step means every role has finished and dawn is next.
export interface Night {
  stage: "paused" | "asleep" | "awake" | "checked" | "recalled";
  step: NightRole | null;
  closingRole: NightRole | null;
  picks: Partial<Record<NightRole, string>>;
}

export interface MafiaState {
  config: MafiaConfig;
  phase: Phase;
  gameCount: number;
  playerIds: string[];
  roleById: Record<string, Role>;
  passIndex: number;
  dayNumber: number;
  night: Night | null;
  outIds: string[];
  firstExit: MafiaExit | null;
  checkedIds: string[];
  lastProtectedId: string | null;
  lastOutId: string | null;
  clock: DiscussionClock | null;
}

export type MafiaAction =
  | { type: "configure"; changes: Partial<Omit<MafiaConfig, "sittingOutIds">> }
  | { type: "toggleSeat"; playerId: string }
  | { type: "begin"; playerIds: readonly string[]; seed: number }
  | { type: "seen" }
  | { type: "startNight" }
  | { type: "resumeNight" }
  | { type: "wake" }
  | { type: "pick"; playerId: string }
  | { type: "closeCheck" }
  | { type: "continue"; now: number }
  | { type: "setClock"; clock: DiscussionClock }
  | { type: "openVote" }
  | { type: "vote"; playerId: string | null }
  | { type: "rematch"; seed: number }
  | { type: "quit" };

export const initialMafiaState: MafiaState = {
  config: { mafiaCount: null, withDoctor: true, withDetective: true, seconds: 180, sittingOutIds: [] },
  phase: "setup",
  gameCount: 0,
  playerIds: [],
  roleById: {},
  passIndex: 0,
  dayNumber: 1,
  night: null,
  outIds: [],
  firstExit: null,
  checkedIds: [],
  lastProtectedId: null,
  lastOutId: null,
  clock: null,
};

export function livingIds(state: Pick<MafiaState, "playerIds" | "outIds">): string[] {
  return state.playerIds.filter((id) => !state.outIds.includes(id));
}

export function idsWithRole(state: Pick<MafiaState, "playerIds" | "roleById">, role: Role): string[] {
  return state.playerIds.filter((id) => state.roleById[id] === role);
}

export function winnerOf(state: MafiaState): Side | null {
  return winnerAmong(livingIds(state).flatMap((id) => state.roleById[id] ?? []));
}

export function finishedGame(state: MafiaState): FinishedRound | null {
  const winner = winnerOf(state);
  if (!winner) return null;
  const mafiaIds = idsWithRole(state, "mafia");
  return {
    facts: {
      game: "mafia",
      winner,
      mafiaIds,
      outIds: state.outIds,
      firstExit: state.firstExit,
      detectiveId: idsWithRole(state, "detective")[0] ?? null,
      mafiaFound: mafiaIds.filter((id) => state.checkedIds.includes(id)).length,
    },
    points: gamePoints(state.roleById, winner),
  };
}

function takeOut(state: MafiaState, playerId: string | null, cause: MafiaExit["cause"]): MafiaState {
  if (!playerId) return { ...state, lastOutId: null };
  const isFirst = state.outIds.length === 0;
  return {
    ...state,
    lastOutId: playerId,
    outIds: [...state.outIds, playerId],
    firstExit: isFirst ? { playerId, day: state.dayNumber, cause } : state.firstExit,
  };
}

export function pickableIds(state: MafiaState, role: NightRole): string[] {
  const living = livingIds(state);
  if (role === "doctor") return living.filter((id) => id !== state.lastProtectedId);
  return living.filter((id) => state.roleById[id] !== role);
}

function rolesAwakeTonight(state: MafiaState): NightRole[] {
  const living = livingIds(state);
  return nightOrder.filter((role) => living.some((id) => state.roleById[id] === role));
}

function dealRoles(state: MafiaState, playerIds: readonly string[], seed: number): MafiaState {
  const mix = roleMix(playerIds.length, state.config);
  const cards = roles.flatMap((role) => Array.from({ length: mix[role] }, () => role));
  const shuffled = seededShuffle(cards, seed);
  return {
    ...initialMafiaState,
    config: state.config,
    phase: "roles",
    gameCount: state.gameCount + 1,
    playerIds: [...playerIds],
    roleById: Object.fromEntries(playerIds.map((id, index) => [id, shuffled[index] ?? "villager"])),
  };
}

function nextStep(state: MafiaState, night: Night): MafiaState {
  const order = rolesAwakeTonight(state);
  const step = order[night.step ? order.indexOf(night.step) + 1 : 0] ?? null;
  return { ...state, night: { ...night, stage: "asleep", closingRole: night.step, step } };
}

function toDawn(state: MafiaState, night: Night): MafiaState {
  const target = night.picks.mafia;
  const protectedId = night.picks.doctor ?? null;
  const outId = target && target !== protectedId ? target : null;
  return takeOut({ ...state, phase: "dawn", night: null, lastProtectedId: protectedId }, outId, "night");
}

export function toSetup(state: MafiaState): MafiaState {
  return { ...initialMafiaState, config: state.config, gameCount: state.gameCount };
}

export function mafiaReducer(state: MafiaState, action: MafiaAction): MafiaState {
  const { night } = state;
  switch (action.type) {
    case "configure":
      if (state.phase !== "setup") return state;
      return { ...state, config: { ...state.config, ...action.changes } };

    case "toggleSeat":
      if (state.phase !== "setup") return state;
      return {
        ...state,
        config: { ...state.config, sittingOutIds: toggleSittingOut(state.config.sittingOutIds, action.playerId) },
      };

    case "begin":
      return state.phase === "setup" ? dealRoles(state, action.playerIds, action.seed) : state;

    case "seen":
      if (state.phase !== "roles") return state;
      if (state.passIndex < state.playerIds.length - 1) return { ...state, passIndex: state.passIndex + 1 };
      return { ...state, phase: "dusk" };

    case "startNight":
      if (state.phase !== "dusk") return state;
      return nextStep({ ...state, phase: "night" }, { stage: "asleep", step: null, closingRole: null, picks: {} });

    case "resumeNight":
      if (night?.stage !== "paused") return state;
      return { ...state, night: { ...night, stage: "asleep", closingRole: null } };

    case "wake": {
      if (night?.stage !== "asleep") return state;
      if (night.step === null) return toDawn(state, night);
      // A detective who already checked someone before a reload sees that result again instead of a second pick.
      const alreadyPicked = night.picks[night.step] !== undefined;
      return { ...state, night: { ...night, stage: alreadyPicked ? "recalled" : "awake" } };
    }

    case "pick": {
      if (night?.stage !== "awake" || !night.step) return state;
      if (!pickableIds(state, night.step).includes(action.playerId)) return state;
      const picked: Night = { ...night, picks: { ...night.picks, [night.step]: action.playerId } };
      if (night.step === "detective") {
        return {
          ...state,
          checkedIds: [...state.checkedIds, action.playerId],
          night: { ...picked, stage: "checked" },
        };
      }
      return nextStep(state, picked);
    }

    case "closeCheck":
      return night?.stage === "checked" || night?.stage === "recalled" ? nextStep(state, night) : state;

    case "continue":
      if (state.phase !== "dawn" && state.phase !== "verdict") return state;
      if (winnerOf(state)) return { ...state, phase: "over" };
      if (state.phase === "verdict") {
        return { ...state, phase: "dusk", dayNumber: state.dayNumber + 1, lastOutId: null };
      }
      return { ...state, phase: "discuss", clock: startClock(state.config.seconds, action.now) };

    case "setClock":
      return state.phase === "discuss" ? { ...state, clock: action.clock } : state;

    case "openVote":
      return state.phase === "discuss" ? { ...state, phase: "vote", clock: null } : state;

    case "vote": {
      if (state.phase !== "vote") return state;
      const outId = action.playerId;
      if (outId !== null && !livingIds(state).includes(outId)) return state;
      return takeOut({ ...state, phase: "verdict" }, outId, "vote");
    }

    case "rematch":
      return state.phase === "over" ? dealRoles(state, state.playerIds, action.seed) : state;

    case "quit":
      return state.phase === "setup" ? state : toSetup(state);
  }
}
