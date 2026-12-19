import { useCallback, useEffect, useRef, useState } from "react";
import { sounds, unlockAudio } from "../../../core/audio.ts";
import { exitFullscreen, enterLandscapeFullscreen } from "../../../core/fullscreen.ts";
import { useGameNight } from "../../../core/gameNightContext.ts";
import { vibrate, vibrationPatterns } from "../../../core/haptics.ts";
import { randomSeed } from "../../../core/random.ts";
import { createTiltDetector, listenToElevation, requestTiltPermission } from "../../../core/tilt.ts";
import { useMediaQuery } from "../../../core/useMediaQuery.ts";
import { useSavedGame } from "../../../core/useSavedGame.ts";
import { holdScreenAwake } from "../../../core/wakeLock.ts";
import { deckById } from "../../../decks/index.ts";
import { difficultyLabel } from "../../../decks/wordPool.ts";
import { TapGuard } from "../../../ui/TapGuard.tsx";
import {
  correctCount,
  countdownValue,
  foreheadReducer,
  initialForeheadState,
  nextGuesserId,
  secondsLeft,
  type ForeheadState,
} from "../machine.ts";
import { resumeForehead } from "../persistence.ts";
import { WARNING_SECONDS } from "../rules.ts";
import { PlayScreen } from "./PlayScreen.tsx";
import { ReadyScreen } from "./ReadyScreen.tsx";
import { SetupScreen } from "./SetupScreen.tsx";
import { SummaryScreen } from "./SummaryScreen.tsx";
import { TurnScreen } from "./TurnScreen.tsx";

const TICK_MS = 100;

function isLive(state: ForeheadState) {
  return state.phase === "countdown" || state.phase === "play" || state.phase === "timeUp";
}

export function ForeheadGame() {
  const { activeCrew, statsByPlayer, settings, recordRound } = useGameNight();
  const { state, dispatch, loaded } = useSavedGame({
    gameId: "forehead",
    reducer: foreheadReducer,
    initialState: initialForeheadState,
    restore: resumeForehead,
  });
  const [now, setNow] = useState(() => Date.now());
  const [tiltAvailable, setTiltAvailable] = useState(true);
  const [startRequested, setStartRequested] = useState(false);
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

  const firstPlayerId = players[0]?.id;
  useEffect(() => {
    if (!loaded || state.phase !== "setup") return;
    if (!guesser && firstPlayerId) dispatch({ type: "configure", changes: { guesserId: firstPlayerId } });
  }, [loaded, state.phase, guesser, firstPlayerId, dispatch]);

  const live = isLive(state);
  const isTurning = startRequested && state.phase === "ready";

  useEffect(() => {
    if (isTurning && !isPortraitTouch) dispatch({ type: "beginCountdown", now: Date.now() });
  }, [isTurning, isPortraitTouch, dispatch]);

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
  }, [live, dispatch]);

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
  }, [dispatch]);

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

  function beginCountdown() {
    setStartRequested(false);
    dispatch({ type: "beginCountdown", now: Date.now() });
  }

  function startRound() {
    const permission = requestTiltPermission();
    void unlockAudio();
    void enterLandscapeFullscreen();
    if (isPortraitTouch) setStartRequested(true);
    else beginCountdown();
    void permission.then((result) => {
      setTiltAvailable(result === "granted");
    });
  }

  function saveRound(passOn: boolean) {
    if (guesser) {
      const correct = correctCount(state);
      recordRound({
        facts: { game: "forehead", guesserId: guesser.id, correct, seconds: state.config.seconds },
        points: { [guesser.id]: correct },
      });
    }
    setStartRequested(false);
    dispatch({ type: "saveRound", playerIds, passOn });
  }

  if (!loaded) return null;

  const deckLabel = deckById(state.config.deckId)?.label ?? "";
  const roundLabel = `${deckLabel} · ${difficultyLabel(state.config.difficulty)}`;
  const nextGuesser = players.find((player) => player.id === nextGuesserId(state.config.guesserId, playerIds));
  const guesserName = guesser?.name ?? "the guesser";

  function renderScreen() {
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
        if (isTurning) {
          return (
            <TurnScreen
              onPlayUpright={beginCountdown}
              onBack={() => {
                setStartRequested(false);
                exitFullscreen();
              }}
            />
          );
        }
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
            nextGuesserName={nextGuesser?.name}
            onSaveAndPass={() => {
              saveRound(true);
            }}
            onSave={() => {
              saveRound(false);
            }}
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
            onAnswer={answer}
            onEnd={() => {
              setStartRequested(false);
              dispatch({ type: "endEarly", now: Date.now() });
            }}
          />
        );
    }
  }

  return <TapGuard screenKey={`${state.phase}:${String(isTurning)}`}>{renderScreen()}</TapGuard>;
}
