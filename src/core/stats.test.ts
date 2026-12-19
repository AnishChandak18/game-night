import { championIds, emptyStats, recordRound, totalPoints, type PlayerStats } from "./stats.ts";

function statsMap(entries: [string, number][]): Map<string, PlayerStats> {
  return new Map(entries.map(([id, points]) => [id, recordRound(emptyStats(id, "crew"), "forehead", points)]));
}

describe("stats", () => {
  it("adds points and rounds per game", () => {
    const stats = recordRound(recordRound(emptyStats("p", "c"), "forehead", 4), "forehead", 3);
    expect(stats.pointsByGame.forehead).toBe(7);
    expect(stats.roundsByGame.forehead).toBe(2);
    expect(totalPoints(stats)).toBe(7);
  });

  it("counts points from every game towards the crown", () => {
    const riya = recordRound(recordRound(emptyStats("riya", "crew"), "mafia", 2), "imposter", 2);
    const anish = recordRound(emptyStats("anish", "crew"), "forehead", 3);
    expect([...championIds(["riya", "anish"], new Map([["riya", riya], ["anish", anish]]))]).toEqual(["riya"]);
  });

  it("crowns nobody before anyone scores", () => {
    expect(championIds(["a", "b"], statsMap([["a", 0]])).size).toBe(0);
  });

  it("crowns the single leader", () => {
    expect([...championIds(["a", "b", "c"], statsMap([["a", 3], ["b", 7]]))]).toEqual(["b"]);
  });

  it("crowns everyone tied for the lead", () => {
    expect([...championIds(["a", "b", "c"], statsMap([["a", 5], ["b", 5], ["c", 1]]))].sort()).toEqual(["a", "b"]);
  });

  it("ignores stats for players outside the crew", () => {
    expect([...championIds(["a"], statsMap([["a", 1], ["z", 50]]))]).toEqual(["a"]);
  });
});
