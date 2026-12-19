import {
  finishedGame,
  idsWithRole,
  initialMafiaState,
  livingIds,
  mafiaReducer,
  pickableIds,
  winnerOf,
  type MafiaAction,
  type MafiaState,
} from "./machine.ts";
import { cueFor } from "./narration.ts";
import { restoreMafiaState } from "./persistence.ts";
import { gamePoints, maxMafiaCount, roleMix, winnerAmong, type NightRole } from "./rules.ts";

const suggested = { mafiaCount: null, withDoctor: true, withDetective: true };
const seats = (count: number) => Array.from({ length: count }, (_, index) => `p${index}`);

function run(state: MafiaState, ...actions: MafiaAction[]) {
  return actions.reduce(mafiaReducer, state);
}

function atDusk(count = 7, changes = {}) {
  const playerIds = seats(count);
  return run(
    initialMafiaState,
    { type: "configure", changes },
    { type: "begin", playerIds, seed: 4 },
    ...playerIds.map((): MafiaAction => ({ type: "seen" })),
  );
}

function first(state: MafiaState, role: Parameters<typeof idsWithRole>[1]) {
  const id = idsWithRole(state, role).find((candidate) => livingIds(state).includes(candidate));
  if (!id) throw new Error(`no living ${role}`);
  return id;
}

function playNight(dusk: MafiaState, picks: Partial<Record<NightRole, string>>) {
  let state = run(dusk, { type: "startNight" });
  while (state.phase === "night") {
    if (state.night?.stage === "asleep") state = run(state, { type: "wake" });
    else if (state.night?.stage === "checked") state = run(state, { type: "closeCheck" });
    else {
      const step = state.night?.step;
      const pick = step ? (picks[step] ?? pickableIds(state, step)[0]) : undefined;
      const next = pick ? run(state, { type: "pick", playerId: pick }) : state;
      if (next === state) throw new Error(`pick refused for ${String(step)}`);
      state = next;
    }
  }
  return state;
}

function voteOut(dawn: MafiaState, playerId: string | null) {
  return run(dawn, { type: "continue", now: 0 }, { type: "openVote", now: 0 }, { type: "vote", playerId });
}

describe("role mix", () => {
  it.each([
    [6, 1, 3],
    [7, 1, 4],
    [8, 1, 5],
    [9, 1, 6],
    [10, 2, 6],
    [11, 2, 7],
    [12, 2, 8],
  ])("suggests a mix for %i players", (count, mafia, villager) => {
    expect(roleMix(count, suggested)).toEqual({ mafia, doctor: 1, detective: 1, villager });
  });

  it("keeps Mafia in the minority whatever is asked for", () => {
    for (let count = 6; count <= 12; count += 1) {
      const mix = roleMix(count, { ...suggested, mafiaCount: 99 });
      expect(mix.mafia).toBe(maxMafiaCount(count));
      expect(mix.mafia).toBeLessThan(count - mix.mafia);
      expect(mix.mafia + mix.doctor + mix.detective + mix.villager).toBe(count);
    }
  });

  it("deals exactly that mix", () => {
    const state = atDusk(12);
    expect(idsWithRole(state, "mafia")).toHaveLength(2);
    expect(idsWithRole(state, "doctor")).toHaveLength(1);
    expect(idsWithRole(state, "detective")).toHaveLength(1);
    expect(idsWithRole(state, "villager")).toHaveLength(8);
  });
});

describe("night", () => {
  it("calls Mafia, Doctor and Detective in turn, with eyes closed between them", () => {
    let state = run(atDusk(), { type: "startNight" });
    expect(state.night).toMatchObject({ stage: "asleep", step: "mafia", closingRole: null });
    state = run(state, { type: "wake" }, { type: "pick", playerId: first(state, "villager") });
    expect(state.night).toMatchObject({ stage: "asleep", step: "doctor", closingRole: "mafia" });
    state = run(state, { type: "wake" }, { type: "pick", playerId: first(state, "doctor") });
    expect(state.night).toMatchObject({ stage: "asleep", step: "detective", closingRole: "doctor" });
    state = run(state, { type: "wake" }, { type: "pick", playerId: first(state, "mafia") });
    expect(state.night).toMatchObject({ stage: "checked", step: "detective" });
    expect(cueFor(state, (id) => id)).toBeNull();
    state = run(state, { type: "closeCheck" });
    expect(state.night).toMatchObject({ stage: "asleep", step: null, closingRole: "detective" });
    expect(run(state, { type: "wake" }).phase).toBe("dawn");
  });

  it("takes out the Mafia's target, unless the Doctor protects them", () => {
    const dusk = atDusk();
    const victim = first(dusk, "villager");
    expect(playNight(dusk, { mafia: victim, doctor: first(dusk, "doctor") })).toMatchObject({
      lastOutId: victim,
      outIds: [victim],
    });
    expect(playNight(dusk, { mafia: victim, doctor: victim })).toMatchObject({ lastOutId: null, outIds: [] });
  });

  it("refuses picks that break the rules", () => {
    const awake = run(atDusk(), { type: "startNight" }, { type: "wake" });
    expect(run(awake, { type: "pick", playerId: first(awake, "mafia") })).toBe(awake);
    expect(run(awake, { type: "pick", playerId: "stranger" })).toBe(awake);
    expect(pickableIds(awake, "detective")).not.toContain(first(awake, "detective"));
    expect(pickableIds(awake, "doctor")).toContain(first(awake, "doctor"));
  });

  it("stops the Doctor protecting the same person two nights running, but not later", () => {
    const dusk = atDusk(12);
    const favourite = first(dusk, "doctor");
    const secondDusk = run(voteOut(playNight(dusk, { doctor: favourite }), null), { type: "continue", now: 0 });
    expect(secondDusk).toMatchObject({ phase: "dusk", dayNumber: 2 });
    expect(pickableIds(secondDusk, "doctor")).not.toContain(favourite);
    const other = first(secondDusk, "detective");
    const thirdDusk = run(voteOut(playNight(secondDusk, { doctor: other }), null), { type: "continue", now: 0 });
    expect(pickableIds(thirdDusk, "doctor")).toContain(favourite);
  });

  it("does not call roles that are out or not in the game", () => {
    const dusk = atDusk();
    const doctor = first(dusk, "doctor");
    const dawn = playNight(dusk, { mafia: doctor, doctor: first(dusk, "detective") });
    const next = run(voteOut(dawn, null), { type: "continue", now: 0 }, { type: "startNight" }, { type: "wake" });
    expect(run(next, { type: "pick", playerId: first(next, "villager") }).night?.step).toBe("detective");

    const plain = run(atDusk(7, { withDoctor: false, withDetective: false }), { type: "startNight" }, { type: "wake" });
    expect(run(plain, { type: "pick", playerId: first(plain, "villager") }).night?.step).toBeNull();
  });
});

describe("day and winning", () => {
  it("discusses, votes, then night falls again", () => {
    const dawn = playNight(atDusk(9), {});
    const discussing = run(dawn, { type: "continue", now: 500 });
    expect(discussing).toMatchObject({ phase: "discuss", clock: { remainingMs: 180_000, runningSince: 500 } });
    const verdict = voteOut(dawn, null);
    expect(verdict).toMatchObject({ phase: "verdict", lastOutId: null, outIds: dawn.outIds });
    expect(run(verdict, { type: "continue", now: 0 }).phase).toBe("dusk");
  });

  it("ends when the last Mafia is voted out", () => {
    const dawn = playNight(atDusk(6), {});
    const verdict = voteOut(dawn, first(dawn, "mafia"));
    expect(verdict.phase).toBe("verdict");
    const over = run(verdict, { type: "continue", now: 0 });
    expect(over.phase).toBe("over");
    expect(winnerOf(over)).toBe("village");
  });

  it("judges the winner by who is left", () => {
    expect(winnerAmong(["villager", "doctor"])).toBe("village");
    expect(winnerAmong(["mafia", "villager"])).toBe("mafia");
    expect(winnerAmong(["mafia", "villager", "doctor"])).toBeNull();
  });

  it("gives 2 points to the whole winning side, including players who are out", () => {
    const roleById = { a: "mafia", b: "doctor", c: "villager" } as const;
    expect(gamePoints(roleById, "village")).toEqual({ a: 0, b: 2, c: 2 });
    expect(gamePoints(roleById, "mafia")).toEqual({ a: 2, b: 0, c: 0 });
  });

  it("always reaches a winner, whatever the table picks", () => {
    for (let game = 0; game < 200; game += 1) {
      const playerIds = seats(6 + (game % 7));
      let state = run(initialMafiaState, { type: "begin", playerIds, seed: game });
      state = run(state, ...playerIds.map((): MafiaAction => ({ type: "seen" })));
      let days = 0;
      while (state.phase !== "over") {
        const dusk = state;
        const choose = (role: NightRole) => {
          const options = pickableIds(dusk, role);
          return options[(game * 7 + days * 3) % options.length] ?? "";
        };
        let dawn = playNight(dusk, { mafia: choose("mafia"), doctor: choose("doctor"), detective: choose("detective") });
        dawn = run(dawn, { type: "continue", now: 0 });
        if (dawn.phase === "over") {
          state = dawn;
          break;
        }
        const living = livingIds(dawn);
        const vote = living[(game + days) % living.length] ?? null;
        state = run(dawn, { type: "openVote", now: 0 }, { type: "vote", playerId: vote }, { type: "continue", now: 0 });
        days += 1;
        expect(days).toBeLessThan(13);
      }
      expect(winnerOf(state)).not.toBeNull();
      const rematch = run(state, { type: "rematch", seed: game + 1 });
      expect(rematch).toMatchObject({ phase: "roles", playerIds, outIds: [], dayNumber: 1 });
    }
  });
});

describe("restoreMafiaState", () => {
  const reload = (state: unknown) => restoreMafiaState(JSON.parse(JSON.stringify(state)));

  it("pauses the night at the same step, keeping earlier picks", () => {
    const asleep = run(atDusk(), { type: "startNight" }, { type: "wake" });
    const picked = run(asleep, { type: "pick", playerId: first(asleep, "villager") }, { type: "wake" });
    const restored = reload(picked);
    expect(restored.night).toEqual({ stage: "paused", step: "doctor", closingRole: null, picks: picked.night?.picks });
    expect(run(restored, { type: "wake" })).toBe(restored);
    expect(run(restored, { type: "resumeNight" }, { type: "wake" }).night).toMatchObject({ stage: "awake", step: "doctor" });
  });

  it("does not give the Detective a second check after a reload", () => {
    let state = run(atDusk(7, { withDoctor: false }), { type: "startNight" }, { type: "wake" });
    state = run(state, { type: "pick", playerId: first(state, "villager") }, { type: "wake" });
    state = run(state, { type: "pick", playerId: first(state, "mafia") });
    const resumed = run(reload(state), { type: "resumeNight" }, { type: "wake" });
    expect(resumed.night).toMatchObject({ stage: "recalled", picks: state.night?.picks });
    expect(cueFor(resumed, (id) => id)?.text).toMatch(/^Detective, open your eyes/);
    expect(run(resumed, { type: "closeCheck" }).night).toMatchObject({ stage: "asleep", step: null });
  });

  it("resumes other phases as they were", () => {
    const dawn = playNight(atDusk(), {});
    expect(reload(dawn)).toEqual(dawn);
    const halfway = run(initialMafiaState, { type: "begin", playerIds: seats(6), seed: 1 }, { type: "seen" });
    expect(reload(halfway)).toEqual(halfway);
  });

  it("falls back to setup when the game is damaged, keeping settings", () => {
    const dusk = atDusk(7, { seconds: 300 });
    for (const damage of [{ roleById: {} }, { playerIds: null }, { phase: "night", night: null }, { passIndex: 50 }]) {
      const restored = reload({ ...dusk, ...damage });
      expect(restored.phase).toBe("setup");
      expect(restored.config.seconds).toBe(300);
    }
    expect(restoreMafiaState(7)).toEqual(initialMafiaState);
  });
});

describe("changing your mind and leaving early", () => {
  const voting = (count = 9) => {
    const dawn = playNight(atDusk(count), {});
    return run(dawn, { type: "continue", now: 0 }, { type: "openVote", now: 60_000 });
  };

  it("goes back from the vote with the time that was left", () => {
    const back = run(voting(), { type: "backToDiscussion", now: 90_000 });
    expect(back).toMatchObject({ phase: "discuss", clock: { remainingMs: 120_000, runningSince: 90_000 } });
  });

  it("lets someone go, then carries on the same day's discussion", () => {
    const vote = voting();
    const leaver = first(vote, "villager");
    const gone = run(vote, { type: "leave", playerId: leaver, now: 60_000 });
    expect(gone).toMatchObject({ phase: "verdict", hadToGo: true, lastOutId: leaver, firstExit: vote.firstExit });
    expect(cueFor(gone, (id) => id)?.text).toContain("had to go");
    expect(restoreMafiaState(structuredClone(gone))).toEqual(gone);
    const back = run(gone, { type: "continue", now: 70_000 });
    expect(back).toMatchObject({ phase: "discuss", dayNumber: 1, hadToGo: false, clock: { remainingMs: 120_000 } });
    expect(livingIds(back)).not.toContain(leaver);
  });

  it("ends the game when the last Mafia goes home", () => {
    const vote = voting();
    const gone = run(vote, { type: "leave", playerId: first(vote, "mafia"), now: 0 }, { type: "continue", now: 0 });
    expect(gone.phase).toBe("over");
    expect(winnerOf(gone)).toBe("village");
  });

  it("only lets people still in leave, and only by day", () => {
    const dusk = atDusk();
    expect(run(dusk, { type: "leave", playerId: first(dusk, "villager"), now: 0 })).toBe(dusk);
    const vote = voting();
    expect(run(vote, { type: "leave", playerId: vote.outIds[0] ?? "", now: 0 })).toBe(vote);
  });

  it("leaves them out of the rematch, or returns to setup when too few are left", () => {
    for (const [count, phase] of [[9, "roles"], [6, "setup"]] as const) {
      const vote = voting(count);
      const leaver = first(vote, "mafia");
      const over = run(vote, { type: "leave", playerId: leaver, now: 0 }, { type: "continue", now: 0 });
      const rematch = run(over, { type: "rematch", seed: 1 });
      expect(rematch.phase).toBe(phase);
      expect(rematch.playerIds).not.toContain(leaver);
      expect(rematch.config.sittingOutIds).toEqual([leaver]);
    }
  });
});

describe("what a finished game remembers", () => {
  it("nothing until somebody has won", () => {
    expect(finishedGame(atDusk())).toBeNull();
  });

  it("who left first, and how, across quiet nights", () => {
    const dusk = atDusk();
    const saved = first(dusk, "villager");
    const quiet = voteOut(playNight(dusk, { mafia: saved, doctor: saved }), null);
    expect(quiet.firstExit).toBeNull();
    const secondDusk = run(quiet, { type: "continue", now: 0 });
    const doctor = first(dusk, "doctor");
    const dawn = playNight(secondDusk, { mafia: saved, doctor });
    expect(dawn.firstExit).toEqual({ playerId: saved, day: 2, cause: "night" });
    expect(voteOut(dawn, doctor).firstExit).toEqual(dawn.firstExit);
  });

  it("each Mafia the Detective found, once", () => {
    const dusk = atDusk();
    const mafia = first(dusk, "mafia");
    let state = voteOut(playNight(dusk, { detective: mafia }), null);
    state = playNight(run(state, { type: "continue", now: 0 }), { detective: mafia });
    expect(state.checkedIds).toEqual([mafia, mafia]);
    const mafiaIds = idsWithRole(state, "mafia");
    const over = { ...state, outIds: mafiaIds };
    expect(finishedGame(over)?.facts).toMatchObject({ winner: "village", mafiaIds, mafiaFound: 1 });
  });

  it("survives a reload, and copes with a game saved before this was recorded", () => {
    const dawn = playNight(atDusk(), { mafia: first(atDusk(), "villager"), doctor: first(atDusk(), "doctor") });
    expect(restoreMafiaState(structuredClone(dawn))).toMatchObject({
      firstExit: dawn.firstExit,
      checkedIds: dawn.checkedIds,
    });
    const { firstExit, checkedIds, ...older } = dawn;
    expect([firstExit, checkedIds.length]).toEqual([dawn.firstExit, 1]);
    expect(restoreMafiaState(older)).toMatchObject({ phase: "dawn", firstExit: null, checkedIds: [] });
  });
});
