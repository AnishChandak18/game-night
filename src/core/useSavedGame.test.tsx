import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GameNightProvider } from "./GameNightProvider.tsx";
import { isRecord } from "./isRecord.ts";
import { loadGame, saveCrew, saveGame, saveSettings } from "./storage.ts";
import { defaultSettings } from "./settings.ts";
import { useSavedGame } from "./useSavedGame.ts";

const initialState = { count: 0 };
const restore = (saved: unknown) =>
  isRecord(saved) && typeof saved.count === "number" ? { count: saved.count } : initialState;
const reducer = (state: { count: number }, action: "add" | "nothing") =>
  action === "add" ? { count: state.count + 1 } : state;

function Counter() {
  const { state, dispatch, loaded } = useSavedGame({ gameId: "imposter", reducer, initialState, restore });
  if (!loaded) return null;
  return (
    <button
      type="button"
      onClick={() => {
        dispatch("add");
      }}
    >
      count {state.count}
    </button>
  );
}

async function renderWithSave(crewId: string, state: unknown) {
  await saveCrew({ id: "squad", name: "Squad", players: [], createdAt: 1, updatedAt: 1 });
  await saveSettings({ ...defaultSettings, activeCrewId: "squad" });
  await saveGame({ gameId: "imposter", crewId, updatedAt: 1, state });
  return render(
    <GameNightProvider>
      <Counter />
    </GameNightProvider>,
  );
}

describe("useSavedGame", () => {
  it("resumes a saved game and saves after every action", async () => {
    await renderWithSave("squad", { count: 4 });
    await userEvent.click(await screen.findByRole("button", { name: "count 4" }));
    expect(screen.getByRole("button", { name: "count 5" })).toBeInTheDocument();
    await waitFor(async () => {
      expect((await loadGame("imposter", "squad"))?.state).toEqual({ count: 5 });
    });
  });

  it("starts fresh beside another crew's game, and leaves that game alone", async () => {
    await renderWithSave("family", { count: 4 });
    await userEvent.click(await screen.findByRole("button", { name: "count 0" }));
    await waitFor(async () => {
      expect((await loadGame("imposter", "squad"))?.state).toEqual({ count: 1 });
    });
    expect((await loadGame("imposter", "family"))?.state).toEqual({ count: 4 });
  });

  it("still lets people play when the browser blocks storage", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    render(
      <GameNightProvider>
        <Counter />
      </GameNightProvider>,
    );
    await userEvent.click(await screen.findByRole("button", { name: "count 0" }));
    expect(screen.getByRole("button", { name: "count 1" })).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it("starts fresh when the save is damaged", async () => {
    await renderWithSave("squad", "nonsense");
    expect(await screen.findByRole("button", { name: "count 0" })).toBeInTheDocument();
  });
});
