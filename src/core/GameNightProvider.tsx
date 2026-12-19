import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as crewOps from "./crews.ts";
import { DEFAULT_CREW_NAME, type Crew } from "./crews.ts";
import { GameNightContext, type GameNightActions, type GameNightValue, type LoadStatus } from "./gameNightContext.ts";
import { newId } from "./ids.ts";
import type { NameError } from "./players.ts";
import { defaultSettings, type Settings } from "./settings.ts";
import { emptyStats, recordRound as addRoundToStats, type PlayerStats } from "./stats.ts";
import * as storage from "./storage.ts";

interface State {
  crews: Crew[];
  stats: Map<string, PlayerStats>;
  settings: Settings;
}

const initialState: State = { crews: [], stats: new Map(), settings: defaultSettings };

export function GameNightProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [state, setState] = useState<State>(initialState);
  const stateRef = useRef(state);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    storage
      .loadAll()
      .then((data) => {
        if (cancelled) return;
        const loaded: State = {
          crews: data.crews,
          stats: new Map(data.stats.map((entry) => [entry.playerId, entry])),
          settings: data.settings,
        };
        stateRef.current = loaded;
        setState(loaded);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        console.error("Could not load saved data", error);
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const commit = useCallback((next: State, write: () => Promise<void>) => {
    stateRef.current = next;
    setState(next);
    storage.requestPersistentStorage();
    writeQueue.current = writeQueue.current.then(write).catch((error: unknown) => {
      console.error("Could not save", error);
    });
  }, []);

  const actions = useMemo<GameNightActions>(() => {
    const current = () => stateRef.current;
    const activeCrewOf = (snapshot: State) =>
      snapshot.crews.find((crew) => crew.id === snapshot.settings.activeCrewId) ?? null;

    const replaceCrew = (snapshot: State, crew: Crew): State => ({
      ...snapshot,
      crews: snapshot.crews.map((existing) => (existing.id === crew.id ? crew : existing)),
    });

    function applyToActiveCrew(change: (crew: Crew) => crewOps.CrewResult): NameError | null {
      const snapshot = current();
      const crew = activeCrewOf(snapshot);
      if (!crew) return null;
      const result = change(crew);
      if (!result.ok) return result.error;
      commit(replaceCrew(snapshot, result.crew), () => storage.saveCrew(result.crew));
      return null;
    }

    return {
      addPlayer(name) {
        const snapshot = current();
        const now = Date.now();
        let crew = activeCrewOf(snapshot);
        let crews = snapshot.crews;
        if (!crew) {
          const fallbackName = crewOps.validateCrewName(DEFAULT_CREW_NAME, crews).ok
            ? DEFAULT_CREW_NAME
            : `${DEFAULT_CREW_NAME} ${crews.length + 1}`;
          const created = crewOps.createCrew(fallbackName, crews, newId(), now);
          if (!created.ok) return created.error;
          crew = created.crew;
          crews = [...crews, crew];
        }
        const result = crewOps.addPlayer(crew, name, newId(), now);
        if (!result.ok) return result.error;
        const savedCrew = result.crew;
        const settings = { ...snapshot.settings, activeCrewId: savedCrew.id };
        const next: State = {
          ...snapshot,
          crews: crews.map((existing) => (existing.id === savedCrew.id ? savedCrew : existing)),
          settings,
        };
        commit(next, async () => {
          await storage.saveCrew(savedCrew);
          await storage.saveSettings(settings);
        });
        return null;
      },

      renamePlayer(playerId, name) {
        return applyToActiveCrew((crew) => crewOps.renamePlayer(crew, playerId, name, Date.now()));
      },

      removePlayer(playerId) {
        const snapshot = current();
        const crew = activeCrewOf(snapshot);
        if (!crew) return;
        const updated = crewOps.removePlayer(crew, playerId, Date.now());
        const stats = new Map(snapshot.stats);
        stats.delete(playerId);
        commit({ ...replaceCrew(snapshot, updated), stats }, async () => {
          await storage.saveCrew(updated);
          await storage.deleteStats(playerId);
        });
      },

      createCrew(name) {
        const snapshot = current();
        const result = crewOps.createCrew(name, snapshot.crews, newId(), Date.now());
        if (!result.ok) return result.error;
        const settings = { ...snapshot.settings, activeCrewId: result.crew.id };
        commit({ ...snapshot, crews: [...snapshot.crews, result.crew], settings }, async () => {
          await storage.saveCrew(result.crew);
          await storage.saveSettings(settings);
        });
        return null;
      },

      renameCrew(crewId, name) {
        const snapshot = current();
        const crew = snapshot.crews.find((existing) => existing.id === crewId);
        if (!crew) return null;
        const result = crewOps.renameCrew(crew, name, snapshot.crews, Date.now());
        if (!result.ok) return result.error;
        commit(replaceCrew(snapshot, result.crew), () => storage.saveCrew(result.crew));
        return null;
      },

      deleteCrew(crewId) {
        const snapshot = current();
        const crews = snapshot.crews.filter((crew) => crew.id !== crewId);
        const stats = new Map([...snapshot.stats].filter(([, entry]) => entry.crewId !== crewId));
        const activeCrewId =
          snapshot.settings.activeCrewId === crewId ? (crews[0]?.id ?? null) : snapshot.settings.activeCrewId;
        const settings = { ...snapshot.settings, activeCrewId };
        commit({ crews, stats, settings }, async () => {
          await storage.deleteCrewData(crewId);
          await storage.saveSettings(settings);
        });
      },

      selectCrew(crewId) {
        const snapshot = current();
        if (snapshot.settings.activeCrewId === crewId) return;
        const settings = { ...snapshot.settings, activeCrewId: crewId };
        commit({ ...snapshot, settings }, () => storage.saveSettings(settings));
      },

      recordRound({ facts, points }) {
        const snapshot = current();
        const crew = activeCrewOf(snapshot);
        if (!crew) return;
        const updated = Object.entries(points).map(([playerId, scored]) =>
          addRoundToStats(snapshot.stats.get(playerId) ?? emptyStats(playerId, crew.id), facts.game, scored),
        );
        const stats = new Map(snapshot.stats);
        for (const entry of updated) stats.set(entry.playerId, entry);
        const round = { id: newId(), crewId: crew.id, playedAt: Date.now(), facts, points };
        commit({ ...snapshot, stats }, () => storage.saveRound({ round, stats: updated }));
      },

      async loadCrewRounds(crewId) {
        await writeQueue.current;
        return storage.loadRounds(crewId);
      },

      updateSettings(changes) {
        const snapshot = current();
        const settings = { ...snapshot.settings, ...changes };
        commit({ ...snapshot, settings }, () => storage.saveSettings(settings));
      },

      async resetAllData() {
        const cleared: State = { crews: [], stats: new Map(), settings: defaultSettings };
        stateRef.current = cleared;
        setState(cleared);
        writeQueue.current = writeQueue.current.then(() => storage.clearAllData());
        await writeQueue.current;
      },
    };
  }, [commit]);

  const value = useMemo<GameNightValue>(
    () => ({
      status,
      crews: state.crews,
      activeCrew: state.crews.find((crew) => crew.id === state.settings.activeCrewId) ?? null,
      statsByPlayer: state.stats,
      settings: state.settings,
      ...actions,
    }),
    [status, state, actions],
  );

  return <GameNightContext value={value}>{children}</GameNightContext>;
}
