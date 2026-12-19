import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { APP_NAME } from "../core/appInfo.ts";
import { GameNightProvider } from "../core/GameNightProvider.tsx";
import { saveCrew, saveGame, saveSettings } from "../core/storage.ts";
import { Home } from "./Home.tsx";

function renderHome() {
  render(
    <GameNightProvider>
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    </GameNightProvider>,
  );
}

describe("Home", () => {
  it("shows the app name, the games and their availability", async () => {
    renderHome();

    expect(screen.getByRole("heading", { level: 1, name: APP_NAME })).toBeInTheDocument();
    expect(document.title).toBe(APP_NAME);
    expect(screen.getByRole("link", { name: /^The big one\s*Mafia/ })).toHaveAttribute("href", "/play/mafia");
    expect(screen.getByRole("link", { name: /Forehead/ })).toHaveAttribute("href", "/play/forehead");
    expect(screen.getByRole("link", { name: /^Imposter/ })).toHaveAttribute("href", "/play/imposter");
    expect(screen.getByRole("link", { name: /Dumb Charades/ })).toHaveAttribute("href", "/play/charades");
    expect(screen.getByRole("group", { name: "Antakshari, coming after launch" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Add who's playing/ })).toHaveAttribute("href", "/crew");
  });

  it("says when Mafia suits the crew's size", async () => {
    await saveCrew({
      id: "seven",
      name: "Seven",
      createdAt: 1,
      updatedAt: 1,
      players: Array.from({ length: 7 }, (_, index) => ({ id: `p${index}`, name: `P${index}`, colour: "yellow" as const })),
    });
    await saveSettings({ activeCrewId: "seven", soundOn: true, vibrationOn: true, installHintDismissed: false, howToPlaySeen: [] });
    renderHome();
    expect(await screen.findByText("Perfect for 7")).toBeInTheDocument();
  });

  it("offers to continue a game only while everyone in it is still here", async () => {
    const players = ["Riya", "Anish"].map((name) => ({ id: name, name, colour: "yellow" as const }));
    await saveCrew({ id: "squad", name: "Squad", createdAt: 1, updatedAt: 1, players });
    await saveSettings({ activeCrewId: "squad", soundOn: true, vibrationOn: true, installHintDismissed: false, howToPlaySeen: [] });
    const save = (gameId: "mafia" | "imposter" | "charades", updatedAt: number, state: object) =>
      saveGame({ gameId, crewId: "squad", updatedAt, state });
    await save("imposter", 1, { phase: "clues", playerIds: ["Riya", "Anish"] });
    await save("mafia", 2, { phase: "over", playerIds: ["Riya", "Anish"] });
    await save("charades", 3, { phase: "act", teams: [["Riya", "Gone"], ["Anish"]] });
    renderHome();
    expect(await screen.findByRole("link", { name: /Continue/ })).toHaveAttribute("href", "/play/imposter");
  });

  it("summarises the active crew", async () => {
    await saveCrew({
      id: "squad",
      name: "Saturday Squad",
      createdAt: 1,
      updatedAt: 1,
      players: ["Riya", "Anish", "Kabir", "Meera", "Dev"].map((name, index) => ({
        id: name,
        name,
        colour: (["yellow", "teal", "violet", "pink"] as const)[index % 4] ?? "yellow",
      })),
    });
    await saveSettings({ activeCrewId: "squad", soundOn: true, vibrationOn: true, installHintDismissed: false, howToPlaySeen: [] });

    renderHome();

    expect(await screen.findByRole("link", { name: "5 playing tonight. Edit crew" })).toBeInTheDocument();
    expect(screen.getByText(/· Saturday Squad$/)).toBeInTheDocument();
  });
});
