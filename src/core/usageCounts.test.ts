import { inject, pageview } from "@vercel/analytics";
import { createMemoryRouter } from "react-router";
import { isRunningInstalled } from "./install.ts";
import { HOME_SCREEN_PATH, INSTALLED_PATH, startUsageCounts, withoutQuery } from "./usageCounts.ts";

vi.mock("@vercel/analytics", () => ({ inject: vi.fn(), pageview: vi.fn() }));
vi.mock("./install.ts", () => ({ isRunningInstalled: vi.fn(() => false) }));

const routerAt = (path: string) =>
  createMemoryRouter([{ path: "/" }, { path: "/crew" }, { path: "/play/mafia" }, { path: "*" }], {
    initialEntries: [path],
  });
const countedPaths = () => vi.mocked(pageview).mock.calls.map(([page]) => page.path);

describe("usage counts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isRunningInstalled).mockReturnValue(false);
    sessionStorage.clear();
  });

  it("sends only the page, never anything after it", () => {
    const event = { type: "pageview" as const, url: "https://example.test/play/mafia?name=Riya#crew" };
    expect(withoutQuery(event)).toEqual({ type: "pageview", url: "https://example.test/play/mafia" });
    startUsageCounts(routerAt("/"));
    expect(inject).toHaveBeenCalledWith(expect.objectContaining({ beforeSend: withoutQuery, disableAutoTrack: true }));
  });

  it("names every page as it is opened", async () => {
    const router = routerAt("/");
    startUsageCounts(router);
    await router.navigate("/play/mafia");
    await router.navigate("/play/mafia?again");
    await router.navigate("/");
    expect(countedPaths()).toEqual(["/", "/play/mafia", "/"]);
  });

  it("ignores addresses that are not pages in the app", () => {
    startUsageCounts(routerAt("/riya-and-anish"));
    expect(pageview).not.toHaveBeenCalled();
  });

  it("counts each home screen open once, even if the app reloads, and still names later pages", async () => {
    vi.mocked(isRunningInstalled).mockReturnValue(true);
    const router = routerAt("/");
    startUsageCounts(router);
    await router.navigate("/crew");
    startUsageCounts(routerAt("/"));
    expect(countedPaths()).toEqual(["/", HOME_SCREEN_PATH, "/crew", "/"]);
  });

  it("counts an install when the browser reports one", () => {
    startUsageCounts(routerAt("/"));
    window.dispatchEvent(new Event("appinstalled"));
    expect(countedPaths().at(-1)).toBe(INSTALLED_PATH);
  });
});
