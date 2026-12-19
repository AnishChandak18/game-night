import { headToHead, nightChampions, nightsWon, roundsByGame } from "./nights.ts";
import { NIGHT_GAP_MS, type RoundRecord } from "./rounds.ts";

let nextId = 0;
function night(index: number, ...points: Record<string, number>[]): RoundRecord[] {
  return points.map((entry, round) => ({
    id: String(nextId++),
    crewId: "squad",
    playedAt: index * NIGHT_GAP_MS * 4 + round,
    facts: { game: "imposter", imposterId: "riya", caught: true },
    points: entry,
  }));
}

describe("nights", () => {
  it("crowns the top scorer, names ties, and crowns nobody on zero", () => {
    const rounds = night(0, { riya: 2, dev: 1 }, { dev: 1 }, { gone: 9 });
    expect(nightChampions(rounds, ["riya", "dev"])).toEqual({ playerIds: ["riya", "dev"], points: 2 });
    expect(nightChampions(rounds, ["riya"])).toEqual({ playerIds: ["riya"], points: 2 });
    expect(nightChampions(night(0, { riya: 0 }), ["riya"])).toBeNull();
  });

  it("counts nights won only once three rounds were played", () => {
    const rounds = [...night(0, { riya: 1 }, {}, {}), ...night(1, { riya: 1, dev: 1 }, {}, {}), ...night(2, { dev: 5 }, {})];
    expect(Object.fromEntries(nightsWon(rounds, ["riya", "dev"]))).toEqual({ riya: 2, dev: 1 });
  });

  it("compares two players on the nights both played", () => {
    const rounds = [
      ...night(0, { riya: 3, dev: 1 }, { dev: 1 }, {}),
      ...night(1, { riya: 0, dev: 1 }, {}, {}),
      ...night(2, { riya: 1, dev: 1 }, {}, {}),
      ...night(3, { riya: 9 }, {}, {}),
      ...night(4, { riya: 9, dev: 0 }),
    ];
    expect(headToHead(rounds, "riya", "dev")).toEqual({ firstAhead: 1, secondAhead: 1, level: 1 });
    expect(headToHead(rounds, "dev", "sana")).toEqual({ firstAhead: 0, secondAhead: 0, level: 0 });
  });

  it("counts rounds for each game", () => {
    expect(roundsByGame(night(0, {}, {}))).toEqual({ forehead: 0, mafia: 0, imposter: 2, charades: 0 });
  });
});
