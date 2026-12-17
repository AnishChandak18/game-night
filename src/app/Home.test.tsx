import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { APP_NAME } from "../core/appInfo.ts";
import { GameNightProvider } from "../core/GameNightProvider.tsx";
import { saveCrew, saveSettings } from "../core/storage.ts";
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
    expect(screen.getByRole("region", { name: "Mafia, coming soon" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Forehead/ })).toHaveAttribute("href", "/play/forehead");
    expect(screen.getByRole("group", { name: "Imposter, coming soon" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Dumb Charades, coming soon" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Antakshari, coming after launch" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Add who's playing/ })).toHaveAttribute("href", "/crew");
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
    await saveSettings({ activeCrewId: "squad", soundOn: true, vibrationOn: true, installHintDismissed: false });

    renderHome();

    expect(await screen.findByRole("link", { name: "5 playing tonight. Edit crew" })).toBeInTheDocument();
    expect(screen.getByText(/· Saturday Squad$/)).toBeInTheDocument();
  });
});
