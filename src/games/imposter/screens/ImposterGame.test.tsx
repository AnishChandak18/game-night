import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { GameNightProvider } from "../../../core/GameNightProvider.tsx";
import { defaultSettings } from "../../../core/settings.ts";
import { loadAll, loadRounds, saveCrew, saveGame, saveSettings } from "../../../core/storage.ts";
import { pairById, questionPairs } from "../../../decks/questionPairs.ts";
import { imposterReducer, initialImposterState, type ImposterAction, type ImposterState } from "../machine.ts";
import { ImposterGame } from "./ImposterGame.tsx";

const players = [
  { id: "riya", name: "Riya", colour: "yellow" as const },
  { id: "anish", name: "Anish", colour: "teal" as const },
  { id: "kabir", name: "Kabir", colour: "violet" as const },
];
const playerIds = players.map((player) => player.id);

async function renderGame(state?: ImposterState, crewPlayers = players) {
  await saveCrew({ id: "squad", name: "Squad", createdAt: 1, updatedAt: 1, players: crewPlayers });
  await saveSettings({ ...defaultSettings, howToPlaySeen: ["imposter"], activeCrewId: "squad", soundOn: false, vibrationOn: false });
  if (state) await saveGame({ gameId: "imposter", crewId: "squad", updatedAt: 1, state });
  return render(
    <GameNightProvider>
      <MemoryRouter>
        <ImposterGame />
      </MemoryRouter>
    </GameNightProvider>,
  );
}

function stateAfter(mode: "words" | "questions", ...actions: ImposterAction[]) {
  return [
    { type: "configure", changes: { mode } } as const,
    { type: "begin", playerIds, seed: 3 } as const,
    ...actions,
  ].reduce<ImposterState>(imposterReducer, initialImposterState);
}

async function peek() {
  const hold = await screen.findByRole("button", { name: "Hold to open" });
  fireEvent.pointerDown(hold, { pointerId: 1 });
  const secret = document.querySelector("[aria-live]")?.textContent ?? "";
  fireEvent.pointerUp(hold, { pointerId: 1 });
  return secret;
}

const seen: ImposterAction = { type: "seen" };
const wordVote = () => stateAfter("words", seen, seen, seen, { type: "startDiscussion", now: 0 }, { type: "openVote", now: 0 });

describe("ImposterGame", () => {
  beforeAll(() => {
    HTMLElement.prototype.setPointerCapture = vi.fn();
    window.scrollTo = vi.fn();
  });

  it("sends a crew that is too small to add players", async () => {
    await renderGame(undefined, players.slice(0, 2));
    expect(await screen.findByRole("link", { name: "Add players" })).toHaveAttribute("href", "/crew");
    expect(screen.getByRole("status")).toHaveTextContent("Imposter needs 3 to 10 players. You have 2.");
  });

  it("plays a word round where exactly one player is the Imposter", async () => {
    const user = userEvent.setup();
    await renderGame();
    await user.click(await screen.findByRole("button", { name: "Start" }));

    const secrets: string[] = [];
    for (const label of ["Done, pass it on", "Done, pass it on", "Done, start the clues"]) {
      secrets.push(await peek());
      await user.click(screen.getByRole("button", { name: label }));
    }
    expect(secrets.filter((secret) => secret.includes("You are the Imposter"))).toHaveLength(1);
    expect(new Set(secrets).size).toBe(2);

    await user.click(screen.getByRole("button", { name: "Everyone's had a turn" }));
    await user.click(screen.getByRole("button", { name: "Vote out the Imposter" }));
    expect(screen.getByRole("heading", { name: "Point on three" })).toBeInTheDocument();
  });

  it("plays a question round without telling the Imposter, then reveals every answer", async () => {
    const user = userEvent.setup();
    await renderGame();
    await user.click(await screen.findByRole("radio", { name: "Questions" }));
    await user.click(screen.getByRole("button", { name: "Start" }));

    const secrets: string[] = [];
    for (const answer of ["one", "two", "three"]) {
      secrets.push(await peek());
      await user.click(screen.getByRole("button", { name: "Write my answer" }));
      const question = questionPairs.flatMap((pair) => [pair.real.en, pair.imposter.en]).find((text) => secrets.at(-1)?.includes(text)) ?? "";
      expect(question).not.toBe("");
      expect(screen.queryByText(question)).not.toBeInTheDocument();
      const holdQuestion = screen.getByRole("button", { name: "Hold to see the question" });
      fireEvent.pointerDown(holdQuestion, { pointerId: 1 });
      expect(screen.getByRole("heading", { name: question })).toBeInTheDocument();
      fireEvent.pointerUp(holdQuestion, { pointerId: 1 });
      expect(screen.queryByText(question)).not.toBeInTheDocument();
      await user.type(screen.getByRole("textbox", { name: "Your answer" }), answer);
      await user.click(screen.getByRole("button", { name: "Lock it in" }));
      expect(screen.queryByText(answer)).not.toBeInTheDocument();
    }
    expect(secrets.join()).not.toMatch(/imposter/i);
    expect(new Set(secrets).size).toBe(2);

    await user.click(screen.getByRole("button", { name: "Reveal the answers" }));
    for (const answer of ["one", "two", "three"]) expect(screen.getByText(answer)).toBeInTheDocument();
    const shown = screen.getByRole("heading", { level: 1 }).textContent;
    expect(questionPairs.some((pair) => pair.real.en === shown)).toBe(true);
  });

  it("skips from any player back to a sealed screen for the first one", async () => {
    const user = userEvent.setup();
    const state = stateAfter("questions", { type: "answer", text: "4" });
    await renderGame(state);
    expect(await screen.findByRole("heading", { name: "Anish" })).toBeInTheDocument();
    const before = await peek();

    await user.click(screen.getByRole("button", { name: "Write my answer" }));
    await user.click(screen.getByRole("button", { name: "Skip this question" }));
    await user.click(screen.getByRole("button", { name: "Skip it" }));

    expect(screen.getByRole("heading", { name: "Riya" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Write my answer" })).not.toBeInTheDocument();
    expect(await peek()).not.toBe(before);
  });

  it("seals the first player's screen when they skip their own word", async () => {
    const user = userEvent.setup();
    await renderGame(stateAfter("words"));
    await peek();
    await user.click(screen.getByRole("button", { name: "Skip this word" }));
    await user.click(screen.getByRole("button", { name: "Skip it" }));
    expect(screen.getByRole("button", { name: "Hold to open" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /done/i })).not.toBeInTheDocument();
  });

  it("scores a caught imposter's right guess once, and keeps it after a reload", async () => {
    const user = userEvent.setup();
    const state = wordVote();
    const imposterName = players.find((player) => player.id === state.imposterId)?.name ?? "";
    const view = await renderGame(state);

    await user.click(await screen.findByRole("button", { name: imposterName }));
    await user.click(screen.getByRole("button", { name: `Vote out ${imposterName}` }));
    await user.click(screen.getByRole("button", { name: "They got the word" }));
    expect(screen.getByRole("heading", { name: "Imposter caught!" })).toBeInTheDocument();
    expect(screen.getByText(state.prompt ?? "missing")).toBeInTheDocument();

    await vi.waitFor(async () => {
      expect((await loadAll()).stats.map((entry) => entry.pointsByGame.imposter)).toEqual([1, 1, 1]);
    });
    view.unmount();
    render(
      <GameNightProvider>
        <MemoryRouter>
          <ImposterGame />
        </MemoryRouter>
      </GameNightProvider>,
    );
    expect(await screen.findByRole("heading", { name: "Imposter caught!" })).toBeInTheDocument();
    expect((await loadAll()).stats.map((entry) => entry.roundsByGame.imposter)).toEqual([1, 1, 1]);
    expect((await loadRounds("squad")).map((round) => round.facts)).toEqual([
      { game: "imposter", imposterId: state.imposterId, caught: true },
    ]);
  });

  it("shows both questions once the imposter gets away", async () => {
    const user = userEvent.setup();
    const answer: ImposterAction = { type: "answer", text: "2" };
    const state = stateAfter("questions", answer, answer, answer, { type: "startDiscussion", now: 0 }, { type: "openVote", now: 0 });
    await renderGame(state);
    await user.click(await screen.findByRole("button", { name: "It's a tie" }));
    const confirm = screen.getAllByRole("button", { name: "It's a tie" }).at(-1);
    if (!confirm) throw new Error("confirm button missing");
    await user.click(confirm);

    expect(screen.getByRole("heading", { name: "The Imposter got away!" })).toBeInTheDocument();
    const pair = pairById(state.prompt);
    expect(screen.getByText(pair?.real.en ?? "missing")).toBeInTheDocument();
    expect(screen.getByText(pair?.imposter.en ?? "missing")).toBeInTheDocument();
  });

  it("returns to setup if a player was removed from the crew mid-round", async () => {
    await renderGame(stateAfter("words"), [...players.slice(0, 2), { id: "dev", name: "Dev", colour: "pink" as const } as never]);
    expect(await screen.findByRole("button", { name: "Start" })).toBeInTheDocument();
  });
});
