import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { GameNightProvider } from "../../../core/GameNightProvider.tsx";
import { loadAll, loadRounds, saveCrew, saveGame, saveSettings } from "../../../core/storage.ts";
import { foreheadReducer, initialForeheadState, type ForeheadState } from "../machine.ts";
import { ForeheadGame } from "./ForeheadGame.tsx";

async function seedCrew() {
  await saveCrew({
    id: "squad",
    name: "Squad",
    createdAt: 1,
    updatedAt: 1,
    players: [
      { id: "riya", name: "Riya", colour: "yellow" },
      { id: "anish", name: "Anish", colour: "teal" },
    ],
  });
  await saveSettings({ activeCrewId: "squad", soundOn: false, vibrationOn: false, installHintDismissed: false, howToPlaySeen: ["forehead"] });
}

function renderGame() {
  render(
    <GameNightProvider>
      <MemoryRouter>
        <ForeheadGame />
      </MemoryRouter>
    </GameNightProvider>,
  );
}

describe("ForeheadGame", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks for players when the crew is empty", async () => {
    renderGame();
    expect(await screen.findByRole("link", { name: "Add players" })).toHaveAttribute("href", "/crew");
  });

  it("defaults the guesser to the first player and passes the phone to them", async () => {
    const user = userEvent.setup();
    await seedCrew();
    renderGame();

    const start = await screen.findByRole("button", { name: "Start round for Riya" });
    await user.click(within(screen.getByRole("radiogroup", { name: "Timer" })).getByRole("radio", { name: "30s" }));
    await user.click(start);

    expect(screen.getByRole("heading", { name: "Riya" })).toBeInTheDocument();
    expect(screen.getByText(/Bollywood · Mixed · 30s/)).toBeInTheDocument();
  });

  async function renderInterruptedRound() {
    await seedCrew();
    const interrupted: ForeheadState = {
      ...foreheadReducer(initialForeheadState, { type: "configure", changes: { guesserId: "riya", seconds: 30 } }),
      phase: "play",
      phaseStartedAt: 1,
      endsAt: Date.now() + 30_000,
      word: "Sholay",
      results: [
        { word: "Dangal", correct: true },
        { word: "Lagaan", correct: false },
      ],
    };
    await saveGame({ gameId: "forehead", crewId: "squad", updatedAt: 1, state: interrupted });
    renderGame();
    expect(await screen.findByRole("heading", { name: "Riya's round" })).toBeInTheDocument();
  }

  it("resumes an interrupted round at its summary and saves the score", async () => {
    const user = userEvent.setup();
    await renderInterruptedRound();
    await user.click(screen.getByRole("button", { name: "Lagaan" }));
    expect(screen.getByRole("status", { name: "2 points" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save score" }));
    expect(await screen.findByRole("button", { name: "Start round for Anish" })).toBeInTheDocument();
    expect(screen.getByText("Riya · 2")).toBeInTheDocument();
  });

  it("saves the round and passes straight to the next guesser with the same settings", async () => {
    const user = userEvent.setup();
    await renderInterruptedRound();
    await user.click(screen.getByRole("button", { name: "Save and pass to Anish" }));

    expect(screen.getByRole("heading", { name: "Anish" })).toBeInTheDocument();
    expect(screen.getByText(/Bollywood · Mixed · 30s/)).toBeInTheDocument();
    await vi.waitFor(async () => {
      expect(await loadRounds("squad")).toMatchObject([
        { facts: { game: "forehead", guesserId: "riya", correct: 1, seconds: 30 }, points: { riya: 1 } },
      ]);
    });
    expect((await loadAll()).stats).toMatchObject([{ playerId: "riya", pointsByGame: { forehead: 1 } }]);
  });

  it("keeps no history for a discarded round", async () => {
    const user = userEvent.setup();
    await renderInterruptedRound();
    await user.click(screen.getByRole("button", { name: "Discard round" }));
    expect(await screen.findByRole("button", { name: "Start round for Riya" })).toBeInTheDocument();
    expect(await loadRounds("squad")).toEqual([]);
  });

  function holdPhone(portrait: boolean) {
    let isPortrait = portrait;
    const listeners = new Set<() => void>();
    vi.spyOn(window, "matchMedia").mockImplementation(
      (media) =>
        ({
          get matches() {
            return isPortrait && media.includes("portrait");
          },
          media,
          addEventListener: (_: string, listener: () => void) => listeners.add(listener),
          removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
        }) as unknown as MediaQueryList,
    );
    return () => {
      isPortrait = false;
      act(() => {
        for (const listener of listeners) listener();
      });
    };
  }

  async function startUpright() {
    const user = userEvent.setup();
    const turn = holdPhone(true);
    await seedCrew();
    renderGame();
    await user.click(await screen.findByRole("button", { name: "Start round for Riya" }));
    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(screen.getByRole("heading", { name: "Turn your phone sideways" })).toBeInTheDocument();
    return { user, turn };
  }

  it("holds the countdown until the phone is sideways", async () => {
    const { turn } = await startUpright();
    expect(screen.queryByRole("main", { name: "Forehead round" })).not.toBeInTheDocument();
    turn();
    expect(await screen.findByText("Get ready")).toBeInTheDocument();
  });

  it("can be played upright when the phone won't turn", async () => {
    const { user } = await startUpright();
    await user.click(screen.getByRole("button", { name: "Play upright instead" }));
    expect(screen.getByText("Get ready")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "End round" }));
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
  });
});
