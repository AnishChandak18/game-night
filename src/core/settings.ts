export interface Settings {
  activeCrewId: string | null;
  soundOn: boolean;
  vibrationOn: boolean;
  installHintDismissed: boolean;
}

export const defaultSettings: Settings = {
  activeCrewId: null,
  soundOn: true,
  vibrationOn: true,
  installHintDismissed: false,
};
