import { poolFor } from "../../decks/wordPool.ts";
import {
  charadesReducer,
  finishedGame,
  idsWhoCanLeave,
  initialCharadesState,
  nextActorId,
  scoresOf,
  type CharadesAction,
  type CharadesState,
} from "./machine.ts";
import { restoreCharadesState } from "./persistence.ts";
import { gamePoints, isGameOver, splitTeams, wordCount, type Ending, type Teams } from "./rules.ts";

const teams: Teams = [
  ["riya", "anish", "kabir"],
  ["meera", "dev"],
];

function apply(state: CharadesState, ...actions: CharadesAction[]) {
  return actions.reduce(charadesReducer, state);
}

function begin(ending: Ending = "three") {
  return apply(
    initialCharadesState,
    { type: "configure", changes: { ending } },
    { type: "begin", teams, seed: 1 },
  );
}

function playTurn(state: CharadesState, points: number): CharadesState {
  let next = apply(state, { type: "startActing", now: 0 });
  for (let i = 0; i < points; i++) next = apply(next, { type: "answer", correct: true, now: 10, seed: i + 2 });
  return apply(next, { type: "timeUp" }, { type: "finishTurn", seed: 99 });
}

function playTurns(state: CharadesState, ...points: number[]) {
  return points.reduce(playTurn, state);
}

describe("teams", () => {
  it("keeps chosen teams and puts newcomers on the smaller one", () => {
    expect(splitTeams(["a", "b", "c", "d", "e"], { a: 0, b: 0, c: 0, gone: 1 })).toEqual([
      ["a", "b", "c"],
      ["d", "e"],
    ]);
  });

  it("shuffles everyone into teams that differ by one at most", () => {
    const playerIds = ["a", "b", "c", "d", "e", "f", "g"];
    for (let seed = 1; seed <= 20; seed++) {
      const { teamById } = apply(initialCharadesState, { type: "shuffleTeams", playerIds, seed }).config;
      const split = splitTeams(playerIds, teamById);
      expect(split.map((team) => team.length)).toEqual([4, 3]);
      expect(split.flat().sort()).toEqual(playerIds);
    }
  });

  it("won't start with a team of one", () => {
    expect(apply(initialCharadesState, { type: "begin", teams: [["a", "b", "c"], ["d"]], seed: 1 }).phase).toBe("setup");
  });
});

describe("turns", () => {
  it("alternates teams and rotates actors inside each team", () => {
    const actors: (string | null)[] = [];
    let state = begin("five");
    while (state.phase !== "over") {
      actors.push(state.actorId);
      state = playTurn(state, 0);
    }
    expect(actors).toEqual(["riya", "meera", "anish", "dev", "kabir", "meera", "riya", "dev", "anish", "meera"]);
  });

  it("names the next actor before the turn is finished", () => {
    const recap = apply(begin(), { type: "startActing", now: 0 }, { type: "timeUp" });
    expect(nextActorId(recap)).toBe(apply(recap, { type: "finishTurn", seed: 1 }).actorId);
  });

  it("scores right titles, not skips, and lets mistakes be corrected", () => {
    const recap = apply(
      begin(),
      { type: "startActing", now: 0 },
      { type: "answer", correct: true, now: 5, seed: 2 },
      { type: "answer", correct: false, now: 6, seed: 3 },
      { type: "timeUp" },
    );
    expect(recap.results.map((result) => result.correct)).toEqual([true, false, false]);
    expect(scoresOf(recap)).toEqual([1, 0]);
    expect(scoresOf(apply(recap, { type: "toggleResult", index: 2 }))).toEqual([2, 0]);
    expect(scoresOf(apply(recap, { type: "toggleResult", index: 0 }))).toEqual([0, 0]);
  });

  it("ignores answers while paused and after the time has gone", () => {
    const acting = apply(begin(), { type: "startActing", now: 0 });
    const answer = (now: number) => ({ type: "answer", correct: true, now, seed: 2 }) as const;
    expect(apply(acting, answer(120_000)).results).toEqual([]);
    expect(apply(acting, { type: "pause", now: 5 }, answer(6)).results).toEqual([]);
    expect(apply(acting, { type: "pause", now: 5 }, { type: "unpause", now: 900_000 }, answer(900_001)).results).toHaveLength(1);
  });

  it("repeats no title until the whole category has been used, even across games", () => {
    const size = poolFor("bollywood", "mixed").length;
    const seen: string[] = [];
    let state = apply(begin(), { type: "startActing", now: 0 });
    for (let i = 0; i < size; i++) {
      seen.push(state.title ?? "");
      if (i === 5) state = apply(state, { type: "quit" }, { type: "begin", teams, seed: 4 }, { type: "startActing", now: 0 });
      else state = apply(state, { type: "answer", correct: true, now: 1, seed: i });
    }
    expect(new Set(seen).size).toBe(size);
  });

  it("counts words in a title", () => {
    expect(wordCount(" Dil Chahta  Hai ")).toBe(3);
  });
});

describe("endings", () => {
  it("ends after the same number of turns for both teams", () => {
    expect([5, 6].map((turns) => isGameOver("three", turns, [0, 0]))).toEqual([false, true]);
    expect([9, 10].map((turns) => isGameOver("five", turns, [0, 0]))).toEqual([false, true]);
  });

  it("lets the second team finish the round when the first reaches the target", () => {
    const afterFirst = playTurns(begin("target"), 10);
    expect(afterFirst.phase).toBe("pass");
    const over = playTurns(afterFirst, 11);
    expect(over.phase).toBe("over");
    expect(scoresOf(over)).toEqual([10, 11]);
  });

  it("gives the winners 2 points each, and everyone 1 for a draw", () => {
    expect(gamePoints(teams, [3, 5])).toEqual({ riya: 0, anish: 0, kabir: 0, meera: 2, dev: 2 });
    expect(new Set(Object.values(gamePoints(teams, [4, 4])))).toEqual(new Set([1]));
  });

  it("reports a finished game with what each actor got across", () => {
    const over = playTurns(begin(), 2, 1, 0, 1, 3, 0);
    expect(finishedGame(over)).toEqual({
      facts: { game: "charades", teams, scores: [5, 2], guessedByActor: { riya: 2, meera: 1, anish: 0, dev: 1, kabir: 3 } },
      points: { riya: 2, anish: 2, kabir: 2, meera: 0, dev: 0 },
    });
    expect(finishedGame(begin())).toBeNull();
  });

  it("lets the other team start a rematch, with those who acted least going first", () => {
    const rematch = apply(playTurns(begin("target"), 10, 0), { type: "rematch", seed: 5 });
    expect(rematch).toMatchObject({ phase: "pass", startingTeam: 1, actorId: "dev", turns: [] });
    expect(scoresOf(rematch)).toEqual([0, 0]);
    expect(playTurn(rematch, 0).actorId).toBe("anish");
  });
});

describe("someone leaving", () => {
  it("only lets a player go if their team keeps two", () => {
    expect(idsWhoCanLeave(begin())).toEqual(["riya", "anish", "kabir"]);
    const state = begin();
    expect(apply(state, { type: "leave", playerId: "dev", seed: 1 })).toBe(state);
  });

  it("gives a teammate a new title when the actor leaves, and keeps the score", () => {
    const acting = apply(playTurns(begin(), 2, 1), { type: "startActing", now: 0 });
    const after = apply(acting, { type: "leave", playerId: "anish", seed: 9 });
    expect(after).toMatchObject({ phase: "pass", actorId: "kabir", results: [] });
    expect(after.title).not.toBe(acting.title);
    expect(scoresOf(after)).toEqual([2, 1]);
    expect(after.config.sittingOutIds).toEqual(["anish"]);
  });

  it("carries on with the same turn when someone else leaves", () => {
    const acting = apply(begin(), { type: "startActing", now: 0 });
    const after = apply(acting, { type: "leave", playerId: "kabir", seed: 9 });
    expect(after).toMatchObject({ phase: "act", actorId: "riya", title: acting.title });
  });
});

describe("restoring", () => {
  const reload = (state: CharadesState) => restoreCharadesState(JSON.parse(JSON.stringify(state)));

  it("brings back every stage, with a running turn paused", () => {
    const acting = apply(begin(), { type: "startActing", now: 0 });
    const restored = reload(acting);
    expect(restored).toMatchObject({ phase: "act", title: acting.title, teams });
    expect(restored.clock?.runningSince).toBeNull();
    const recap = apply(acting, { type: "timeUp" });
    const over = playTurns(begin(), 1, 0, 0, 0, 0, 0);
    for (const state of [initialCharadesState, begin(), recap, over]) expect(reload(state)).toEqual(state);
  });

  it("keeps a recap after its actor has left", () => {
    const recap = apply(begin(), { type: "startActing", now: 0 }, { type: "timeUp" }, { type: "leave", playerId: "riya", seed: 1 });
    expect(reload(recap)).toEqual(recap);
  });

  it("returns to setup when the save is damaged", () => {
    expect(restoreCharadesState(null)).toEqual(initialCharadesState);
    expect(restoreCharadesState({ ...begin(), teams: [["riya"], []] }).phase).toBe("setup");
    expect(restoreCharadesState({ ...begin(), turns: [{ team: 4 }] }).phase).toBe("setup");
    expect(restoreCharadesState({ ...begin(), title: null }).phase).toBe("setup");
  });
});
