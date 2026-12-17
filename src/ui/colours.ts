export const colours = {
  paper: "#FFF1DC",
  ink: "#1A1023",
  red: "#E8364F",
  redText: "#B3203A",
  yellow: "#FFC23C",
  teal: "#2BB5A0",
  violet: "#8F6CFF",
  pink: "#FF8FA3",
  white: "#FFFFFF",
  mutedOnPaper: "#5A4E63",
  mutedOnInk: "#D9CBE0",
} as const;

export type ColourName = keyof typeof colours;
export type SurfaceColour = "paper" | "ink" | "red" | "yellow" | "teal" | "violet" | "pink" | "white";

export const playerColours = ["yellow", "teal", "violet", "pink"] as const satisfies readonly SurfaceColour[];
export type PlayerColour = (typeof playerColours)[number];

const cssVarNames: Record<SurfaceColour, string> = {
  paper: "--paper",
  ink: "--ink",
  red: "--red",
  yellow: "--yellow",
  teal: "--teal",
  violet: "--violet",
  pink: "--pink",
  white: "--white",
};

export function cssColour(name: SurfaceColour): string {
  return `var(${cssVarNames[name]})`;
}

// Red fails 4.5:1 with every text colour (white is best at ~4.15), so red only ever carries large bold text in white.
export function textColourOn(surface: SurfaceColour): SurfaceColour {
  if (surface === "ink") return "paper";
  if (surface === "red") return "white";
  return "ink";
}
