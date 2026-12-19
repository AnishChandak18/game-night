import { foreheadReducer, initialForeheadState } from "./machine.ts";
import { restoreForeheadState } from "./persistence.ts";

describe("restoreForeheadState", () => {
  it("falls back to a fresh game for missing or corrupt data", () => {
    expect(restoreForeheadState(undefined)).toEqual(initialForeheadState);
    expect(restoreForeheadState("nonsense")).toEqual(initialForeheadState);
    expect(restoreForeheadState({ config: null })).toEqual(initialForeheadState);
  });

  it("round-trips a real state through JSON", () => {
    const state = foreheadReducer(initialForeheadState, {
      type: "configure",
      changes: { guesserId: "riya", deckId: "people", difficulty: "hard", seconds: 90 },
    });
    const restored = restoreForeheadState(JSON.parse(JSON.stringify({ ...state, used: { "people:hard": ["Pelé"], "people:mixed": ["Pelé", "Sachin"], food: ["Idli"] } })));
    expect(restored.config).toEqual(state.config);
    expect(restored.used).toEqual({ people: ["Pelé", "Sachin"], food: ["Idli"] });
  });

  it("replaces unknown settings with defaults", () => {
    const restored = restoreForeheadState({
      config: { guesserId: 7, deckId: "cricket", difficulty: "brutal", seconds: 45 },
      phase: "dancing",
      results: [{ word: "Dosa", correct: true }, { word: 3 }],
    });
    expect(restored.config).toEqual({ ...initialForeheadState.config, guesserId: null });
    expect(restored.phase).toBe("setup");
    expect(restored.results).toEqual([{ word: "Dosa", correct: true }]);
  });
});
