import { inject, pageview } from "@vercel/analytics";
import { isRunningInstalled } from "./install.ts";
import { HOME_SCREEN_PATH, INSTALLED_PATH, startUsageCounts, withoutQuery } from "./usageCounts.ts";

vi.mock("@vercel/analytics", () => ({ inject: vi.fn(), pageview: vi.fn() }));
vi.mock("./install.ts", () => ({ isRunningInstalled: vi.fn(() => false) }));

describe("usage counts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it("sends only the page, never anything after it", () => {
    const event = { type: "pageview" as const, url: "https://example.test/play/mafia?name=Riya#crew" };
    expect(withoutQuery(event)).toEqual({ type: "pageview", url: "https://example.test/play/mafia" });
  });

  it("does not count a home screen open in a normal browser tab", () => {
    startUsageCounts();
    expect(inject).toHaveBeenCalledWith(expect.objectContaining({ beforeSend: withoutQuery }));
    expect(pageview).not.toHaveBeenCalled();
  });

  it("counts each home screen open once, even if the app reloads", () => {
    vi.mocked(isRunningInstalled).mockReturnValue(true);
    startUsageCounts();
    startUsageCounts();
    expect(vi.mocked(pageview).mock.calls).toEqual([[{ path: HOME_SCREEN_PATH }]]);
    vi.mocked(isRunningInstalled).mockReturnValue(false);
  });

  it("counts an install when the browser reports one", () => {
    const listen = vi.spyOn(window, "addEventListener").mockImplementation((_type, listener) => {
      (listener as () => void)();
    });
    startUsageCounts();
    expect(listen.mock.calls[0]?.[0]).toBe("appinstalled");
    expect(pageview).toHaveBeenCalledWith({ path: INSTALLED_PATH });
    listen.mockRestore();
  });
});
