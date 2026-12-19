import { sharePicture } from "./share.ts";

const picture = new File(["x"], "awards.png", { type: "image/png" });

describe("sharePicture", () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

  function phoneWith(share: (() => Promise<void>) | null) {
    Object.assign(navigator, { share, canShare: share ? () => true : undefined });
  }

  beforeEach(() => {
    click.mockClear();
    URL.createObjectURL = () => "blob:picture";
    URL.revokeObjectURL = () => undefined;
  });

  it("opens the share menu, and does nothing more when it is closed", async () => {
    phoneWith(() => Promise.resolve());
    expect(await sharePicture(picture)).toBe("shared");
    phoneWith(() => Promise.reject(new DOMException("closed", "AbortError")));
    expect(await sharePicture(picture)).toBe("cancelled");
    expect(click).not.toHaveBeenCalled();
  });

  it("downloads when sharing is missing or refused", async () => {
    phoneWith(null);
    expect(await sharePicture(picture)).toBe("downloaded");
    phoneWith(() => Promise.reject(new DOMException("no", "NotAllowedError")));
    expect(await sharePicture(picture)).toBe("downloaded");
    expect(click).toHaveBeenCalledTimes(2);
  });
});
