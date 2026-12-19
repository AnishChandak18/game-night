import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { GameNightProvider } from "../core/GameNightProvider.tsx";
import type { RoundFacts } from "../core/rounds.ts";
import { defaultSettings } from "../core/settings.ts";
import { sharePicture } from "../core/share.ts";
import { saveCrew, saveRound, saveSettings } from "../core/storage.ts";
import { emptyStats, type PlayerStats } from "../core/stats.ts";
import { drawAwardsPicture } from "./awardsPicture.ts";
import { routes } from "./routes.tsx";

vi.mock("./awardsPicture.ts", () => ({ drawAwardsPicture: vi.fn() }));
vi.mock("../core/share.ts", () => ({ sharePicture: vi.fn() }));

const players = ["Riya", "Anish", "Kabir"].map((name) => ({ id: name, name, colour: "yellow" as const }));
const guess = (guesserId: string, correct: number): RoundFacts => ({ game: "forehead", guesserId, correct, seconds: 60 });

async function seed(facts: RoundFacts[], playedAt = Date.now() - 1000, stats: PlayerStats[] = []) {
  await saveCrew({ id: "squad", name: "Squad", createdAt: 1, updatedAt: 1, players });
  await saveSettings({ ...defaultSettings, activeCrewId: "squad" });
  for (const [index, entry] of facts.entries()) {
    const points = entry.game === "forehead" ? { [entry.guesserId]: entry.correct } : {};
    await saveRound({ round: { id: `${String(playedAt)}-${String(index)}`, crewId: "squad", playedAt: playedAt + index, facts: entry, points }, stats });
  }
}

function open(path: string) {
  return render(
    <GameNightProvider>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </GameNightProvider>,
  );
}

describe("Awards", () => {
  beforeEach(() => {
    vi.mocked(drawAwardsPicture).mockReset().mockResolvedValue(new File([], "awards.png"));
    vi.mocked(sharePicture).mockReset().mockResolvedValue("shared");
  });

  it("appears on Home after three rounds, then shows the champion and only earned awards", async () => {
    const user = userEvent.setup();
    await seed([guess("Riya", 7), guess("Anish", 4), guess("Riya", 2)]);
    open("/");
    await user.click(await screen.findByRole("link", { name: /Tonight's awards\s*3 rounds played/ }));
    const champion = await screen.findByRole("region", { name: "Champion of the night" });
    expect(champion).toHaveTextContent("Riya9 points · 3 rounds");
    const awards = within(screen.getByRole("list", { name: "Awards" })).getAllByRole("listitem");
    expect(awards.map((award) => award.textContent)).toEqual(["Fastest GuesserRiya · 7 in 60 s"]);
    expect(screen.getByRole("link", { name: "Bas ek aur round" })).toHaveAttribute("href", "/");
  });

  it("names everyone when the night is tied", async () => {
    await seed([guess("Riya", 3), guess("Anish", 3), guess("Kabir", 0)]);
    open("/awards");
    expect(await screen.findByText("Champions of the night")).toBeInTheDocument();
    expect(screen.getByText("Riya and Anish")).toBeInTheDocument();
    expect(screen.getByText("3 points each · 3 rounds")).toBeInTheDocument();
  });

  it("says what is missing before three rounds, and hides the Home card", async () => {
    await seed([guess("Riya", 3), guess("Anish", 3)]);
    const page = open("/awards");
    expect(await screen.findByText("Play 1 more round to open tonight's awards.")).toBeInTheDocument();
    page.unmount();
    open("/");
    expect(await screen.findByText("3 playing tonight")).toBeInTheDocument();
    expect(screen.queryByText("Tonight's awards")).not.toBeInTheDocument();
  });

  it("starts afresh when last night is over", async () => {
    await seed([guess("Riya", 3), guess("Anish", 3), guess("Kabir", 1)], Date.now() - 12 * 60 * 60 * 1000);
    open("/awards");
    expect(await screen.findByText(/Play 3 rounds together/)).toBeInTheDocument();
  });

  it("shares a picture, and says where it went or what to do when it can't", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await seed([guess("Riya", 7), guess("Anish", 4), guess("Riya", 2)]);
    open("/awards");
    const share = await screen.findByRole("button", { name: "Share" });
    await user.click(share);
    expect(drawAwardsPicture).toHaveBeenCalledWith(expect.objectContaining({ crewName: "Squad", awards: [expect.objectContaining({ title: "Fastest Guesser" })] }));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    vi.mocked(sharePicture).mockResolvedValue("downloaded");
    await user.click(share);
    expect(await screen.findByText(/Find it in your downloads/)).toBeInTheDocument();

    vi.mocked(drawAwardsPicture).mockRejectedValue(new Error("no canvas"));
    await user.click(share);
    expect(await screen.findByText(/Take a screenshot instead/)).toBeInTheDocument();
  });
});

describe("CrewStats", () => {
  it("opens from the crew, ranks players, and compares two of them", async () => {
    const user = userEvent.setup();
    const stats = [
      { ...emptyStats("Riya", "squad"), pointsByGame: { forehead: 3 } },
      { ...emptyStats("Kabir", "squad"), pointsByGame: { forehead: 8 } },
    ];
    await seed([guess("Riya", 3), guess("Kabir", 4), guess("Kabir", 4)], Date.now() - 1000, stats);
    open("/crew");
    await user.click(await screen.findByRole("link", { name: "Crew stats" }));

    const ranking = within(await screen.findByRole("region", { name: "All-time points" })).getAllByRole("listitem");
    expect(ranking.map((row) => row.textContent)).toEqual([
      expect.stringMatching(/Kabir.*champion.*1 night won.*8 points/),
      expect.stringMatching(/Riya.*0 nights won.*3 points/),
      expect.stringMatching(/Anish.*0 nights won.*0 points/),
    ]);
    expect(screen.getByRole("region", { name: "Rounds played" })).toHaveTextContent("Forehead3Mafia0");
    expect(screen.queryByText(/before the app kept a history/)).not.toBeInTheDocument();

    const result = screen.getByRole("status");
    expect(result).toHaveTextContent("Riya and Anish haven't played on the same night yet.");
    await user.click(within(screen.getByRole("radiogroup", { name: "Second player" })).getByRole("radio", { name: "Kabir" }));
    expect(result).toHaveTextContent("Riya0Kabir1Nights finished ahead, out of 1 together.");
    await user.click(within(screen.getByRole("radiogroup", { name: "First player" })).getByRole("radio", { name: "Kabir" }));
    expect(result).toHaveTextContent("Kabir1Riya0");
  });

  it("explains points from before the history", async () => {
    await seed([guess("Riya", 1)], Date.now(), [{ ...emptyStats("Riya", "squad"), pointsByGame: { forehead: 20 } }]);
    open("/crew/stats");
    expect(await screen.findByText(/before the app kept a history/)).toBeInTheDocument();
  });
});
