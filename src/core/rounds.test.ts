import { NIGHT_GAP_MS, nightsFrom, roundsTonight, type RoundRecord } from "./rounds.ts";

const HOUR = 60 * 60 * 1000;
const round = (id: string, playedAt: number): RoundRecord => ({
  id,
  crewId: "squad",
  playedAt,
  points: { riya: 2 },
  facts: { game: "forehead", guesserId: "riya", correct: 2, seconds: 60 },
});
const ids = (nights: RoundRecord[][]) => nights.map((night) => night.map((entry) => entry.id));

describe("nights", () => {
  it("keeps a night together past midnight, whatever order rounds arrive in", () => {
    const tenPm = new Date(2026, 11, 19, 22).getTime();
    const rounds = [round("c", tenPm + 4 * HOUR), round("a", tenPm), round("b", tenPm + HOUR)];
    expect(ids(nightsFrom(rounds))).toEqual([["a", "b", "c"]]);
  });

  it("starts a new night once the gap reaches 6 hours", () => {
    const rounds = [round("a", 0), round("b", NIGHT_GAP_MS - 1), round("c", 2 * NIGHT_GAP_MS - 1)];
    expect(ids(nightsFrom(rounds))).toEqual([["a", "b"], ["c"]]);
  });

  it("finds tonight's rounds only while the night is still going", () => {
    const rounds = [round("old", 0), round("a", 20 * HOUR), round("b", 21 * HOUR)];
    expect(roundsTonight(rounds, 22 * HOUR).map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(roundsTonight(rounds, 27 * HOUR)).toEqual([]);
    expect(roundsTonight([], 0)).toEqual([]);
  });
});
