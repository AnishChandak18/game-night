import { poolFor } from "../../decks/wordPool.ts";
import {
  correctCount,
  countdownValue,
  foreheadReducer,
  initialForeheadState,
  nextGuesserId,
  secondsLeft,
  type ForeheadAction,
  type ForeheadState,
} from "./machine.ts";
import { ANSWER_LOCKOUT_MS, COUNTDOWN_STEP_MS, TIME_UP_HOLD_MS } from "./rules.ts";

const START = 1_000_000;
const PLAY_AT = START + 3 * COUNTDOWN_STEP_MS;

function run(state: ForeheadState, ...actions: ForeheadAction[]): ForeheadState {
  return actions.reduce(foreheadReducer, state);
}

function configured(changes: Partial<ForeheadState["config"]> = {}): ForeheadState {
  return run(initialForeheadState, {
    type: "configure",
    changes: { guesserId: "riya", deckId: "food", difficulty: "easy", seconds: 60, ...changes },
  });
}

function playing(base = configured()): ForeheadState {
  return run(
    base,
    { type: "getReady" },
    { type: "beginCountdown", now: START },
    { type: "tick", now: PLAY_AT, seed: 1 },
  );
}

function answerMany(state: ForeheadState, answers: boolean[], from = PLAY_AT): ForeheadState {
  return answers.reduce(
    (current, correct, index) =>
      foreheadReducer(current, { type: "answer", correct, now: from + (index + 1) * 1000, seed: index }),
    state,
  );
}

describe("Forehead setup", () => {
  it("needs a guesser before getting ready", () => {
    expect(run(initialForeheadState, { type: "getReady" }).phase).toBe("setup");
    expect(run(configured(), { type: "getReady" }).phase).toBe("ready");
  });

  it("only changes settings during setup", () => {
    const ready = run(configured(), { type: "getReady" });
    expect(run(ready, { type: "configure", changes: { seconds: 30 } }).config.seconds).toBe(60);
  });

  it("can go back from ready to setup", () => {
    expect(run(configured(), { type: "getReady" }, { type: "backToSetup" }).phase).toBe("setup");
  });
});

describe("Forehead countdown", () => {
  it("counts 3, 2, 1 and then deals the first word", () => {
    const counting = run(configured(), { type: "getReady" }, { type: "beginCountdown", now: START });
    expect(counting.phase).toBe("countdown");
    expect(countdownValue(counting, START)).toBe(3);
    expect(countdownValue(counting, START + COUNTDOWN_STEP_MS)).toBe(2);
    expect(countdownValue(counting, START + 2 * COUNTDOWN_STEP_MS)).toBe(1);

    const stillCounting = run(counting, { type: "tick", now: PLAY_AT - 1, seed: 1 });
    expect(stillCounting).toBe(counting);

    const live = run(counting, { type: "tick", now: PLAY_AT, seed: 1 });
    expect(live.phase).toBe("play");
    expect(live.endsAt).toBe(PLAY_AT + 60_000);
    expect(poolFor("food", "easy")).toContain(live.word);
  });

  it("returns to ready if the round is ended during the countdown", () => {
    const counting = run(configured(), { type: "getReady" }, { type: "beginCountdown", now: START });
    expect(run(counting, { type: "endEarly", now: START + 500 }).phase).toBe("ready");
  });
});

describe("Forehead play", () => {
  it("records answers and deals a new word each time", () => {
    const state = answerMany(playing(), [true, false, true]);
    expect(state.results.map((result) => result.correct)).toEqual([true, false, true]);
    expect(correctCount(state)).toBe(2);
    expect(new Set([...state.results.map((result) => result.word), state.word]).size).toBe(4);
  });

  it("ignores a second answer inside the lockout so one nod counts once", () => {
    const live = playing();
    const once = run(live, { type: "answer", correct: true, now: PLAY_AT + 1000, seed: 1 });
    const twice = run(once, { type: "answer", correct: true, now: PLAY_AT + 1000 + ANSWER_LOCKOUT_MS - 1, seed: 2 });
    expect(twice).toBe(once);
    const later = run(once, { type: "answer", correct: false, now: PLAY_AT + 1000 + ANSWER_LOCKOUT_MS, seed: 2 });
    expect(later.results).toHaveLength(2);
  });

  it("shows the time left, rounded up", () => {
    const live = playing();
    expect(secondsLeft(live, PLAY_AT)).toBe(60);
    expect(secondsLeft(live, PLAY_AT + 59_001)).toBe(1);
  });

  it("stops at time up, holds the buzzer, then shows the summary", () => {
    const live = answerMany(playing(), [true]);
    const endsAt = live.endsAt ?? 0;
    const timeUp = run(live, { type: "tick", now: endsAt, seed: 1 });
    expect(timeUp.phase).toBe("timeUp");
    expect(run(timeUp, { type: "answer", correct: true, now: endsAt + 10, seed: 1 }).results).toHaveLength(1);
    expect(run(timeUp, { type: "tick", now: endsAt + TIME_UP_HOLD_MS - 1, seed: 1 }).phase).toBe("timeUp");
    const summary = run(timeUp, { type: "tick", now: endsAt + TIME_UP_HOLD_MS, seed: 1 });
    expect(summary.phase).toBe("summary");
    expect(summary.word).toBeNull();
  });

  it("refuses answers that arrive after the clock ran out but before the tick", () => {
    const live = playing();
    const late = run(live, { type: "answer", correct: true, now: (live.endsAt ?? 0) + 5, seed: 1 });
    expect(late).toBe(live);
  });

  it("ends early straight to the summary", () => {
    const state = run(answerMany(playing(), [true, true]), { type: "endEarly", now: PLAY_AT + 5000 });
    expect(state.phase).toBe("summary");
    expect(correctCount(state)).toBe(2);
  });
});

describe("Forehead word supply", () => {
  it("never repeats a word until the deck is used up, then starts over", () => {
    const poolSize = poolFor("food", "easy").length;
    let state = playing(configured({ seconds: 120 }));
    const seen = [state.word];
    for (let index = 0; index < poolSize - 1; index += 1) {
      state = run(state, { type: "answer", correct: true, now: PLAY_AT + (index + 1) * 600, seed: index });
      seen.push(state.word);
    }
    expect(new Set(seen).size).toBe(poolSize);

    state = run(state, { type: "endEarly", now: PLAY_AT + 100_000 }, { type: "discardRound" });
    const nextRound = run(
      state,
      { type: "getReady" },
      { type: "beginCountdown", now: START * 2 },
      { type: "tick", now: START * 2 + 3 * COUNTDOWN_STEP_MS, seed: 99 },
    );
    expect(nextRound.word).not.toBeNull();
    expect(nextRound.used.food).toEqual([nextRound.word]);
  });

  it("carries used words into the next round", () => {
    const firstRound = run(answerMany(playing(), [true, true]), { type: "endEarly", now: PLAY_AT + 9000 });
    const played = firstRound.results.map((result) => result.word);
    const secondRound = playing(run(firstRound, { type: "saveRound", playerIds: ["riya", "anish"], passOn: false }));
    expect(played).not.toContain(secondRound.word);
  });

  it("remembers words when the difficulty changes, and refills only the difficulty that ran out", () => {
    const easy = poolFor("food", "easy");
    const mixed = playing({ ...configured({ difficulty: "mixed" }), used: { food: easy } });
    expect(easy).not.toContain(mixed.word);
    const refilled = playing({ ...configured({ difficulty: "easy" }), used: { food: [...easy, "Kozhukattai"] } });
    expect(refilled.used.food).toEqual(["Kozhukattai", refilled.word]);
  });
});

describe("Forehead summary", () => {
  const summary = () => run(answerMany(playing(), [true, false]), { type: "endEarly", now: PLAY_AT + 9000 });

  it("lets mistakes be corrected", () => {
    const fixed = run(summary(), { type: "toggleResult", index: 1 });
    expect(correctCount(fixed)).toBe(2);
  });

  it("rotates the guesser on save and clears the round", () => {
    const saved = run(summary(), { type: "saveRound", playerIds: ["riya", "anish", "kabir"], passOn: false });
    expect(saved.phase).toBe("setup");
    expect(saved.config.guesserId).toBe("anish");
    expect(saved.results).toEqual([]);
  });

  it("keeps the guesser when a round is discarded", () => {
    const discarded = run(summary(), { type: "discardRound" });
    expect(discarded.phase).toBe("setup");
    expect(discarded.config.guesserId).toBe("riya");
  });
});

describe("nextGuesserId", () => {
  it("wraps around and copes with a removed guesser", () => {
    expect(nextGuesserId("kabir", ["riya", "anish", "kabir"])).toBe("riya");
    expect(nextGuesserId("gone", ["riya", "anish"])).toBe("riya");
    expect(nextGuesserId("riya", [])).toBeNull();
  });
});

describe("resume after a reload", () => {
  it("drops an unfinished countdown back to ready", () => {
    const counting = run(configured(), { type: "getReady" }, { type: "beginCountdown", now: START });
    expect(run(counting, { type: "resume", now: START + 10 }).phase).toBe("ready");
  });

  it("turns a round in play into a summary of the words so far", () => {
    const resumed = run(answerMany(playing(), [true, false, true]), { type: "resume", now: PLAY_AT + 20_000 });
    expect(resumed.phase).toBe("summary");
    expect(resumed.results).toHaveLength(3);
  });

  it("leaves setup, ready and summary as they were", () => {
    const setup = configured();
    expect(run(setup, { type: "resume", now: 1 })).toBe(setup);
  });
});
