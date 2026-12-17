import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { ChipGroup } from "./Chip.tsx";

function DifficultyPicker() {
  const [value, setValue] = useState("medium");
  return (
    <ChipGroup
      label="Difficulty"
      value={value}
      onChange={setValue}
      options={[
        { value: "easy", label: "Easy" },
        { value: "medium", label: "Medium" },
        { value: "hard", label: "Hard" },
      ]}
    />
  );
}

describe("ChipGroup", () => {
  it("exposes a labelled radio group with one checked option", () => {
    render(<DifficultyPicker />);
    expect(screen.getByRole("radiogroup", { name: "Difficulty" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Medium" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Easy" })).not.toBeChecked();
  });

  it("selects on click", async () => {
    const user = userEvent.setup();
    render(<DifficultyPicker />);
    await user.click(screen.getByRole("radio", { name: "Hard" }));
    expect(screen.getByRole("radio", { name: "Hard" })).toBeChecked();
  });

  it("moves the selection and focus with arrow keys, wrapping at the ends", async () => {
    const user = userEvent.setup();
    render(<DifficultyPicker />);
    await user.tab();
    expect(screen.getByRole("radio", { name: "Medium" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Hard" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Hard" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Easy" })).toBeChecked();

    await user.keyboard("{End}");
    expect(screen.getByRole("radio", { name: "Hard" })).toBeChecked();
  });

  it("keeps only the selected chip in the tab order", () => {
    render(<DifficultyPicker />);
    expect(screen.getByRole("radio", { name: "Medium" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "Easy" })).toHaveAttribute("tabindex", "-1");
  });
});
