import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { GameNightProvider } from "../../../core/GameNightProvider.tsx";
import { defaultSettings } from "../../../core/settings.ts";
import { loadAll, loadRounds, saveCrew, saveGame, saveSettings } from "../../../core/storage.ts";
import { charadesReducer, initialCharadesState, type CharadesAction, type CharadesState } from "../machine.ts";
import { CharadesGame } from "./CharadesGame.tsx";

const players = [
  { id: "riya", name: "Riya", colour: "yellow" as const },
  { id: "anish", name: "Anish", colour: "teal" as const },
  { id: "kabir", name: "Kabir", colour: "violet" as const },
  { id: "meera", name: "Meera", colour: "pink" as const },
  { id: "dev", name: "Dev", colour: "yellow" as const },
];

async function renderGame(state?: CharadesState, crewPlayers = players) {
  await saveCrew({ id: "squad", name: "Squad", createdAt: 1, updatedAt: 1, players: crewPlayers });
  await saveSettings({ ...defaultSettings, howToPlaySeen: ["charades"], activeCrewId: "squad", soundOn: false, vibrationOn: false });
  if (state) await saveGame({ gameId: "charades", crewId: "squad", updatedAt: 1, state });
  return render(
    <GameNightProvider>
      <MemoryRouter>
        <CharadesGame />
      </MemoryRouter>
    </GameNightProvider>,
  );
}

function stateAfter(...actions: CharadesAction[]): CharadesState {
  const begin: CharadesAction = { type: "begin", teams: [["riya", "anish", "kabir"], ["meera", "dev"]], seed: 3 };
  return [begin, ...actions].reduce(charadesReducer, initialCharadesState);
}

const startActing: CharadesAction = { type: "startActing", now: 0 };

describe("CharadesGame", () => {
  beforeAll(() => {
    HTMLElement.prototype.setPointerCapture = vi.fn();
    window.scrollTo = vi.fn();
  });

  it("sends a crew that is too small to add players", async () => {
    await renderGame(undefined, players.slice(0, 3));
    expect(await screen.findByRole("link", { name: "Add players" })).toHaveAttribute("href", "/crew");
  });

  it("splits the crew, and blocks Start while a team is too small", async () => {
    const user = userEvent.setup();
    await renderGame();
    const pink = await screen.findByRole("region", { name: "Team Pink" });
    await waitFor(() => {
      expect(within(pink).getAllByRole("button")).toHaveLength(2);
    });
    const [first] = within(pink).getAllByRole("button");
    if (first) await user.click(first);
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
    expect(screen.getByText("Each team needs at least 2 players.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Shuffle teams" }));
    expect(screen.getByRole("button", { name: "Start" })).toBeEnabled();
  });

  it("shows the title only while it is held, and scores the answer", async () => {
    const user = userEvent.setup();
    const state = stateAfter();
    const title = state.title ?? "";
    await renderGame(state);
    const hold = await screen.findByRole("button", { name: "Hold to open" });
    expect(screen.queryByText(title)).not.toBeInTheDocument();
    fireEvent.pointerDown(hold, { pointerId: 1 });
    expect(screen.getByText(title)).toBeInTheDocument();
    fireEvent.pointerUp(hold, { pointerId: 1 });
    await user.click(screen.getByRole("button", { name: "Start acting" }));

    expect(screen.queryByText(title)).not.toBeInTheDocument();
    const holdAgain = screen.getByRole("button", { name: "Hold to see the title" });
    fireEvent.pointerDown(holdAgain, { pointerId: 1 });
    expect(screen.getByText(title)).toBeInTheDocument();
    fireEvent.pointerUp(holdAgain, { pointerId: 1 });
    expect(screen.queryByText(title)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Got it" }));
    expect(screen.getByRole("list", { name: "Scores" })).toHaveTextContent("Team Yellow1Team Pink0");
  });

  it("comes back from a reload paused, with the title hidden", async () => {
    const user = userEvent.setup();
    const state = stateAfter(startActing);
    await renderGame(state);
    expect(await screen.findByText("The clock is paused.")).toBeInTheDocument();
    expect(screen.queryByText(state.title ?? "")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Got it" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Carry on" }));
    expect(screen.getByRole("button", { name: "Got it" })).toBeInTheDocument();
  });

  it("ends the turn when the time runs out", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await renderGame(stateAfter(startActing, { type: "pause", now: 119_000 }));
      fireEvent.click(await screen.findByRole("button", { name: "Carry on" }));
      await act(() => vi.advanceTimersByTimeAsync(1_500));
      expect(await screen.findByRole("heading", { name: "Time's up!" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Pass to Meera" })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("counts a finished game once, including a last correction", async () => {
    const user = userEvent.setup();
    const emptyTurn: CharadesAction[] = [startActing, { type: "timeUp" }, { type: "finishTurn", seed: 1 }];
    const state = stateAfter(...Array.from({ length: 5 }, () => emptyTurn).flat(), startActing, { type: "timeUp" });
    const view = await renderGame(state);
    await user.click(await screen.findByRole("button", { name: state.results[0]?.title ?? "" }));
    await user.dblClick(screen.getByRole("button", { name: "See who won" }));
    expect(screen.getByRole("heading", { name: "Team Pink wins!" })).toBeInTheDocument();

    await waitFor(async () => {
      expect(await loadRounds("squad")).toHaveLength(1);
    });
    const { stats } = await loadAll();
    expect(stats.find((stat) => stat.playerId === "meera")?.pointsByGame.charades).toBe(2);
    view.unmount();
    render(
      <GameNightProvider>
        <MemoryRouter>
          <CharadesGame />
        </MemoryRouter>
      </GameNightProvider>,
    );
    expect(await screen.findByRole("heading", { name: "Team Pink wins!" })).toBeInTheDocument();
    expect(await loadRounds("squad")).toHaveLength(1);
  });

  it("plays on when someone from a team of three leaves", async () => {
    const user = userEvent.setup();
    await renderGame(stateAfter(startActing));
    await user.click(await screen.findByRole("button", { name: "End this game" }));
    await user.click(screen.getByRole("button", { name: "Someone's leaving" }));
    expect(screen.queryByRole("button", { name: "Dev" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Riya" }));
    await user.click(screen.getByRole("button", { name: "Play on without Riya" }));
    expect(screen.getByRole("heading", { name: "Anish" })).toBeInTheDocument();
  });
});
