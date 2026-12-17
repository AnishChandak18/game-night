import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { announceUpdate } from "../core/appUpdate.ts";
import { GameNightProvider } from "../core/GameNightProvider.tsx";
import { isAppleTouchDevice, listenForInstallPrompt } from "../core/install.ts";
import { loadAll } from "../core/storage.ts";
import { AppNotices } from "./AppNotices.tsx";

const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1";

function renderNotices() {
  render(
    <GameNightProvider>
      <AppNotices />
    </GameNightProvider>,
  );
}

function setUserAgent(userAgent: string) {
  Object.defineProperty(navigator, "userAgent", { value: userAgent, configurable: true });
}

describe("isAppleTouchDevice", () => {
  it("recognises iPhones and iPads, including iPads that claim to be Macs", () => {
    expect(isAppleTouchDevice(IPHONE_UA, 5)).toBe(true);
    expect(isAppleTouchDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe(true);
    expect(isAppleTouchDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe(false);
    expect(isAppleTouchDevice("Mozilla/5.0 (Linux; Android 15; Pixel 9)", 5)).toBe(false);
  });
});

describe("AppNotices", () => {
  const originalUserAgent = navigator.userAgent;

  beforeAll(() => {
    listenForInstallPrompt();
  });

  afterEach(() => {
    setUserAgent(originalUserAgent);
  });

  it("shows nothing on a desktop browser with no install prompt", async () => {
    renderNotices();
    await waitFor(async () => {
      await loadAll();
    });
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("explains Add to Home Screen on iPhone and remembers when it is hidden", async () => {
    const user = userEvent.setup();
    setUserAgent(IPHONE_UA);
    renderNotices();

    expect(await screen.findByText("Add to your Home Screen")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hide this tip" }));
    expect(screen.queryByText("Add to your Home Screen")).not.toBeInTheDocument();
    await waitFor(async () => {
      expect((await loadAll()).settings.installHintDismissed).toBe(true);
    });
  });

  it("offers the browser's install prompt when Android provides one", async () => {
    const user = userEvent.setup();
    const prompt = vi.fn(() => Promise.resolve());
    renderNotices();

    act(() => {
      const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
        prompt,
        userChoice: Promise.resolve({ outcome: "accepted" as const }),
      });
      window.dispatchEvent(event);
    });

    await user.click(await screen.findByRole("button", { name: "Install" }));
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Install" })).not.toBeInTheDocument();
  });

  it("puts a waiting update first", async () => {
    const user = userEvent.setup();
    const applyUpdate = vi.fn(() => Promise.resolve());
    renderNotices();

    act(() => {
      announceUpdate(applyUpdate);
    });

    await user.click(await screen.findByRole("button", { name: "Update" }));
    expect(applyUpdate).toHaveBeenCalledTimes(1);
  });
});
