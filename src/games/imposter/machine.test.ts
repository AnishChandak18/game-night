import { questionPairs } from "../../decks/questionPairs.ts";
import { imposterReducer, initialImposterState, type ImposterAction, type ImposterState } from "./machine.ts";
import { restoreImposterState } from "./persistence.ts";
import { cleanAnswer, roundPoints, type ImposterMode } from "./rules.ts";

const playerIds = ["a", "b", "c", "d"];

function run(state: ImposterState, ...actions: ImposterAction[]) {
  return actions.reduce(imposterReducer, state);
}

function begin(mode: ImposterMode, seed = 5) {
  return run(initialImposterState, { type: "configure", changes: { mode } }, { type: "begin", playerIds, seed });
}

const seen: ImposterAction = { type: "seen" };
const answer = (text: string): ImposterAction => ({ type: "answer", text });
const toVote: ImposterAction[] = [{ type: "startDiscussion", now: 0 }, { type: "openVote", now: 0 }];

describe("word rounds", () => {
  it("goes from the pass round to clues, discussion and vote", () => {
    const dealt = begin("words");
    expect(dealt).toMatchObject({ phase: "pass", round: 1, passIndex: 0 });
    expect(playerIds).toContain(dealt.imposterId);
    expect(dealt.prompt).toBeTruthy();
    expect([...dealt.speakingOrder].sort()).toEqual(playerIds);

    const clues = run(dealt, seen, seen, seen, seen);
    expect(clues.phase).toBe("clues");
    const discussing = run(clues, { type: "startDiscussion", now: 1000 });
    expect(discussing).toMatchObject({ phase: "discuss", clock: { remainingMs: 120_000, runningSince: 1000 } });
    expect(run(discussing, { type: "openVote", now: 0 }).phase).toBe("vote");
  });

  it("gives a caught imposter one guess at the word", () => {
    const voting = run(begin("words"), seen, seen, seen, seen, ...toVote);
    const caught = run(voting, { type: "vote", playerId: voting.imposterId });
    expect(caught.phase).toBe("guess");
    expect(run(caught, { type: "guess", right: true })).toMatchObject({ phase: "result", guessedRight: true });
  });

  it("goes straight to the result when the imposter gets away or the vote is tied", () => {
    const voting = run(begin("words"), seen, seen, seen, seen, ...toVote);
    const innocent = playerIds.find((id) => id !== voting.imposterId) ?? null;
    expect(run(voting, { type: "vote", playerId: innocent }).phase).toBe("result");
    expect(run(voting, { type: "vote", playerId: null }).phase).toBe("result");
  });
});

describe("question rounds", () => {
  it("needs an answer from each player before moving on", () => {
    const dealt = begin("questions");
    expect(run(dealt, seen)).toBe(dealt);
    expect(run(dealt, answer("   "))).toBe(dealt);
    const gathered = run(dealt, answer(" 3 "), answer("2"), answer("4"), answer("5"));
    expect(gathered).toMatchObject({ phase: "gather", answers: { a: "3", b: "2", c: "4", d: "5" } });
  });

  it("has no bonus guess", () => {
    const voting = run(begin("questions"), answer("1"), answer("1"), answer("1"), answer("1"), ...toVote);
    expect(run(voting, { type: "vote", playerId: voting.imposterId }).phase).toBe("result");
  });
});

describe("dealing", () => {
  it("skips to a new prompt from the first player, forgetting answers", () => {
    const halfway = run(begin("questions"), answer("3"), answer("4"));
    const skipped = run(halfway, { type: "skip", seed: 99 });
    expect(skipped).toMatchObject({ phase: "pass", passIndex: 0, answers: {}, round: 1 });
    expect(skipped.prompt).not.toBe(halfway.prompt);
    expect(skipped.dealCount).toBe(halfway.dealCount + 1);
    expect(skipped.used.questions).toContain(halfway.prompt);
  });

  it("can pick someone else as imposter after a skip", () => {
    const dealt = begin("words");
    const imposters = Array.from({ length: 30 }, (_, seed) => run(dealt, { type: "skip", seed }).imposterId);
    expect(new Set(imposters).size).toBe(playerIds.length);
  });

  it("only skips during the pass round", () => {
    const clues = run(begin("words"), seen, seen, seen, seen);
    expect(run(clues, { type: "skip", seed: 1 })).toBe(clues);
  });

  it("goes through all the questions before repeating any", () => {
    let state = begin("questions");
    const prompts = [state.prompt];
    for (let seed = 0; seed < questionPairs.length - 1; seed += 1) {
      state = run(state, { type: "skip", seed });
      prompts.push(state.prompt);
    }
    expect(new Set(prompts).size).toBe(questionPairs.length);
  });

  it("keeps players and settings for the next round, and used prompts after quitting", () => {
    const result = run(begin("words"), seen, seen, seen, seen, ...toVote, { type: "vote", playerId: null });
    const next = run(result, { type: "nextRound", seed: 8 });
    expect(next).toMatchObject({ phase: "pass", round: 2, playerIds, config: result.config });
    expect(next.prompt).not.toBe(result.prompt);
    expect(run(next, { type: "quit" })).toMatchObject({ phase: "setup", round: 0, used: next.used });
  });
});

describe("scoring", () => {
  const base = { playerIds, imposterId: "a", guessedRight: false };
  it.each([
    ["not caught", { ...base, votedOutId: "b" }, { a: 2, b: 0, c: 0, d: 0 }],
    ["tied vote", { ...base, votedOutId: null }, { a: 2, b: 0, c: 0, d: 0 }],
    ["caught", { ...base, votedOutId: "a" }, { a: 0, b: 1, c: 1, d: 1 }],
    ["caught, right guess", { ...base, votedOutId: "a", guessedRight: true }, { a: 1, b: 1, c: 1, d: 1 }],
  ])("%s", (_name, outcome, points) => {
    expect(roundPoints(outcome)).toEqual(points);
  });
});

describe("cleanAnswer", () => {
  it("trims and limits length without splitting characters", () => {
    expect(cleanAnswer("  pani   puri ")).toBe("pani puri");
    expect(Array.from(cleanAnswer("é".repeat(40)))).toHaveLength(24);
  });
});

describe("restoreImposterState", () => {
  const reload = (state: unknown) => restoreImposterState(JSON.parse(JSON.stringify(state)));

  it("resumes mid-pass on the same player", () => {
    const halfway = run(begin("questions"), answer("3"));
    expect(reload(halfway)).toEqual(halfway);
  });

  it("pauses the discussion", () => {
    const discussing = run(begin("words"), seen, seen, seen, seen, { type: "startDiscussion", now: 1000 });
    expect(reload(discussing)).toEqual({ ...discussing, clock: { remainingMs: 120_000, runningSince: null } });
  });

  it("falls back to setup when a round is damaged, keeping settings", () => {
    const halfway = run(begin("questions"), answer("3"));
    for (const damage of [{ imposterId: "zed" }, { prompt: "gone" }, { passIndex: 9 }, { playerIds: null }]) {
      const restored = reload({ ...halfway, ...damage });
      expect(restored.phase).toBe("setup");
      expect(restored.config.mode).toBe("questions");
    }
    expect(restoreImposterState("nonsense")).toEqual(initialImposterState);
  });
});

describe("changing your mind and leaving early", () => {
  const four = ["riya", "anish", "kabir", "meera"];
  const passing = (playerIds: string[]) => run(initialImposterState, { type: "begin", playerIds, seed: 5 });
  const discussing = (playerIds: string[]) =>
    run(passing(playerIds), ...playerIds.map((): ImposterAction => ({ type: "seen" })), { type: "startDiscussion", now: 0 });

  it("goes back from the vote with the time that was left", () => {
    const back = run(discussing(four), { type: "openVote", now: 30_000 }, { type: "backToDiscussion", now: 50_000 });
    expect(back).toMatchObject({ phase: "discuss", clock: { remainingMs: 90_000, runningSince: 50_000 } });
  });

  it("deals again without whoever left", () => {
    const before = discussing(four);
    const after = run(before, { type: "leave", playerId: "kabir", seed: 8 });
    expect(after).toMatchObject({ phase: "pass", passIndex: 0, round: 1, playerIds: ["riya", "anish", "meera"] });
    expect(after.prompt).not.toBe(before.prompt);
    expect(after.imposterId).not.toBe("kabir");
    expect(after.config.sittingOutIds).toEqual(["kabir"]);
  });

  it("keeps everyone when only three are playing", () => {
    const three = discussing(four.slice(0, 3));
    expect(run(three, { type: "leave", playerId: "riya", seed: 8 })).toBe(three);
  });
});
