import { openDB } from "idb";
import type { Crew } from "./crews.ts";
import type { RoundRecord } from "./rounds.ts";
import { emptyStats, recordRound } from "./stats.ts";
import {
  clearAllData,
  closeGameNightDb,
  DB_NAME,
  deleteCrewData,
  loadAll,
  loadGame,
  loadRounds,
  saveCrew,
  saveGame,
  saveRound,
  saveSettings,
} from "./storage.ts";

const crew = (id: string, createdAt: number): Crew => ({
  id,
  name: `Crew ${id}`,
  players: [{ id: `${id}-p1`, name: "Riya", colour: "yellow" }],
  createdAt,
  updatedAt: createdAt,
});

const round = (id: string, crewId: string, playedAt: number): RoundRecord => ({
  id,
  crewId,
  playedAt,
  points: { [`${crewId}-p1`]: 3 },
  facts: { game: "forehead", guesserId: `${crewId}-p1`, correct: 3, seconds: 60 },
});
const statsFor = (crewId: string, points: number) => [recordRound(emptyStats(`${crewId}-p1`, crewId), "forehead", points)];

describe("storage", () => {
  it("keeps everything saved by version 1 and starts an empty history", async () => {
    const old = await openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore("crews", { keyPath: "id" });
        db.createObjectStore("stats", { keyPath: "playerId" }).createIndex("byCrew", "crewId");
        db.createObjectStore("games", { keyPath: "id" });
        db.createObjectStore("meta");
      },
    });
    const game = { id: "mafia", gameId: "mafia" as const, crewId: "a", updatedAt: 1, state: { phase: "dusk" } };
    await old.put("crews", crew("a", 1));
    await old.put("stats", statsFor("a", 9)[0]);
    await old.put("games", game);
    await old.put("meta", { activeCrewId: "a", soundOn: false }, "settings");
    old.close();

    const data = await loadAll();
    expect(data.crews).toEqual([crew("a", 1)]);
    expect(data.stats).toEqual(statsFor("a", 9));
    expect(data.settings).toMatchObject({ activeCrewId: "a", soundOn: false });
    expect(await loadGame("mafia", "a")).toEqual({ ...game, id: "mafia:a" });
    expect(await loadRounds("a")).toEqual([]);
  });

  it("saves a round with its points, oldest first, per crew", async () => {
    await saveRound({ round: round("late", "a", 20), stats: statsFor("a", 3) });
    await saveRound({ round: round("early", "a", 10), stats: statsFor("a", 6) });
    await saveRound({ round: round("other", "b", 15), stats: [] });
    expect((await loadRounds("a")).map((saved) => saved.id)).toEqual(["early", "late"]);
    expect((await loadAll()).stats).toEqual(statsFor("a", 6));
  });

  it("saves neither the round nor its points when one of them fails", async () => {
    await saveRound({ round: round("same", "a", 10), stats: statsFor("a", 3) });
    await expect(saveRound({ round: round("same", "a", 20), stats: statsFor("a", 99) })).rejects.toThrow();
    expect(await loadRounds("a")).toEqual([round("same", "a", 10)]);
    expect((await loadAll()).stats).toEqual(statsFor("a", 3));
  });

  it("starts empty with default settings", async () => {
    const data = await loadAll();
    expect(data.crews).toEqual([]);
    expect(data.settings).toEqual({ activeCrewId: null, soundOn: true, vibrationOn: true, installHintDismissed: false, howToPlaySeen: [] });
  });

  it("keeps crews, stats and settings across a reopen, crews oldest first", async () => {
    await saveCrew(crew("b", 20));
    await saveCrew(crew("a", 10));
    await saveRound({ round: round("a1", "a", 1), stats: statsFor("a", 3) });
    await saveSettings({ activeCrewId: "b", soundOn: false, vibrationOn: true, installHintDismissed: false, howToPlaySeen: [] });

    await closeGameNightDb();
    const data = await loadAll();

    expect(data.crews.map((saved) => saved.id)).toEqual(["a", "b"]);
    expect(data.stats).toHaveLength(1);
    expect(data.settings).toEqual({ activeCrewId: "b", soundOn: false, vibrationOn: true, installHintDismissed: false, howToPlaySeen: [] });
  });

  it("deletes a crew together with its players' stats and history only", async () => {
    await saveCrew(crew("a", 1));
    await saveCrew(crew("b", 2));
    await saveRound({ round: round("a1", "a", 1), stats: statsFor("a", 1) });
    await saveRound({ round: round("b1", "b", 1), stats: statsFor("b", 1) });

    await deleteCrewData("a");

    const data = await loadAll();
    expect(data.crews.map((saved) => saved.id)).toEqual(["b"]);
    expect(data.stats.map((entry) => entry.playerId)).toEqual(["b-p1"]);
    expect(await loadRounds("a")).toEqual([]);
    expect(await loadRounds("b")).toHaveLength(1);
  });

  it("saves in-progress games", async () => {
    await saveGame({ gameId: "forehead", crewId: "a", updatedAt: 1, state: { phase: "setup" } });
    expect((await loadGame("forehead", "a"))?.state).toEqual({ phase: "setup" });
  });

  it("keeps each crew's game apart, and deletes it with its crew", async () => {
    for (const crewId of ["a", "b"]) {
      await saveCrew(crew(crewId, 1));
      await saveGame({ gameId: "imposter", crewId, updatedAt: 1, state: { owner: crewId } });
    }
    expect((await loadGame("imposter", "a"))?.state).toEqual({ owner: "a" });
    await deleteCrewData("a");
    expect(await loadGame("imposter", "a")).toBeUndefined();
    expect((await loadGame("imposter", "b"))?.state).toEqual({ owner: "b" });
  });

  it("clears everything on reset", async () => {
    await saveCrew(crew("a", 1));
    await saveSettings({ activeCrewId: "a", soundOn: false, vibrationOn: false, installHintDismissed: false, howToPlaySeen: [] });
    await saveRound({ round: round("a1", "a", 1), stats: statsFor("a", 1) });
    await clearAllData();
    expect(await loadRounds("a")).toEqual([]);
    const data = await loadAll();
    expect(data.crews).toEqual([]);
    expect(data.settings.soundOn).toBe(true);
  });
});
