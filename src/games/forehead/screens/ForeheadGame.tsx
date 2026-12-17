import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { sounds, unlockAudio } from "../../../core/audio.ts";
import { exitFullscreen, enterLandscapeFullscreen } from "../../../core/fullscreen.ts";
import { useGameNight } from "../../../core/gameNightContext.ts";
import { vibrate, vibrationPatterns } from "../../../core/haptics.ts";
import { loadGame, saveGame } from "../../../core/storage.ts";
import { createTiltDetector, listenToElevation, requestTiltPermission } from "../../../core/tilt.ts";
import { useMediaQuery } from "../../../core/useMediaQuery.ts";
import { holdScreenAwake } from "../../../core/wakeLock.ts";
import { deckById } from "../../../decks/index.ts";
import {
  correctCount,
  countdownValue,
  foreheadReducer,
  initialForeheadState,
  secondsLeft,
  type ForeheadAction,
  type ForeheadState,
} from "../machine.ts";
import { FOREHEAD_SAVE_ID, restoreForeheadState } from "../persistence.ts";
import { difficultyLabel, WARNING_SECONDS } from "../rules.ts";
import { PlayScreen } from "./PlayScreen.tsx";
import { ReadyScreen } from "./ReadyScreen.tsx";
import { SetupScreen } from "./SetupScreen.tsx";
import { SummaryScreen } from "./SummaryScreen.tsx";

const TICK_MS = 100;
const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

type LoadedReducerState = ForeheadState & { loaded: boolean };
type LoadedAction = ForeheadAction | { type: "loaded"; state: ForeheadState };

function loadingReducer(state: LoadedReducerState, action: LoadedAction): LoadedReducerState {
  if (action.type === "loaded") return { ...action.state, loaded: true };
  const next = foreheadReducer(state, action);
  return next === state ? state : { ...next, loaded: state.loaded };
}

function isLive(state: ForeheadState) {
  return state.phase === "countdown" || state.phase === "play" || state.phase === "timeUp";
}

export function ForeheadGame() {
  const { activeCrew, statsByPlayer, settings, status, recordRound } = useGameNight();
  const [state, dispatch] = useReducer(loadingReducer, { ...initialForeheadState, loaded: false });
  const [now, setNow] = useState(() => Date.now());
  const [tiltAvailable, setTiltAvailable] = useState(true);
  const isPortraitTouch = useMediaQuery("(orientation: portrait) and (pointer: coarse)");

  const stateRef = useRef(state);
  const settingsRef = useRef(settings);
  const previous = useRef<{ phase: ForeheadState["phase"]; results: number; countdown: number; seconds: number } | null>(
    null,
  );
  useEffect(() => {
    stateRef.current = state;
    settingsRef.current = settings;
  });

  const players = activeCrew?.players ?? [];
  const playerIds = players.map((player) => player.id);
  const guesser = players.find((player) => player.id === state.config.guesserId);

  useEffect(() => {
    document.title = "Forehead";
  }, []);

  useEffect(() => {
    if (status !== "ready" || state.loaded) return;
    let cancelled = false;
    void loadGame(FOREHEAD_SAVE_ID)
      .catch(() => undefined)
      .then((saved) => {
        if (cancelled) return;
        const restored =
          saved?.crewId === (activeCrew?.id ?? null)
            ? foreheadReducer(restoreForeheadState(saved.state), { type: "resume", now: Date.now() })
            : initialForeheadState;
        dispatch({ type: "loaded", state: restored });
      });
    return () => {
      cancelled = true;
    };
  }, [status, state.loaded, activeCrew?.id]);

  const firstPlayerId = players[0]?.id;
  useEffect(() => {
    if (!state.loaded || state.phase !== "setup") return;
    if (!guesser && firstPlayerId) dispatch({ type: "configure", changes: { guesserId: firstPlayerId } });
  }, [state.loaded, state.phase, guesser, firstPlayerId]);

  useEffect(() => {
    if (!state.loaded) return;
    const { loaded: _loaded, ...gameState } = state;
    void saveGame({
      id: FOREHEAD_SAVE_ID,
      gameId: "forehead",
      crewId: activeCrew?.id ?? null,
      updatedAt: Date.now(),
      state: gameState,
    }).catch((error: unknown) => {
      console.error("Could not save the Forehead round", error);
    });
  }, [state, activeCrew?.id]);

  const live = isLive(state);

  useEffect(() => {
    if (!live) return;
    const interval = window.setInterval(() => {
      const tickNow = Date.now();
      setNow(tickNow);
      dispatch({ type: "tick", now: tickNow, seed: randomSeed() });
    }, TICK_MS);
    return () => {
      window.clearInterval(interval);
    };
  }, [live]);

  useEffect(() => {
    if (!live) return;
    return holdScreenAwake();
  }, [live]);

  useEffect(() => {
    if (state.phase === "summary" || state.phase === "setup") exitFullscreen();
  }, [state.phase]);

  const answer = useCallback((correct: boolean) => {
    const answerNow = Date.now();
    setNow(answerNow);
    dispatch({ type: "answer", correct, now: answerNow, seed: randomSeed() });
  }, []);

  const tiltPhase = tiltAvailable && (state.phase === "countdown" || state.phase === "play") ? state.phase : null;
  useEffect(() => {
    if (!tiltPhase) return;
    const detector = createTiltDetector();
    return listenToElevation((elevation) => {
      const phase = stateRef.current.phase;
      if (phase === "countdown") {
        detector.calibrate(elevation);
        return;
      }
      if (phase !== "play") return;
      const gesture = detector.update(elevation);
      if (gesture) answer(gesture === "down");
    });
  }, [tiltPhase, answer]);

  useEffect(() => {
    const before = previous.current;
    const countdown = state.phase === "countdown" ? countdownValue(state, now) : 0;
    const seconds = state.phase === "play" ? secondsLeft(state, now) : -1;
    const current = { phase: state.phase, results: state.results.length, countdown, seconds };
    previous.current = current;
    if (!before) return;

    const { soundOn, vibrationOn } = settingsRef.current;
    const play = (name: keyof typeof sounds) => {
      if (soundOn) sounds[name]();
    };
    const buzz = (name: keyof typeof vibrationPatterns) => {
      if (vibrationOn) vibrate(vibrationPatterns[name]);
    };

    if (state.phase === "countdown" && countdown !== before.countdown) play("countdown");
    if (before.phase === "countdown" && state.phase === "play") play("go");
    if (state.phase === "play" && current.results > before.results) {
      const correct = state.results.at(-1)?.correct;
      play(correct ? "correct" : "pass");
      buzz(correct ? "correct" : "pass");
    }
    if (state.phase === "play" && seconds !== before.seconds && seconds > 0 && seconds <= WARNING_SECONDS) {
      play("warning");
    }
    if (before.phase === "play" && state.phase === "timeUp") {
      play("timeUp");
      buzz("timeUp");
    }
  }, [state, now]);

  function startRound() {
    const permission = requestTiltPermission();
    void unlockAudio();
    void enterLandscapeFullscreen();
    const startNow = Date.now();
    setNow(startNow);
    dispatch({ type: "beginCountdown", now: startNow });
    void permission.then((result) => {
      setTiltAvailable(result === "granted");
    });
  }

  function saveRound() {
    if (guesser) recordRound(guesser.id, "forehead", correctCount(stateRef.current));
    dispatch({ type: "saveRound", playerIds });
  }

  if (!state.loaded) return null;

  const deckLabel = deckById(state.config.deckId)?.label ?? "";
  const roundLabel = `${deckLabel} · ${difficultyLabel(state.config.difficulty)}`;
  const guesserName = guesser?.name ?? "the guesser";

  switch (state.phase) {
    case "setup":
      return (
        <SetupScreen
          crew={activeCrew}
          config={state.config}
          statsByPlayer={statsByPlayer}
          onConfigure={(changes) => {
            dispatch({ type: "configure", changes });
          }}
          onStart={() => {
            dispatch({ type: "getReady" });
          }}
        />
      );
    case "ready":
      return (
        <ReadyScreen
          guesserName={guesserName}
          roundLabel={`${roundLabel} · ${String(state.config.seconds)}s`}
          onStart={startRound}
          onBack={() => {
            dispatch({ type: "backToSetup" });
          }}
        />
      );
    case "summary":
      return (
        <SummaryScreen
          guesserName={guesserName}
          roundLabel={roundLabel}
          results={state.results}
          onToggle={(index) => {
            dispatch({ type: "toggleResult", index });
          }}
          onSave={saveRound}
          onDiscard={() => {
            dispatch({ type: "discardRound" });
          }}
        />
      );
    case "countdown":
    case "play":
    case "timeUp":
      return (
        <PlayScreen
          state={state}
          now={now}
          cardLabel={roundLabel}
          tiltAvailable={tiltAvailable}
          showRotatePrompt={isPortraitTouch}
          onAnswer={answer}
          onEnd={() => {
            dispatch({ type: "endEarly", now: Date.now() });
          }}
        />
      );
  }
}
