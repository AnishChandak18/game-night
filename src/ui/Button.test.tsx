import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { Button, ButtonLink } from "./Button.tsx";
import { IconButton } from "./IconButton.tsx";

describe("Button", () => {
  it("defaults to type=button so it never submits a form by accident", () => {
    render(<Button>Start</Button>);
    expect(screen.getByRole("button", { name: "Start" })).toHaveAttribute("type", "button");
  });

  it("keeps icons out of the accessible name", () => {
    render(<Button trailingIcon="arrowRight">Let&apos;s play</Button>);
    expect(screen.getByRole("button", { name: "Let's play" })).toBeInTheDocument();
  });

  it("renders links as links", () => {
    render(
      <MemoryRouter>
        <ButtonLink to="/crew">Edit crew</ButtonLink>
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Edit crew" })).toHaveAttribute("href", "/crew");
  });
});

describe("IconButton", () => {
  it("is named by its label", () => {
    render(<IconButton icon="settings" label="Settings" />);
    expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument();
  });
});
