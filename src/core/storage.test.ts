import type { Crew } from "./crews.ts";
import { emptyStats, recordRound } from "./stats.ts";
import {
  clearAllData,
  closeGameNightDb,
  deleteCrewAndStats,
  loadAll,
  loadGame,
  saveCrew,
  saveGame,
  saveSettings,
  saveStats,
} from "./storage.ts";

const crew = (id: string, createdAt: number): Crew => ({
  id,
  name: `Crew ${id}`,
  players: [{ id: `${id}-p1`, name: "Riya", colour: "yellow" }],
  createdAt,
  updatedAt: createdAt,
});

describe("storage", () => {
  it("starts empty with default settings", async () => {
    const data = await loadAll();
    expect(data.crews).toEqual([]);
    expect(data.settings).toEqual({ activeCrewId: null, soundOn: true, vibrationOn: true, installHintDismissed: false });
  });

  it("keeps crews, stats and settings across a reopen, crews oldest first", async () => {
    await saveCrew(crew("b", 20));
    await saveCrew(crew("a", 10));
    await saveStats(recordRound(emptyStats("a-p1", "a"), "forehead", 3));
    await saveSettings({ activeCrewId: "b", soundOn: false, vibrationOn: true, installHintDismissed: false });

    await closeGameNightDb();
    const data = await loadAll();

    expect(data.crews.map((saved) => saved.id)).toEqual(["a", "b"]);
    expect(data.stats).toHaveLength(1);
    expect(data.settings).toEqual({ activeCrewId: "b", soundOn: false, vibrationOn: true, installHintDismissed: false });
  });

  it("deletes a crew together with its players' stats only", async () => {
    await saveCrew(crew("a", 1));
    await saveCrew(crew("b", 2));
    await saveStats(emptyStats("a-p1", "a"));
    await saveStats(emptyStats("b-p1", "b"));

    await deleteCrewAndStats("a");

    const data = await loadAll();
    expect(data.crews.map((saved) => saved.id)).toEqual(["b"]);
    expect(data.stats.map((entry) => entry.playerId)).toEqual(["b-p1"]);
  });

  it("saves in-progress games", async () => {
    await saveGame({ id: "forehead", gameId: "forehead", crewId: "a", updatedAt: 1, state: { phase: "setup" } });
    expect((await loadGame("forehead"))?.state).toEqual({ phase: "setup" });
  });

  it("clears everything on reset", async () => {
    await saveCrew(crew("a", 1));
    await saveSettings({ activeCrewId: "a", soundOn: false, vibrationOn: false, installHintDismissed: false });
    await clearAllData();
    const data = await loadAll();
    expect(data.crews).toEqual([]);
    expect(data.settings.soundOn).toBe(true);
  });
});
