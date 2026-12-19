import { useCallback, useEffect, useState } from "react";
import { sounds, unlockAudio } from "../../../core/audio.ts";
import { useGameNight } from "../../../core/gameNightContext.ts";
import { vibrate, vibrationPatterns } from "../../../core/haptics.ts";
import { unlockNarrator, useNarratorVoice } from "../../../core/narrator.ts";
import type { Player } from "../../../core/players.ts";
import { randomSeed } from "../../../core/random.ts";
import { seatedPlayers } from "../../../core/seating.ts";
import { useSavedGame } from "../../../core/useSavedGame.ts";
import { holdScreenAwake } from "../../../core/wakeLock.ts";
import { EndGameSheet } from "../../../ui/EndGameSheet.tsx";
import { IconButton } from "../../../ui/IconButton.tsx";
import { PassRound } from "../../../ui/PassRound.tsx";
import { TapGuard } from "../../../ui/TapGuard.tsx";
import {
  finishedGame,
  idsWithRole,
  initialMafiaState,
  livingIds,
  mafiaReducer,
  pickableIds,
  winnerOf,
} from "../machine.ts";
import { cueFor, leavingLine } from "../narration.ts";
import { restoreMafiaState } from "../persistence.ts";
import { gamePoints, type Role } from "../rules.ts";
import { DiscussScreen, LeavingScreen, OverScreen, VoteScreen } from "./DayScreens.tsx";
import { AsleepScreen, CheckedScreen, ChooseScreen, DuskScreen, PausedNightScreen } from "./NightScreens.tsx";
import { RoleSecret } from "./RoleSecret.tsx";
import { SetupScreen } from "./SetupScreen.tsx";
import { TableFrame } from "./TableFrame.tsx";
import { useNarration } from "./useNarration.ts";

export function MafiaGame() {
  const { activeCrew, settings, recordRound } = useGameNight();
  const { state, dispatch, loaded } = useSavedGame({
    gameId: "mafia",
    reducer: mafiaReducer,
    initialState: initialMafiaState,
    restore: restoreMafiaState,
  });
  const [confirmingQuit, setConfirmingQuit] = useState(false);
  const voice = useNarratorVoice();
  const canSpeak = voice === "ready" && settings.soundOn;

  const crewPlayers = activeCrew?.players ?? [];
  const players = seatedPlayers(state.playerIds, crewPlayers);
  const inGame = state.phase !== "setup";
  const someoneLeftCrew = loaded && inGame && players.length !== state.playerIds.length;
  const nameOf = (id: string) => players.find((player) => player.id === id)?.name ?? "";

  const wake = useCallback(() => {
    dispatch({ type: "wake" });
  }, [dispatch]);
  useNarration(someoneLeftCrew ? null : cueFor(state, nameOf), loaded && canSpeak, wake);

  useEffect(() => {
    document.title = "Mafia";
  }, []);

  useEffect(() => {
    if (someoneLeftCrew) dispatch({ type: "quit" });
  }, [someoneLeftCrew, dispatch]);

  useEffect(() => {
    if (!inGame) return;
    return holdScreenAwake();
  }, [inGame]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [state.phase, state.passIndex, state.night?.stage, state.night?.step]);

  function unlockSound() {
    void unlockAudio();
    if (settings.soundOn && voice !== "missing") unlockNarrator();
  }

  function moveOn() {
    const now = Date.now();
    const next = mafiaReducer(state, { type: "continue", now });
    const finished = next.phase === "over" ? finishedGame(next) : null;
    if (finished) recordRound(finished);
    dispatch({ type: "continue", now });
  }

  if (!loaded || someoneLeftCrew) return null;

  if (state.phase === "setup") {
    return (
      <SetupScreen
        crew={activeCrew}
        config={state.config}
        narratorNotice={
          settings.soundOn && voice !== "missing"
            ? null
            : `${
                settings.soundOn ? "This phone has no voice for the narrator." : "Sound is off, so the app can't narrate."
              } One person who isn't playing can read the lines aloud instead.`
        }
        dispatch={dispatch}
        onStart={(playerIds) => {
          unlockSound();
          dispatch({ type: "begin", playerIds, seed: randomSeed() });
        }}
      />
    );
  }

  const { night, clock } = state;
  const living = seatedPlayers(livingIds(state), crewPlayers);
  const roleOf = (id: string): Role => state.roleById[id] ?? "villager";
  const canLeaveNow = state.phase === "discuss" || state.phase === "vote";
  const gameIsDecided = winnerOf(state) !== null;

  const quitButton = (
    <IconButton
      icon="close"
      label="End this game"
      onClick={() => {
        setConfirmingQuit(true);
      }}
    />
  );

  function teammatesOf(player: Player): string[] {
    if (roleOf(player.id) !== "mafia") return [];
    return idsWithRole(state, "mafia")
      .filter((id) => id !== player.id)
      .map(nameOf);
  }

  function renderNight() {
    if (!night) return null;
    if (night.stage === "paused") {
      return (
        <PausedNightScreen
          canSpeak={canSpeak}
          onResume={() => {
            unlockSound();
            dispatch({ type: "resumeNight" });
          }}
        />
      );
    }
    if (night.stage === "asleep" || !night.step) {
      return (
        <AsleepScreen closingRole={night.closingRole} nextRole={night.step} canSpeak={canSpeak} onNext={wake} />
      );
    }
    if (night.stage === "checked" || night.stage === "recalled") {
      const checkedId = night.picks.detective ?? "";
      return (
        <CheckedScreen
          name={nameOf(checkedId)}
          isMafia={roleOf(checkedId) === "mafia"}
          onDone={() => {
            dispatch({ type: "closeCheck" });
          }}
        />
      );
    }
    return (
      <ChooseScreen
        key={night.step}
        role={night.step}
        living={living}
        pickableIds={pickableIds(state, night.step)}
        onPick={(playerId) => {
          dispatch({ type: "pick", playerId });
        }}
      />
    );
  }

  function renderDay() {
    const leaver = state.lastOutId ? { name: nameOf(state.lastOutId), role: roleOf(state.lastOutId) } : null;
    switch (state.phase) {
      case "dawn":
        return (
          <LeavingScreen
            eyebrow="Good morning"
            line={leavingLine(state, nameOf)}
            leaver={leaver}
            nobodyTitle="Everyone's safe"
            nextLabel={gameIsDecided ? "See who won" : "Argue it out"}
            onNext={moveOn}
          />
        );
      case "discuss":
        return (
          clock && (
            <DiscussScreen
              living={living}
              mafiaLeft={living.filter((player) => roleOf(player.id) === "mafia").length}
              clock={clock}
              onClock={(next) => {
                dispatch({ type: "setClock", clock: next });
              }}
              onTimeUp={() => {
                if (settings.soundOn) sounds.timeUp();
                if (settings.vibrationOn) vibrate(vibrationPatterns.timeUp);
              }}
              onVote={() => {
                dispatch({ type: "openVote", now: Date.now() });
              }}
            />
          )
        );
      case "vote":
        return (
          <VoteScreen
            living={living}
            onVote={(playerId) => {
              dispatch({ type: "vote", playerId });
            }}
            onBack={() => {
              dispatch({ type: "backToDiscussion", now: Date.now() });
            }}
          />
        );
      case "verdict":
        return (
          <LeavingScreen
            eyebrow={state.hadToGo ? "One fewer" : "The vote is in"}
            line={leavingLine(state, nameOf)}
            leaver={leaver}
            nobodyTitle="No one leaves"
            nextLabel={gameIsDecided ? "See who won" : state.hadToGo ? "Back to the discussion" : "On to the night"}
            onNext={moveOn}
          />
        );
      case "over": {
        const winner = winnerOf(state);
        return (
          winner && (
            <OverScreen
              winner={winner}
              players={players}
              roleById={state.roleById}
              outIds={state.outIds}
              points={gamePoints(state.roleById, winner)}
              onRematch={() => {
                unlockSound();
                dispatch({ type: "rematch", seed: randomSeed() });
              }}
              onChangeSettings={() => {
                dispatch({ type: "quit" });
              }}
            />
          )
        );
      }
      default:
        return null;
    }
  }

  function renderScreen() {
    switch (state.phase) {
      case "roles":
        return (
          <PassRound
            key={state.gameCount}
            players={players}
            index={state.passIndex}
            gameName="Mafia"
            accent="red"
            lastDoneLabel="Everyone's ready"
            headerAction={quitButton}
            renderSecret={(player) => <RoleSecret role={roleOf(player.id)} teammates={teammatesOf(player)} />}
            onDone={() => {
              dispatch({ type: "seen" });
            }}
          />
        );
      case "dusk":
        return (
          <TableFrame time="night" label={`Night ${state.dayNumber}`} quitButton={quitButton}>
            <DuskScreen
              nightNumber={state.dayNumber}
              canSpeak={canSpeak}
              onStart={() => {
                unlockSound();
                dispatch({ type: "startNight" });
              }}
            />
          </TableFrame>
        );
      case "night":
        return (
          <TableFrame time="night" label={`Night ${state.dayNumber}`} quitButton={quitButton}>
            {renderNight()}
          </TableFrame>
        );
      default:
        return (
          <TableFrame
            time="day"
            label={`Day ${state.dayNumber}`}
            quitButton={state.phase === "over" ? undefined : quitButton}
          >
            {renderDay()}
          </TableFrame>
        );
    }
  }

  return (
    <TapGuard screenKey={[state.phase, state.passIndex, night?.stage, night?.step].join(":")}>
      {renderScreen()}
      <EndGameSheet
        open={confirmingQuit}
        description={`This game won't count. Points from earlier games are kept.${
          canLeaveNow ? "" : " If someone has to leave, wait for the discussion and tap this again."
        }`}
        leavers={canLeaveNow ? living : []}
        leavingDescription="Their role is shown to everyone, and the discussion carries on."
        onLeave={(playerId) => {
          dispatch({ type: "leave", playerId, now: Date.now() });
        }}
        onEnd={() => {
          dispatch({ type: "quit" });
        }}
        onClose={() => {
          setConfirmingQuit(false);
        }}
      />
    </TapGuard>
  );
}
