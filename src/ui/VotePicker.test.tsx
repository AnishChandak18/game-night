import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VotePicker } from "./VotePicker.tsx";

const candidates = [
  { id: "riya", name: "Riya", colour: "yellow" as const },
  { id: "anish", name: "Anish", colour: "teal" as const },
];

describe("VotePicker", () => {
  it("only acts on the confirm button, with the latest choice", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<VotePicker candidates={candidates} confirmLabel={(name) => `Vote out ${name}`} onConfirm={onConfirm} />);
    expect(screen.getByRole("button", { name: "Tap a name" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Riya" }));
    await user.click(screen.getByRole("button", { name: "Anish" }));
    expect(screen.getByRole("button", { name: "Riya" })).toHaveAttribute("aria-pressed", "false");
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Vote out Anish" }));
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("anish");
  });

  it("can send nobody out when the game allows it", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <VotePicker
        candidates={candidates}
        noneLabel="No one leaves"
        confirmLabel={(name) => `Vote out ${name}`}
        onConfirm={onConfirm}
      />,
    );
    await user.click(screen.getByRole("button", { name: "No one leaves" }));
    const [, confirm] = screen.getAllByRole("button", { name: "No one leaves" });
    if (!confirm) throw new Error("confirm button missing");
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith(null);
  });
});
