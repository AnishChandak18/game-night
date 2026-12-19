import { games } from "./games.ts";
import { playersIn, seatingProblem, toggleSittingOut } from "./seating.ts";

describe("seating", () => {
  it("includes everyone who is not sitting out, newcomers too", () => {
    const crew = [{ id: "a" }, { id: "b" }, { id: "new" }];
    expect(playersIn(crew, ["b", "left-the-crew"])).toEqual([{ id: "a" }, { id: "new" }]);
  });

  it("toggles a player in and out", () => {
    expect(toggleSittingOut([], "a")).toEqual(["a"]);
    expect(toggleSittingOut(["a", "b"], "a")).toEqual(["b"]);
  });

  it("enforces each game's limits", () => {
    expect(seatingProblem(games.mafia, 5)).toBe("Mafia needs 6 to 12 players. You have 5.");
    expect(seatingProblem(games.mafia, 6)).toBeNull();
    expect(seatingProblem(games.mafia, 12)).toBeNull();
    expect(seatingProblem(games.mafia, 13)).toContain("You have 13");
    expect(seatingProblem(games.imposter, 2)).not.toBeNull();
    expect(seatingProblem(games.imposter, 3)).toBeNull();
  });
});
