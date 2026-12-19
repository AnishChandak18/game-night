import { nightAwards, type AwardId } from "./awards.ts";
import type { RoundFacts, RoundRecord } from "./rounds.ts";

const everyone = ["riya", "anish", "kabir", "meera", "dev", "sana"];

type MafiaFacts = Extract<RoundFacts, { game: "mafia" }>;

const guess = (guesserId: string, correct: number, seconds = 60): RoundFacts => ({ game: "forehead", guesserId, correct, seconds });
const imposter = (imposterId: string, caught: boolean): RoundFacts => ({ game: "imposter", imposterId, caught });
const mafia = (changes: Partial<MafiaFacts> = {}): RoundFacts => ({
  game: "mafia",
  winner: "village",
  mafiaIds: ["dev"],
  outIds: ["dev"],
  firstExit: null,
  detectiveId: null,
  mafiaFound: 0,
  ...changes,
});
const charades = (guessedByActor: Record<string, number>): RoundFacts => ({
  game: "charades",
  teams: [["riya", "anish"], ["kabir", "meera"]],
  scores: [0, 0],
  guessedByActor,
});

function rounds(...facts: RoundFacts[]): RoundRecord[] {
  return facts.map((entry, index) => ({ id: String(index), crewId: "squad", playedAt: index, facts: entry, points: {} }));
}

function award(id: AwardId, facts: RoundFacts[], playerIds = everyone) {
  return nightAwards(rounds(...facts), playerIds).find((entry) => entry.id === id);
}

describe("nightAwards", () => {
  it("gives nothing for rounds where nobody earned an award", () => {
    expect(nightAwards([], everyone)).toEqual([]);
    expect(nightAwards(rounds(guess("riya", 0), imposter("dev", true), mafia(), charades({ riya: 0 })), everyone)).toEqual([]);
  });

  it("gives Fastest Guesser by words per minute, not by total", () => {
    const facts = [guess("riya", 9, 120), guess("kabir", 5, 30)];
    expect(award("fastestGuesser", facts)).toMatchObject({ playerIds: ["kabir"], reason: "5 in 30 s" });
    expect(award("fastestGuesser", [...facts, guess("dev", 5, 30), guess("kabir", 5, 30)])?.playerIds).toEqual(["kabir", "dev"]);
  });

  it("gives Best Bluffer for most escapes, then fewest times caught", () => {
    expect(award("bestBluffer", [imposter("meera", false)])?.reason).toBe("got away once");
    const twice = [imposter("meera", false), imposter("meera", false), imposter("riya", false)];
    expect(award("bestBluffer", twice)).toMatchObject({ playerIds: ["meera"], reason: "never caught" });
    const tied = [...twice, imposter("riya", false), imposter("meera", true)];
    expect(award("bestBluffer", tied)).toMatchObject({ playerIds: ["riya"], reason: "never caught" });
    expect(award("bestBluffer", [...twice, imposter("meera", true)])?.reason).toBe("got away twice");
  });

  it("gives Sharpest Detective for the most Mafia found across games", () => {
    const facts = [
      mafia({ detectiveId: "anish", mafiaFound: 1 }),
      mafia({ detectiveId: "anish", mafiaFound: 1 }),
      mafia({ detectiveId: "sana", mafiaFound: 1 }),
    ];
    expect(award("sharpestDetective", facts)).toMatchObject({ playerIds: ["anish"], reason: "found 2 Mafia" });
  });

  it("gives First to Go to the quickest exit, then the earliest of the night", () => {
    const exit = (playerId: string, day: number, cause: "night" | "vote") => mafia({ firstExit: { playerId, day, cause } });
    expect(award("firstToGo", [exit("riya", 1, "vote")])?.reason).toBe("voted out on day 1");
    const facts = [exit("riya", 1, "vote"), exit("dev", 1, "night"), exit("sana", 1, "night")];
    expect(award("firstToGo", facts)).toMatchObject({ playerIds: ["dev"], reason: "out on night 1" });
  });

  it("gives Star Actor for titles guessed while acting, naming everyone in a tie", () => {
    expect(award("starActor", [charades({ riya: 3, kabir: 1 }), charades({ kabir: 2 })])).toMatchObject({
      playerIds: ["riya", "kabir"],
      reason: "3 titles guessed",
    });
  });

  it("gives Great Escape only when one Mafia was left", () => {
    const won = (mafiaIds: string[], outIds: string[]) => [mafia({ winner: "mafia", mafiaIds, outIds })];
    expect(award("greatEscape", won(["dev", "sana"], ["sana"]))).toMatchObject({ playerIds: ["dev"], reason: "won as the last Mafia left" });
    expect(award("greatEscape", won(["dev"], ["riya"]))?.reason).toBe("won as the only Mafia");
    expect(award("greatEscape", won(["dev", "sana"], ["riya"]))).toBeUndefined();
    expect(award("greatEscape", [mafia({ mafiaIds: ["dev", "sana"], outIds: ["sana"] })])).toBeUndefined();
  });

  it("picks the four awards that reach the most people", () => {
    const facts = [
      guess("riya", 5),
      imposter("riya", false),
      mafia({ winner: "mafia", mafiaIds: ["dev"], outIds: [], detectiveId: "anish", mafiaFound: 1, firstExit: { playerId: "kabir", day: 1, cause: "night" } }),
      charades({ riya: 4 }),
    ];
    const awards = nightAwards(rounds(...facts), everyone);
    expect(awards.map((entry) => entry.id)).toEqual(["fastestGuesser", "sharpestDetective", "firstToGo", "greatEscape"]);
  });

  it("leaves out players who were removed", () => {
    const here = everyone.filter((id) => id !== "riya");
    expect(award("fastestGuesser", [guess("riya", 9), guess("dev", 2)], here)).toMatchObject({ playerIds: ["dev"], reason: "2 in 60 s" });
    expect(award("bestBluffer", [imposter("riya", false)], here)).toBeUndefined();
  });
});
