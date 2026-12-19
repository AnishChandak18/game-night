import type { ComponentType } from "react";
import type { RoundFacts } from "../core/rounds.ts";
import {
  CharadesActArt,
  CharadesHoldArt,
  CharadesWinArt,
  ForeheadGuessArt,
  ForeheadScoreArt,
  ForeheadTiltArt,
  ImposterScoreArt,
  ImposterVoteArt,
  ImposterWordArt,
  MafiaNightArt,
  MafiaRolesArt,
  MafiaWinArt,
} from "./CardArt.tsx";

export type LaunchGameId = RoundFacts["game"];

export interface HowToPlayCard {
  title: string;
  text: string;
  Art: ComponentType;
}

export const howToPlayCards: Record<LaunchGameId, readonly HowToPlayCard[]> = {
  forehead: [
    {
      title: "Guess the word on your head",
      text: "Everyone can see the word except you. They shout clues without saying it, and you guess.",
      Art: ForeheadGuessArt,
    },
    {
      title: "Tilt to answer",
      text: "Hold the phone sideways on your forehead. Tilt it down when you get one right, or up to pass.",
      Art: ForeheadTiltArt,
    },
    {
      title: "Beat the clock",
      text: "You get a point for every word you guess before time runs out. Then the next person has a go.",
      Art: ForeheadScoreArt,
    },
  ],
  mafia: [
    {
      title: "Find the Mafia",
      text: "Everyone gets a secret role. The village wins by voting out all the Mafia. The Mafia win once there are as many of them as everyone else.",
      Art: MafiaRolesArt,
    },
    {
      title: "Night, then day",
      text: "At night, all eyes close and each special role wakes to make a secret choice. By day, you argue it out and vote.",
      Art: MafiaNightArt,
    },
    {
      title: "Win as a side",
      text: "Everyone on the winning side gets 2 points, even if they were voted out along the way.",
      Art: MafiaWinArt,
    },
  ],
  imposter: [
    {
      title: "One of you is faking it",
      text: "Everyone gets the same word except the Imposter. In Questions mode, the Imposter gets a different question and isn't told.",
      Art: ImposterWordArt,
    },
    {
      title: "Clues, then a vote",
      text: "Take turns giving a one-word clue, or write your answer in Questions mode. Argue it out, then all point at once.",
      Art: ImposterVoteArt,
    },
    {
      title: "Catch them or pay",
      text: "Catch the Imposter and everyone else gets 1 point. If they get away, they get 2. A caught Imposter can still get 1 by guessing what you all had.",
      Art: ImposterScoreArt,
    },
  ],
  charades: [
    {
      title: "Act it, don't say it",
      text: "You play in two teams. One person acts out a title while their team tries to guess it.",
      Art: CharadesActArt,
    },
    {
      title: "Only the actor looks",
      text: "Hold to see the title, then start the clock. No talking and no pointing at things. Tap Got it or Skip for the next title.",
      Art: CharadesHoldArt,
    },
    {
      title: "Most titles wins",
      text: "Each title guessed is a point for the team. At the end, everyone on the winning team gets 2 crew points. A draw gives everyone 1.",
      Art: CharadesWinArt,
    },
  ],
};
