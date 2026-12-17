import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PassScreen } from "./PassScreen.tsx";

function renderPassScreen() {
  const onReveal = vi.fn();
  const onDone = vi.fn();
  render(
    <PassScreen playerName="Meera" gameName="Mafia" progressLabel="4 of 7 seen" onReveal={onReveal} onDone={onDone}>
      <span>Your role: Doctor</span>
    </PassScreen>,
  );
  return { onReveal, onDone, holdButton: screen.getByRole("button", { name: /hold to open/i }) };
}

describe("PassScreen", () => {
  beforeAll(() => {
    HTMLElement.prototype.setPointerCapture = vi.fn();
  });

  it("starts sealed, naming who gets the phone", () => {
    renderPassScreen();
    expect(screen.getByRole("heading", { name: "Meera" })).toBeInTheDocument();
    expect(screen.queryByText("Your role: Doctor")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /done/i })).not.toBeInTheDocument();
  });

  it("shows the secret only while held", () => {
    const { holdButton, onReveal } = renderPassScreen();

    fireEvent.pointerDown(holdButton, { pointerId: 1 });
    expect(screen.getByText("Your role: Doctor")).toBeInTheDocument();
    expect(onReveal).toHaveBeenCalledTimes(1);

    fireEvent.pointerUp(holdButton, { pointerId: 1 });
    expect(screen.queryByText("Your role: Doctor")).not.toBeInTheDocument();
  });

  it("seals again if the pointer is cancelled", () => {
    const { holdButton } = renderPassScreen();
    fireEvent.pointerDown(holdButton, { pointerId: 1 });
    fireEvent.pointerCancel(holdButton, { pointerId: 1 });
    expect(screen.queryByText("Your role: Doctor")).not.toBeInTheDocument();
  });

  it("offers Done only after the player has peeked", async () => {
    const user = userEvent.setup();
    const { holdButton, onDone } = renderPassScreen();

    fireEvent.pointerDown(holdButton, { pointerId: 1 });
    fireEvent.pointerUp(holdButton, { pointerId: 1 });

    await user.click(screen.getByRole("button", { name: /done, pass it on/i }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /hold to look again/i })).toBeInTheDocument();
  });

  it("can be held with the keyboard", () => {
    const { holdButton, onReveal } = renderPassScreen();

    fireEvent.keyDown(holdButton, { key: " " });
    fireEvent.keyDown(holdButton, { key: " ", repeat: true });
    expect(screen.getByText("Your role: Doctor")).toBeInTheDocument();
    expect(onReveal).toHaveBeenCalledTimes(1);

    fireEvent.keyUp(holdButton, { key: " " });
    expect(screen.queryByText("Your role: Doctor")).not.toBeInTheDocument();
  });
});
