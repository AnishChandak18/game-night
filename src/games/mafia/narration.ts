import type { MafiaState } from "./machine.ts";
import { winnerOf } from "./machine.ts";
import type { NightRole, Role, Side } from "./rules.ts";

export const roleNames: Record<Role, string> = {
  mafia: "Mafia",
  doctor: "Doctor",
  detective: "Detective",
  villager: "Villager",
};

const roleWithArticle: Record<Role, string> = {
  mafia: "one of the Mafia",
  doctor: "the Doctor",
  detective: "the Detective",
  villager: "a Villager",
};

export const openingLines: Record<NightRole, string> = {
  mafia: "Mafia, open your eyes. Take the phone and silently choose who to take out.",
  doctor: "Doctor, open your eyes. Take the phone and choose who to protect.",
  detective: "Detective, open your eyes. Take the phone and choose who to check.",
};

export const winLines: Record<Side, string> = {
  village: "The last of the Mafia is gone. The village wins.",
  mafia: "The Mafia have taken over. The Mafia win.",
};

export function closingLine(role: NightRole | null): string {
  return role ? `${roleNames[role]}, put the phone back and close your eyes.` : "Everyone, close your eyes.";
}

export function leavingLine(state: MafiaState, nameOf: (id: string) => string): string {
  const { lastOutId: outId, phase } = state;
  if (!outId) return phase === "dawn" ? "Everyone made it through the night." : "No one leaves today.";
  const role = roleWithArticle[state.roleById[outId] ?? "villager"];
  const how = state.hadToGo ? "had to go" : phase === "dawn" ? "was taken out in the night" : "was voted out";
  return `${nameOf(outId)} ${how}. ${nameOf(outId)} was ${role}.`;
}

export interface Cue {
  text: string;
  thenWake: boolean;
}

export function cueFor(state: MafiaState, nameOf: (id: string) => string): Cue | null {
  switch (state.phase) {
    case "night":
      if (state.night?.stage === "asleep") return { text: closingLine(state.night.closingRole), thenWake: true };
      if (state.night?.stage === "awake" && state.night.step) {
        return { text: openingLines[state.night.step], thenWake: false };
      }
      if (state.night?.stage === "recalled") return { text: "Detective, open your eyes and take the phone.", thenWake: false };
      return null;
    case "dawn":
      return { text: `Everyone, open your eyes. ${leavingLine(state, nameOf)}`, thenWake: false };
    case "verdict":
      return { text: leavingLine(state, nameOf), thenWake: false };
    case "over": {
      const winner = winnerOf(state);
      return winner ? { text: winLines[winner], thenWake: false } : null;
    }
    default:
      return null;
  }
}
