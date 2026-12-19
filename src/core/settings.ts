import type { GameId } from "./games.ts";

export interface Settings {
  activeCrewId: string | null;
  soundOn: boolean;
  vibrationOn: boolean;
  installHintDismissed: boolean;
  howToPlaySeen: readonly GameId[];
}

export const defaultSettings: Settings = {
  activeCrewId: null,
  soundOn: true,
  vibrationOn: true,
  installHintDismissed: false,
  howToPlaySeen: [],
};
