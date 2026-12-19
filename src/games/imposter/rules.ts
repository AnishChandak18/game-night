export const modeChoices = [
  { value: "words", label: "Words" },
  { value: "questions", label: "Questions" },
] as const;
export type ImposterMode = (typeof modeChoices)[number]["value"];

export const discussionChoices = [60, 120, 180] as const;
export type DiscussionSeconds = (typeof discussionChoices)[number];

export const MAX_ANSWER_LENGTH = 24;

export function cleanAnswer(raw: string): string {
  return Array.from(raw.trim().replace(/\s+/g, " ")).slice(0, MAX_ANSWER_LENGTH).join("").trim();
}

export interface RoundOutcome {
  playerIds: readonly string[];
  imposterId: string | null;
  votedOutId: string | null;
  guessedRight: boolean;
}

export function wasCaught({ imposterId, votedOutId }: Pick<RoundOutcome, "imposterId" | "votedOutId">): boolean {
  return imposterId !== null && votedOutId === imposterId;
}

export function roundPoints(outcome: RoundOutcome): Record<string, number> {
  const caught = wasCaught(outcome);
  return Object.fromEntries(
    outcome.playerIds.map((id) => {
      if (id !== outcome.imposterId) return [id, caught ? 1 : 0];
      return [id, caught ? (outcome.guessedRight ? 1 : 0) : 2];
    }),
  );
}
