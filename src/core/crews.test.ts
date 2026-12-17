import { addPlayer, createCrew, removePlayer, renameCrew, renamePlayer, type Crew } from "./crews.ts";

function crewWith(names: string[]): Crew {
  let crew: Crew = { id: "crew", name: "Squad", players: [], createdAt: 0, updatedAt: 0 };
  for (const name of names) {
    const result = addPlayer(crew, name, `id-${name}`, 1);
    if (!result.ok) throw new Error(result.error);
    crew = result.crew;
  }
  return crew;
}

describe("crews", () => {
  it("creates a crew with a unique name", () => {
    const first = createCrew("Saturday Squad", [], "a", 1);
    expect(first.ok && first.crew.name).toBe("Saturday Squad");
    if (!first.ok) return;
    expect(createCrew("saturday squad", [first.crew], "b", 2)).toEqual({ ok: false, error: "duplicate" });
  });

  it("lets a crew keep its own name when renamed", () => {
    const crew = crewWith([]);
    const result = renameCrew(crew, "Squad", [crew], 5);
    expect(result.ok).toBe(true);
  });

  it("adds players with rotating colours", () => {
    const crew = crewWith(["Riya", "Anish"]);
    expect(crew.players.map((player) => [player.name, player.colour])).toEqual([
      ["Riya", "yellow"],
      ["Anish", "teal"],
    ]);
  });

  it("refuses a duplicate player name", () => {
    const crew = crewWith(["Riya"]);
    expect(addPlayer(crew, "RIYA", "x", 2)).toEqual({ ok: false, error: "duplicate" });
  });

  it("renames a player, allowing a case change of their own name", () => {
    const crew = crewWith(["Riya", "Anish"]);
    const result = renamePlayer(crew, "id-Riya", "riya", 3);
    expect(result.ok && result.crew.players[0]?.name).toBe("riya");
    expect(renamePlayer(crew, "id-Riya", "Anish", 3)).toEqual({ ok: false, error: "duplicate" });
  });

  it("removes a player", () => {
    const crew = removePlayer(crewWith(["Riya", "Anish"]), "id-Riya", 4);
    expect(crew.players.map((player) => player.name)).toEqual(["Anish"]);
    expect(crew.updatedAt).toBe(4);
  });
});
