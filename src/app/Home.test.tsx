import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { APP_NAME } from "../core/appInfo.ts";
import { Home } from "./Home.tsx";

describe("Home", () => {
  it("shows the app name as the page heading", () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1, name: APP_NAME })).toBeInTheDocument();
    expect(document.title).toBe(APP_NAME);
  });
});
