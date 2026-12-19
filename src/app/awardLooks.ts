import type { AwardId } from "../core/awards.ts";
import type { SurfaceColour } from "../ui/colours.ts";
import type { IconName } from "../ui/iconPaths.tsx";

export interface AwardLook {
  title: string;
  colour: SurfaceColour;
  icon: IconName;
}

export const awardLooks: Record<AwardId, AwardLook> = {
  fastestGuesser: { title: "Fastest Guesser", colour: "yellow", icon: "bolt" },
  bestBluffer: { title: "Best Bluffer", colour: "violet", icon: "disguise" },
  sharpestDetective: { title: "Sharpest Detective", colour: "teal", icon: "search" },
  firstToGo: { title: "First to Go", colour: "white", icon: "ghost" },
  starActor: { title: "Star Actor", colour: "pink", icon: "star" },
  greatEscape: { title: "Great Escape", colour: "ink", icon: "exit" },
};
