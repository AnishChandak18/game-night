export interface Settings {
  activeCrewId: string | null;
  soundOn: boolean;
  vibrationOn: boolean;
}

export const defaultSettings: Settings = {
  activeCrewId: null,
  soundOn: true,
  vibrationOn: true,
};
