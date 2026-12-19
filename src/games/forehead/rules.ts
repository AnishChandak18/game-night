export const timerChoices = [30, 60, 90, 120] as const;
export type TimerSeconds = (typeof timerChoices)[number];

export const COUNTDOWN_FROM = 3;
export const COUNTDOWN_STEP_MS = 900;
export const ANSWER_LOCKOUT_MS = 550;
export const TIME_UP_HOLD_MS = 1400;
export const WARNING_SECONDS = 5;
