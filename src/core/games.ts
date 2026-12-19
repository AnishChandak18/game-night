import type { SurfaceColour } from "../ui/colours.ts";

export type GameId = "forehead" | "mafia" | "imposter" | "charades" | "antakshari";

export type GameAvailability = "playable" | "soon" | "afterLaunch";

export interface GameInfo {
  id: GameId;
  name: string;
  colour: SurfaceColour;
  playersLabel: string;
  lengthLabel: string;
  tagline: string;
  availability: GameAvailability;
  minPlayers: number;
  maxPlayers: number;
}

export const games: Record<GameId, GameInfo> = {
  forehead: {
    id: "forehead",
    name: "Forehead",
    colour: "yellow",
    playersLabel: "2+",
    lengthLabel: "1 min rounds",
    tagline: "Phone on your forehead. Everyone else yells clues.",
    availability: "playable",
    minPlayers: 2,
    maxPlayers: 30,
  },
  mafia: {
    id: "mafia",
    name: "Mafia",
    colour: "red",
    playersLabel: "6–12 players",
    lengthLabel: "30 min",
    tagline: "The app narrates. One of you lies all night.",
    availability: "playable",
    minPlayers: 6,
    maxPlayers: 12,
  },
  imposter: {
    id: "imposter",
    name: "Imposter",
    colour: "violet",
    playersLabel: "3–10",
    lengthLabel: "5 min",
    tagline: "Everyone knows the word except one of you.",
    availability: "playable",
    minPlayers: 3,
    maxPlayers: 10,
  },
  charades: {
    id: "charades",
    name: "Dumb Charades",
    colour: "teal",
    playersLabel: "2 teams",
    lengthLabel: "15 min",
    tagline: "Act it out. No talking.",
    availability: "playable",
    minPlayers: 4,
    maxPlayers: 30,
  },
  antakshari: {
    id: "antakshari",
    name: "Antakshari",
    colour: "pink",
    playersLabel: "2 teams",
    lengthLabel: "Coming after launch",
    tagline: "Sing from the last letter.",
    availability: "afterLaunch",
    minPlayers: 4,
    maxPlayers: 30,
  },
};
