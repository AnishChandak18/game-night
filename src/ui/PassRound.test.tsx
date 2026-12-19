import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { PassRound } from "./PassRound.tsx";

const players = [
  { id: "riya", name: "Riya", colour: "yellow" as const },
  { id: "anish", name: "Anish", colour: "teal" as const },
];

function Round({ onFinish }: { onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  return (
    <PassRound
      players={players}
      index={index}
      gameName="Mafia"
      accent="red"
      lastDoneLabel="Start the night"
      renderSecret={(player) => <span>secret for {player.name}</span>}
      onDone={() => {
        if (index === players.length - 1) onFinish();
        else setIndex(index + 1);
      }}
    />
  );
}

function peek(label = /hold to open/i) {
  const button = screen.getByRole("button", { name: label });
  fireEvent.pointerDown(button, { pointerId: 1 });
  return () => {
    fireEvent.pointerUp(button, { pointerId: 1 });
  };
}

describe("PassRound", () => {
  beforeAll(() => {
    HTMLElement.prototype.setPointerCapture = vi.fn();
  });

  it("seals the screen again for each player and finishes after the last", () => {
    const onFinish = vi.fn();
    render(<Round onFinish={onFinish} />);

    const sealFirst = peek();
    expect(screen.getByText("secret for Riya")).toBeInTheDocument();
    sealFirst();
    fireEvent.click(screen.getByRole("button", { name: /done, pass it on/i }));

    expect(screen.getByRole("heading", { name: "Anish" })).toBeInTheDocument();
    expect(screen.getByText("1 of 2 seen")).toBeInTheDocument();
    expect(screen.queryByText(/secret for/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /start the night/i })).not.toBeInTheDocument();

    peek()();
    fireEvent.click(screen.getByRole("button", { name: /start the night/i }));
    expect(onFinish).toHaveBeenCalledOnce();
  });
});
