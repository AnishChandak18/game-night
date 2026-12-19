import { useEffect, useState } from "react";
import { sounds, unlockAudio } from "../../../core/audio.ts";
import { useGameNight } from "../../../core/gameNightContext.ts";
import { vibrate, vibrationPatterns } from "../../../core/haptics.ts";
import { randomSeed } from "../../../core/random.ts";
import { seatedPlayers } from "../../../core/seating.ts";
import { useSavedGame } from "../../../core/useSavedGame.ts";
import { holdScreenAwake } from "../../../core/wakeLock.ts";
import { EndGameSheet } from "../../../ui/EndGameSheet.tsx";
import { IconButton } from "../../../ui/IconButton.tsx";
import { PassScreen } from "../../../ui/PassScreen.tsx";
import { TapGuard } from "../../../ui/TapGuard.tsx";
import {
  charadesReducer,
  currentTeam,
  finishedGame,
  idsWhoCanLeave,
  initialCharadesState,
  isLastTurn,
  nextActorId,
  scoresOf,
  type CharadesAction,
} from "../machine.ts";
import { restoreCharadesState } from "../persistence.ts";
import { endingChoices, gamePoints, teamLooks, wordCount } from "../rules.ts";
import { ActScreen } from "./ActScreen.tsx";
import styles from "./Charades.module.css";
import { OverScreen, RecapScreen } from "./ResultScreens.tsx";
import { SetupScreen } from "./SetupScreen.tsx";
import { StageFrame } from "./StageFrame.tsx";

export function CharadesGame() {
  const { activeCrew, settings, recordRound } = useGameNight();
  const { state, dispatch, loaded } = useSavedGame({
    gameId: "charades",
    reducer: charadesReducer,
    initialState: initialCharadesState,
    restore: restoreCharadesState,
  });
  const [confirmingQuit, setConfirmingQuit] = useState(false);

  const crewPlayers = activeCrew?.players ?? [];
  const seatedIds = state.teams.flat();
  const players = seatedPlayers(seatedIds, crewPlayers);
  const inGame = state.phase !== "setup";
  const someoneLeftCrew = loaded && inGame && players.length !== seatedIds.length;

  useEffect(() => {
    document.title = "Dumb Charades";
  }, []);

  useEffect(() => {
    if (someoneLeftCrew) dispatch({ type: "quit" });
  }, [someoneLeftCrew, dispatch]);

  useEffect(() => {
    if (!inGame) return;
    return holdScreenAwake();
  }, [inGame]);

  const turnNumber = state.turns.length;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [state.phase, turnNumber]);

  function signal(name: "correct" | "pass" | "timeUp") {
    if (settings.soundOn) sounds[name]();
    if (settings.vibrationOn) vibrate(vibrationPatterns[name]);
  }

  function finishTurn() {
    const action: CharadesAction = { type: "finishTurn", seed: randomSeed() };
    const finished = finishedGame(charadesReducer(state, action));
    if (finished) recordRound(finished);
    dispatch(action);
  }

  if (!loaded || someoneLeftCrew) return null;

  const team = currentTeam(state);
  const teamName = teamLooks[team].name;
  const scores = scoresOf(state);
  const nameOf = (id: string | null) => crewPlayers.find((player) => player.id === id)?.name ?? "";
  const actorName = nameOf(state.actorId);
  const turnsEach = endingChoices.find((choice) => choice.value === state.config.ending)?.turnsEach;
  const roundNumber = Math.floor(turnNumber / 2) + 1;
  const roundLabel = turnsEach ? `Round ${String(roundNumber)} of ${String(turnsEach)}` : `Round ${String(roundNumber)}`;

  const quitButton = (
    <IconButton
      icon="close"
      label="End this game"
      onClick={() => {
        dispatch({ type: "pause", now: Date.now() });
        setConfirmingQuit(true);
      }}
    />
  );

  function renderScreen() {
    const { title, clock } = state;
    switch (state.phase) {
      case "setup":
        return (
          <SetupScreen
            crew={activeCrew}
            config={state.config}
            dispatch={dispatch}
            onStart={(teams) => {
              void unlockAudio();
              dispatch({ type: "begin", teams, seed: randomSeed() });
            }}
          />
        );
      case "pass": {
        if (title === null) return null;
        const words = wordCount(title);
        return (
          <PassScreen
            key={`${String(turnNumber)}:${state.actorId ?? ""}`}
            playerName={actorName}
            gameName="Dumb Charades"
            accent="teal"
            progressLabel={roundLabel}
            hint={`${actorName} acts for ${teamName}. No talking, no pointing at things.`}
            doneLabel="Start acting"
            headerAction={quitButton}
            onDone={() => {
              void unlockAudio();
              dispatch({ type: "startActing", now: Date.now() });
            }}
          >
            <span className={styles.title}>{title}</span>
            <span className={styles.secretNote}>
              {words} {words === 1 ? "word" : "words"}
            </span>
          </PassScreen>
        );
      }
      case "act":
        if (title === null || clock === null) return null;
        return (
          <StageFrame label={roundLabel} quitButton={quitButton}>
            <ActScreen
              key={turnNumber}
              actorName={actorName}
              teamName={teamName}
              team={team}
              title={title}
              clock={clock}
              scores={scores}
              onAnswer={(correct) => {
                signal(correct ? "correct" : "pass");
                dispatch({ type: "answer", correct, now: Date.now(), seed: randomSeed() });
              }}
              onPause={() => {
                dispatch({ type: "pause", now: Date.now() });
              }}
              onResume={() => {
                void unlockAudio();
                dispatch({ type: "unpause", now: Date.now() });
              }}
              onWarning={() => {
                if (settings.soundOn) sounds.warning();
              }}
              onTimeUp={() => {
                signal("timeUp");
                dispatch({ type: "timeUp" });
              }}
            />
          </StageFrame>
        );
      case "recap":
        return (
          <StageFrame label={roundLabel} quitButton={quitButton}>
            <RecapScreen
              team={team}
              scores={scores}
              results={state.results}
              nextLabel={isLastTurn(state) ? "See who won" : `Pass to ${nameOf(nextActorId(state))}`}
              onToggle={(index) => {
                dispatch({ type: "toggleResult", index });
              }}
              onNext={finishTurn}
            />
          </StageFrame>
        );
      case "over":
        return (
          <StageFrame label="Game over">
            <OverScreen
              scores={scores}
              players={players}
              points={gamePoints(state.teams, scores)}
              onRematch={() => {
                dispatch({ type: "rematch", seed: randomSeed() });
              }}
              onChangeSettings={() => {
                dispatch({ type: "quit" });
              }}
            />
          </StageFrame>
        );
    }
  }

  const leavers = seatedPlayers(idsWhoCanLeave(state), crewPlayers);
  return (
    <TapGuard screenKey={[state.phase, turnNumber, state.phase === "act" ? state.results.length : 0].join(":")}>
      {renderScreen()}
      <EndGameSheet
        open={confirmingQuit}
        description={`This game won't count. Points from earlier games are kept.${
          leavers.length > 0 ? "" : " Each team needs 2 players, so nobody can drop out."
        }`}
        leavers={leavers}
        leavingDescription="Scores stay as they are. If they're acting, a teammate starts a new turn."
        onLeave={(playerId) => {
          dispatch({ type: "leave", playerId, seed: randomSeed() });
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
