import { useEffect, useState } from "react";
import { sounds, unlockAudio } from "../../../core/audio.ts";
import { useGameNight } from "../../../core/gameNightContext.ts";
import { vibrate, vibrationPatterns } from "../../../core/haptics.ts";
import type { Player } from "../../../core/players.ts";
import { randomSeed } from "../../../core/random.ts";
import { useSavedGame } from "../../../core/useSavedGame.ts";
import { holdScreenAwake } from "../../../core/wakeLock.ts";
import { pairById } from "../../../decks/questionPairs.ts";
import { Button } from "../../../ui/Button.tsx";
import { ConfirmSheet } from "../../../ui/ConfirmSheet.tsx";
import { IconButton } from "../../../ui/IconButton.tsx";
import { PassRound } from "../../../ui/PassRound.tsx";
import { imposterReducer, initialImposterState, type ImposterAction, type ImposterState } from "../machine.ts";
import { restoreImposterState } from "../persistence.ts";
import { roundPoints, wasCaught } from "../rules.ts";
import { AnswerScreen } from "./AnswerScreen.tsx";
import styles from "./Imposter.module.css";
import { ResultScreen } from "./ResultScreen.tsx";
import { RoundFrame } from "./RoundFrame.tsx";
import { AnswersBoard, CluesScreen, DiscussScreen, GatherScreen, GuessScreen, VoteScreen } from "./RoundScreens.tsx";
import { SetupScreen } from "./SetupScreen.tsx";

type Confirming = "skip" | "quit" | null;

function seatedPlayers(ids: readonly string[], crew: readonly Player[]): Player[] {
  return ids.flatMap((id) => crew.find((player) => player.id === id) ?? []);
}

export function ImposterGame() {
  const { activeCrew, settings, recordRound } = useGameNight();
  const { state, dispatch, loaded } = useSavedGame({
    gameId: "imposter",
    reducer: imposterReducer,
    initialState: initialImposterState,
    restore: restoreImposterState,
  });
  const [confirming, setConfirming] = useState<Confirming>(null);
  const [answeringDeal, setAnsweringDeal] = useState<string | null>(null);

  const crewPlayers = activeCrew?.players ?? [];
  const players = seatedPlayers(state.playerIds, crewPlayers);
  const imposter = players.find((player) => player.id === state.imposterId);
  const inRound = state.phase !== "setup";
  const someoneLeftCrew = loaded && inRound && players.length !== state.playerIds.length;

  useEffect(() => {
    document.title = "Imposter";
  }, []);

  useEffect(() => {
    if (someoneLeftCrew) dispatch({ type: "quit" });
  }, [someoneLeftCrew, dispatch]);

  useEffect(() => {
    if (!inRound) return;
    return holdScreenAwake();
  }, [inRound]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [state.phase, state.passIndex, answeringDeal]);

  function finishWith(action: ImposterAction) {
    const next: ImposterState = imposterReducer(state, action);
    if (state.phase !== "result" && next.phase === "result") {
      for (const [playerId, points] of Object.entries(roundPoints(next))) recordRound(playerId, "imposter", points);
    }
    dispatch(action);
  }

  function announceTimeUp() {
    if (settings.soundOn) sounds.timeUp();
    if (settings.vibrationOn) vibrate(vibrationPatterns.timeUp);
  }

  if (!loaded || someoneLeftCrew) return null;

  if (state.phase === "setup" || !imposter || state.prompt === null) {
    return (
      <SetupScreen
        crew={activeCrew}
        config={state.config}
        dispatch={dispatch}
        onStart={(playerIds) => {
          void unlockAudio();
          dispatch({ type: "begin", playerIds, seed: randomSeed() });
        }}
      />
    );
  }

  const { prompt, clock } = state;
  const isWords = state.config.mode === "words";
  const pair = isWords ? undefined : pairById(prompt);
  const realPrompt = pair?.real.en ?? prompt;
  const roundLabel = `Round ${state.round} · ${isWords ? "Words" : "Questions"}`;
  const promptName = isWords ? "word" : "question";
  const promptFor = (player: Player) => (player.id === state.imposterId && pair ? pair.imposter.en : realPrompt);

  const quitButton = (
    <IconButton
      icon="close"
      label="End this game"
      onClick={() => {
        setConfirming("quit");
      }}
    />
  );

  const skipButton = (className?: string) => (
    <Button
      variant="ghost"
      fullWidth
      className={className}
      onClick={() => {
        setConfirming("skip");
      }}
    >
      Skip this {promptName}
    </Button>
  );

  function renderPass() {
    const current = players[state.passIndex];
    if (!current) return null;
    const turnKey = `${state.dealCount}:${current.id}`;

    if (pair && answeringDeal === turnKey) {
      return (
        <RoundFrame roundLabel={`${state.passIndex + 1} of ${players.length}`} quitButton={quitButton}>
          <AnswerScreen
            key={turnKey}
            playerName={current.name}
            question={promptFor(current)}
            kind={pair.kind}
            skipButton={skipButton()}
            onAnswer={(text) => {
              dispatch({ type: "answer", text });
            }}
          />
        </RoundFrame>
      );
    }

    return (
      <PassRound
        key={state.dealCount}
        players={players}
        index={state.passIndex}
        gameName="Imposter"
        accent="violet"
        headerAction={quitButton}
        {...(isWords
          ? { lastDoneLabel: "Done, start the clues", secondaryAction: skipButton(styles.onInk) }
          : { doneLabel: "Write my answer" })}
        renderSecret={(player) =>
          isWords && player.id === state.imposterId ? (
            <>
              <span className={styles.secretLabel}>Blend in</span>
              <span className={styles.secretText}>You are the Imposter</span>
            </>
          ) : (
            <>
              <span className={styles.secretLabel}>Your {promptName}</span>
              <span className={pair ? styles.secretQuestion : styles.secretText}>{promptFor(player)}</span>
            </>
          )
        }
        onDone={() => {
          if (isWords) dispatch({ type: "seen" });
          else setAnsweringDeal(turnKey);
        }}
      />
    );
  }

  function renderRound() {
    switch (state.phase) {
      case "clues":
        return (
          <CluesScreen
            speakers={seatedPlayers(state.speakingOrder, crewPlayers)}
            onNext={() => {
              dispatch({ type: "startDiscussion", now: Date.now() });
            }}
          />
        );
      case "gather":
        return (
          <GatherScreen
            onNext={() => {
              dispatch({ type: "startDiscussion", now: Date.now() });
            }}
          />
        );
      case "discuss":
        return (
          clock && (
            <DiscussScreen
              clock={clock}
              answersBoard={
                isWords ? null : <AnswersBoard question={realPrompt} players={players} answers={state.answers} />
              }
              onClock={(next) => {
                dispatch({ type: "setClock", clock: next });
              }}
              onTimeUp={announceTimeUp}
              onVote={() => {
                dispatch({ type: "openVote" });
              }}
            />
          )
        );
      case "vote":
        return (
          <VoteScreen
            players={players}
            onVote={(playerId) => {
              finishWith({ type: "vote", playerId });
            }}
          />
        );
      case "guess":
        return (
          <GuessScreen
            imposterName={imposter?.name ?? ""}
            onGuess={(right) => {
              finishWith({ type: "guess", right });
            }}
          />
        );
      case "result":
        return (
          imposter && (
            <ResultScreen
              caught={wasCaught(state)}
              imposter={imposter}
              votedOut={players.find((player) => player.id === state.votedOutId)}
              facts={
                pair
                  ? [
                      { label: "The real question", value: realPrompt },
                      { label: `${imposter.name}'s question`, value: pair.imposter.en },
                    ]
                  : [{ label: "The word", value: prompt }]
              }
              players={players}
              points={roundPoints(state)}
              onNextRound={() => {
                dispatch({ type: "nextRound", seed: randomSeed() });
              }}
              onChangeSettings={() => {
                dispatch({ type: "quit" });
              }}
            />
          )
        );
      default:
        return null;
    }
  }

  return (
    <>
      {state.phase === "pass" ? (
        renderPass()
      ) : (
        <RoundFrame roundLabel={roundLabel} quitButton={state.phase === "result" ? undefined : quitButton}>
          {renderRound()}
        </RoundFrame>
      )}
      <ConfirmSheet
        open={confirming === "skip"}
        title={`Skip this ${promptName}?`}
        description={`You get a new ${promptName} and a new Imposter. Hand the phone back to ${players[0]?.name ?? "the first player"}.`}
        confirmLabel="Skip it"
        cancelLabel="Keep it"
        onConfirm={() => {
          setConfirming(null);
          dispatch({ type: "skip", seed: randomSeed() });
        }}
        onClose={() => {
          setConfirming(null);
        }}
      />
      <ConfirmSheet
        open={confirming === "quit"}
        title="End this game?"
        description="This round won't count. Points from earlier rounds are kept."
        confirmLabel="End game"
        onConfirm={() => {
          setConfirming(null);
          dispatch({ type: "quit" });
        }}
        onClose={() => {
          setConfirming(null);
        }}
      />
    </>
  );
}
