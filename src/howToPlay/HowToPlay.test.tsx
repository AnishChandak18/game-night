import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GameNightProvider } from "../core/GameNightProvider.tsx";
import { useGameNight } from "../core/gameNightContext.ts";
import { loadAll } from "../core/storage.ts";
import { howToPlayCards, type LaunchGameId } from "./cards.ts";
import { HowToPlay } from "./HowToPlay.tsx";

function LoadStatusLabel() {
  return <output>{useGameNight().status}</output>;
}

const gameIds = Object.keys(howToPlayCards) as LaunchGameId[];

async function renderCards(gameId: LaunchGameId) {
  const view = render(
    <GameNightProvider>
      <HowToPlay gameId={gameId} />
      <LoadStatusLabel />
    </GameNightProvider>,
  );
  await screen.findByText("ready");
  await act(() => Promise.resolve());
  return view;
}

async function expectSaved(seen: LaunchGameId[]) {
  await vi.waitFor(async () => {
    expect((await loadAll()).settings.howToPlaySeen).toEqual(seen);
  });
}

describe("HowToPlay", () => {
  it.each(gameIds)("walks through three cards for %s", async (gameId) => {
    const user = userEvent.setup();
    await renderCards(gameId);
    const cards = howToPlayCards[gameId];
    expect(cards).toHaveLength(3);
    for (const [index, card] of cards.entries()) {
      expect(screen.getByRole("heading", { level: 3, name: card.title })).toBeInTheDocument();
      expect(screen.getByText(card.text)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: index === 2 ? "Got it" : "Next" }));
    }
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await expectSaved([gameId]);
  });

  it("opens by itself once for each game, and from the button after that", async () => {
    const user = userEvent.setup();
    const first = await renderCards("mafia");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Skip" }));
    await expectSaved(["mafia"]);
    first.unmount();

    const second = await renderCards("mafia");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "How to play" }));
    expect(screen.getByRole("heading", { name: "Find the Mafia" })).toBeInTheDocument();
    second.unmount();

    await renderCards("imposter");
    expect(screen.getByRole("dialog", { name: "How to play Imposter" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Skip" }));
    await expectSaved(["mafia", "imposter"]);
  });

  it("works from the keyboard, announces each card, and closes with Escape", async () => {
    const user = userEvent.setup();
    await renderCards("charades");
    screen.getByRole("button", { name: "Next" }).focus();
    await user.keyboard("{Enter}");
    const second = screen.getByRole("heading", { name: "Only the actor looks" });
    expect(second.closest("[aria-live=polite]")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    await expectSaved(["charades"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
