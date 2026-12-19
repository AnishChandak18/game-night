import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { GameNightProvider } from "../../../core/GameNightProvider.tsx";
import { defaultSettings } from "../../../core/settings.ts";
import { loadAll, loadGame, loadRounds, saveCrew, saveGame, saveSettings } from "../../../core/storage.ts";
import { idsWithRole, initialMafiaState, mafiaReducer, type MafiaAction, type MafiaState } from "../machine.ts";
import { MafiaGame } from "./MafiaGame.tsx";
import { SETTLE_MS } from "./useNarration.ts";

const names = ["Riya", "Anish", "Kabir", "Meera", "Dev", "Sana"];
const players = names.map((name) => ({ id: name.toLowerCase(), name, colour: "yellow" as const }));
const playerIds = players.map((player) => player.id);
const nameOf = (id: string | undefined) => players.find((player) => player.id === id)?.name ?? "missing";

const dealt: MafiaAction[] = [
  { type: "begin", playerIds, seed: 2 },
  ...playerIds.map((): MafiaAction => ({ type: "seen" })),
];
const stateAfter = (...actions: MafiaAction[]) => actions.reduce(mafiaReducer, initialMafiaState);

async function renderGame(state?: MafiaState, soundOn = false) {
  await saveCrew({ id: "squad", name: "Squad", createdAt: 1, updatedAt: 1, players });
  await saveSettings({ ...defaultSettings, howToPlaySeen: ["mafia"], activeCrewId: "squad", soundOn, vibrationOn: false });
  if (state) await saveGame({ gameId: "mafia", crewId: "squad", updatedAt: 1, state });
  return render(
    <GameNightProvider>
      <MemoryRouter>
        <MafiaGame />
      </MemoryRouter>
    </GameNightProvider>,
  );
}

const click = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));

describe("MafiaGame", () => {
  beforeAll(() => {
    HTMLElement.prototype.setPointerCapture = vi.fn();
    window.scrollTo = vi.fn();
  });

  it("explains how to play when the app cannot speak", async () => {
    await renderGame();
    expect(await screen.findByText(/Sound is off, so the app can't narrate/)).toBeInTheDocument();
    expect(screen.getByText(/Suggested for 6 players: 1/)).toBeInTheDocument();
  });

  it("waits for the phone's voices before asking for a reader", async () => {
    vi.stubGlobal("SpeechSynthesisUtterance", vi.fn());
    vi.stubGlobal("speechSynthesis", { getVoices: () => [], addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await renderGame(undefined, true);
      expect(await screen.findByRole("button", { name: "Deal the roles" })).toBeInTheDocument();
      expect(screen.queryByText(/no voice for the narrator/)).not.toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(4000));
      expect(screen.getByText(/no voice for the narrator/)).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("shows each player their role in private", async () => {
    await renderGame();
    await userEvent.click(await screen.findByRole("button", { name: "Deal the roles" }));
    const seenRoles: string[] = [];
    for (const name of names) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
      const hold = screen.getByRole("button", { name: "Hold to open" });
      fireEvent.pointerDown(hold, { pointerId: 1 });
      seenRoles.push(/Mafia|the Doctor|the Detective|a Villager/.exec(document.querySelector("[aria-live]")?.textContent ?? "")?.[0] ?? "");
      fireEvent.pointerUp(hold, { pointerId: 1 });
      await click(/done, pass it on|everyone's ready/i);
    }
    expect(seenRoles.sort()).toEqual(["Mafia", "a Villager", "a Villager", "a Villager", "the Detective", "the Doctor"]);
    expect(screen.getByRole("heading", { name: "Night is falling" })).toBeInTheDocument();
  });

  it("plays a whole game with someone reading aloud, and scores it once", async () => {
    const state = stateAfter(...dealt);
    const [mafia] = idsWithRole(state, "mafia");
    const [doctor] = idsWithRole(state, "doctor");
    const [victim] = idsWithRole(state, "villager");
    await renderGame(state);

    await userEvent.click(await screen.findByRole("button", { name: "Start the night" }));
    expect(screen.getByText("Everyone, close your eyes.")).toBeInTheDocument();
    await click("Hand the phone to the Mafia");
    for (const name of names) expect(screen.getByRole("button", { name })).toBeInTheDocument();
    await click(nameOf(mafia));
    expect(screen.getByRole("status")).toHaveTextContent(`${nameOf(mafia)} is on your side.`);
    expect(screen.getByRole("button", { name: "Tap a name" })).toBeDisabled();
    await click(nameOf(victim));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await click(`Take out ${nameOf(victim)}`);
    expect(screen.queryByText(nameOf(victim))).not.toBeInTheDocument();

    await click("Hand the phone to the Doctor");
    await click(nameOf(doctor));
    await click(`Protect ${nameOf(doctor)}`);
    await click("Hand the phone to the Detective");
    await click(nameOf(mafia));
    await click(`Check ${nameOf(mafia)}`);
    expect(screen.getByRole("heading", { name: `${nameOf(mafia)} is Mafia` })).toBeInTheDocument();
    await click("Got it");
    await click("Show what happened");

    expect(screen.getByRole("heading", { name: `${nameOf(victim)} is out` })).toBeInTheDocument();
    await click("Argue it out");
    expect(screen.getByText(/1 Mafia is still hiding among the 5 of you/)).toBeInTheDocument();
    await click("Time to vote");
    expect(screen.queryByRole("button", { name: nameOf(victim) })).not.toBeInTheDocument();
    await click(nameOf(mafia));
    await click(`Vote out ${nameOf(mafia)}`);
    await click("See who won");

    expect(screen.getByRole("heading", { name: "The village wins!" })).toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Everyone's role" })).getAllByText("+2")).toHaveLength(5);
    await vi.waitFor(async () => {
      const points = Object.fromEntries((await loadAll()).stats.map((entry) => [entry.playerId, entry.pointsByGame.mafia]));
      expect(points).toEqual(Object.fromEntries(playerIds.map((id) => [id, id === mafia ? 0 : 2])));
    });
    expect((await loadRounds("squad")).map((round) => round.facts)).toEqual([
      {
        game: "mafia",
        winner: "village",
        mafiaIds: [mafia],
        outIds: [victim, mafia],
        firstExit: { playerId: victim, day: 1, cause: "night" },
        detectiveId: idsWithRole(state, "detective")[0],
        mafiaFound: 1,
      },
    ]);
    await click("Play again");
    expect(screen.getByRole("button", { name: "Hold to open" })).toBeInTheDocument();
  });

  it("plays on when someone has to leave during the discussion", async () => {
    const dawn = { ...stateAfter(...dealt), phase: "dawn" as const };
    const [villager] = idsWithRole(dawn, "villager");
    await renderGame(mafiaReducer(dawn, { type: "continue", now: Date.now() }));
    await userEvent.click(await screen.findByRole("button", { name: "End this game" }));
    await click("Someone's leaving");
    await click(nameOf(villager));
    await click(`Play on without ${nameOf(villager)}`);
    expect(screen.getByText(new RegExp(`${nameOf(villager)} had to go`))).toBeInTheDocument();
    await click("Back to the discussion");
    expect(screen.getByText(/among the 5 of you/)).toBeInTheDocument();
  });

  it("never reopens on a secret after a reload at night", async () => {
    const atCheck = stateAfter(...dealt, { type: "startNight" }, { type: "wake" });
    await renderGame(atCheck);
    expect(await screen.findByRole("heading", { name: "The night was paused" })).toBeInTheDocument();
    expect(screen.queryByText("Who goes tonight?")).not.toBeInTheDocument();
    await click("Continue the night");
    await click("Hand the phone to the Mafia");
    expect(screen.getByRole("heading", { name: "Who goes tonight?" })).toBeInTheDocument();
  });

  it("narrates and wakes the next role by itself when the phone can speak", async () => {
    const spoken: string[] = [];
    const ends: (() => void)[] = [];
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      vi.fn(function Utterance(this: { text: string }, text: string) {
        this.text = text;
      }),
    );
    vi.stubGlobal("speechSynthesis", {
      getVoices: () => [{ lang: "en-IN", localService: true }],
      speak: (utterance: { text: string; onend?: () => void }) => {
        if (!utterance.text.trim()) return;
        spoken.push(utterance.text);
        ends.push(() => utterance.onend?.());
      },
      cancel: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    await renderGame(stateAfter(...dealt), true);
    const start = await screen.findByRole("button", { name: "Start the night" });

    vi.useFakeTimers();
    fireEvent.click(start);
    expect(spoken).toEqual(["Everyone, close your eyes."]);
    expect(screen.getByRole("heading", { name: "Eyes closed" })).toBeInTheDocument();
    await act(async () => {
      ends[0]?.();
      await vi.advanceTimersByTimeAsync(SETTLE_MS - 100);
    });
    expect(screen.getByRole("heading", { name: "Eyes closed" })).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(screen.getByRole("heading", { name: "Who goes tonight?" })).toBeInTheDocument();
    expect(spoken[1]).toMatch(/^Mafia, open your eyes/);
    vi.useRealTimers();
    vi.unstubAllGlobals();
    expect(await loadGame("mafia", "squad")).toBeDefined();
  });
});
