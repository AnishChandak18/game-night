import { useCallback, useEffect, useReducer, type Dispatch } from "react";
import type { GameId } from "./games.ts";
import { useGameNight } from "./gameNightContext.ts";
import { loadGame, saveGame } from "./storage.ts";

interface SavedGameOptions<State, Action> {
  gameId: GameId;
  reducer: (state: State, action: Action) => State;
  initialState: State;
  restore: (saved: unknown, now: number) => State;
}

interface SavedGameHandle<State, Action> {
  state: State;
  dispatch: Dispatch<Action>;
  loaded: boolean;
}

interface Envelope<State> {
  loaded: boolean;
  state: State;
}

type EnvelopeAction<State, Action> = { kind: "loaded"; state: State } | { kind: "game"; action: Action };

export function useSavedGame<State, Action>({
  gameId,
  reducer,
  initialState,
  restore,
}: SavedGameOptions<State, Action>): SavedGameHandle<State, Action> {
  const { status, activeCrew } = useGameNight();
  const crewId = activeCrew?.id ?? null;

  const [envelope, send] = useReducer(
    (current: Envelope<State>, event: EnvelopeAction<State, Action>): Envelope<State> => {
      if (event.kind === "loaded") return { loaded: true, state: event.state };
      const next = reducer(current.state, event.action);
      return next === current.state ? current : { ...current, state: next };
    },
    { loaded: false, state: initialState },
  );
  const { loaded, state } = envelope;

  useEffect(() => {
    if (status !== "ready" || loaded) return;
    let cancelled = false;
    void loadGame(gameId)
      .catch(() => undefined)
      .then((saved) => {
        if (cancelled) return;
        send({ kind: "loaded", state: saved?.crewId === crewId ? restore(saved.state, Date.now()) : initialState });
      });
    return () => {
      cancelled = true;
    };
  }, [status, loaded, crewId, gameId, restore, initialState]);

  useEffect(() => {
    if (!loaded) return;
    void saveGame({ id: gameId, gameId, crewId, updatedAt: Date.now(), state }).catch((error: unknown) => {
      console.error(`Could not save the ${gameId} game`, error);
    });
  }, [loaded, state, crewId, gameId]);

  const dispatch = useCallback((action: Action) => {
    send({ kind: "game", action });
  }, []);

  return { state, dispatch, loaded };
}
