import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { GameNightProvider } from "../core/GameNightProvider.tsx";
import { defaultSettings } from "../core/settings.ts";
import { loadAll, saveCrew, saveGame, saveSettings } from "../core/storage.ts";
import { Crew } from "./Crew.tsx";

function renderCrew() {
  return render(
    <GameNightProvider>
      <MemoryRouter>
        <Crew />
      </MemoryRouter>
    </GameNightProvider>,
  );
}

async function addPlayers(user: ReturnType<typeof userEvent.setup>, names: string[]) {
  await user.click(screen.getByRole("button", { name: "Add player" }));
  const dialog = screen.getByRole("dialog", { name: "Add a player" });
  for (const name of names) {
    await user.type(within(dialog).getByLabelText("Name"), name);
    await user.click(within(dialog).getByRole("button", { name: "Add" }));
  }
  await user.click(within(dialog).getByRole("button", { name: "Done" }));
}

function playerNames() {
  return within(screen.getByRole("list", { name: "Players" }))
    .getAllByRole("button")
    .map((button) => button.textContent)
    .filter((text) => text !== "Add player");
}

async function settle() {
  await waitFor(async () => {
    expect((await loadAll()).crews.length).toBeGreaterThan(0);
  });
}

describe("Crew setup", () => {
  it("adds players into a new crew and keeps them after a reload", async () => {
    const user = userEvent.setup();
    const { unmount } = renderCrew();

    await addPlayers(user, ["Riya", "Anish", "Kabir"]);
    expect(playerNames()).toEqual(["RRiya", "AAnish", "KKabir"]);
    expect(screen.getByRole("radio", { name: "My crew" })).toBeChecked();

    await settle();
    unmount();
    renderCrew();

    expect(await screen.findByRole("button", { name: /^Riya/ })).toBeInTheDocument();
    expect(playerNames()).toHaveLength(3);
  });

  it("adds a typed name when Done is tapped, unless it is refused", async () => {
    const user = userEvent.setup();
    renderCrew();
    await user.click(screen.getByRole("button", { name: "Add player" }));
    const dialog = screen.getByRole("dialog", { name: "Add a player" });
    const name = within(dialog).getByLabelText("Name");
    await user.type(name, "Riya{Enter}");
    await user.type(name, "riya");
    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("That name is already taken.");
    await user.clear(name);
    await user.type(name, "Anish");
    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(playerNames()).toEqual(["RRiya", "AAnish"]);
  });

  it("explains why a duplicate name is refused", async () => {
    const user = userEvent.setup();
    renderCrew();
    await user.click(screen.getByRole("button", { name: "Add player" }));
    const dialog = screen.getByRole("dialog", { name: "Add a player" });
    await user.type(within(dialog).getByLabelText("Name"), "Riya{Enter}");
    await user.type(within(dialog).getByLabelText("Name"), "riya{Enter}");
    expect(within(dialog).getByRole("alert")).toHaveTextContent("That name is already taken.");
  });

  it("warns before a removal that would end an unfinished game", async () => {
    const user = userEvent.setup();
    const players = ["Riya", "Anish", "Kabir", "Meera"].map((name) => ({ id: name, name, colour: "yellow" as const }));
    await saveCrew({ id: "squad", name: "Squad", createdAt: 1, updatedAt: 1, players });
    await saveSettings({ ...defaultSettings, activeCrewId: "squad" });
    const state = { phase: "discuss", playerIds: ["Riya", "Anish"] };
    await saveGame({ gameId: "mafia", crewId: "squad", updatedAt: 1, state });
    await saveGame({ gameId: "imposter", crewId: "squad", updatedAt: 1, state: { ...state, phase: "result" } });
    await saveGame({ gameId: "charades", crewId: "squad", updatedAt: 1, state: { phase: "act", teams: [["Meera"], []] } });
    renderCrew();

    await user.click(await screen.findByRole("button", { name: "Add player" }));
    expect(await screen.findByText(/middle of .*Mafia.*New players join from the next game/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    for (const [name, warning] of [["Riya", /unfinished game of Mafia, and removing them ends it/], ["Meera", /unfinished game of Dumb Charades/], ["Kabir", /^Their scores are removed too/]] as const) {
      await user.click(await screen.findByRole("button", { name: new RegExp(`^${name}`) }));
      await user.click(screen.getByRole("button", { name: `Remove ${name}` }));
      const dialog = await screen.findByRole("dialog", { name: `Remove ${name}?` });
      expect(within(dialog).getByText(warning)).toBeInTheDocument();
      await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    }
  });

  it("renames and removes a player", async () => {
    const user = userEvent.setup();
    renderCrew();
    await addPlayers(user, ["Riya", "Anish"]);

    await user.click(screen.getByRole("button", { name: /^Riya/ }));
    const renameDialog = screen.getByRole("dialog", { name: "Rename player" });
    const nameInput = within(renameDialog).getByLabelText("Name");
    await user.clear(nameInput);
    await user.type(nameInput, "Riya S{Enter}");
    expect(playerNames()).toEqual(["RRiya S", "AAnish"]);

    await user.click(screen.getByRole("button", { name: /^Anish/ }));
    await user.click(screen.getByRole("button", { name: "Remove Anish" }));
    await user.click(within(await screen.findByRole("dialog", { name: "Remove Anish?" })).getByRole("button", { name: "Remove" }));
    expect(playerNames()).toEqual(["RRiya S"]);
  });

  it("creates a second crew and switches between crews", async () => {
    const user = userEvent.setup();
    renderCrew();
    await addPlayers(user, ["Riya"]);

    await user.click(screen.getByRole("button", { name: "New crew" }));
    await user.type(screen.getByLabelText("Crew name"), "Family{Enter}");
    expect(screen.getByRole("radio", { name: "Family" })).toBeChecked();
    expect(playerNames()).toEqual([]);

    await user.click(screen.getByRole("radio", { name: "My crew" }));
    expect(playerNames()).toEqual(["RRiya"]);
  });
});
