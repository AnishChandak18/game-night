import { pickVoice, speak, stopSpeaking } from "./narrator.ts";

describe("pickVoice", () => {
  const voice = (lang: string, localService = true) => ({ lang, localService });

  it("prefers Indian English, then any English voice on the phone", () => {
    expect(pickVoice([voice("en-US"), voice("en_IN"), voice("hi-IN")])?.lang).toBe("en_IN");
    expect(pickVoice([voice("hi-IN"), voice("en-GB")])?.lang).toBe("en-GB");
  });

  it("ignores voices that need a network", () => {
    expect(pickVoice([voice("en-IN", false), voice("en-US")])?.lang).toBe("en-US");
    expect(pickVoice([voice("en-IN", false)])).toBeNull();
    expect(pickVoice([])).toBeNull();
  });
});

describe("speak", () => {
  it("moves on quietly when the phone cannot speak", async () => {
    await expect(speak("Everyone, close your eyes.")).resolves.toBeUndefined();
    expect(() => {
      stopSpeaking();
    }).not.toThrow();
  });

  it("carries on if the phone never reports the end of a line", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("SpeechSynthesisUtterance", vi.fn());
    vi.stubGlobal("speechSynthesis", { getVoices: () => [{ lang: "en-IN", localService: true }], speak: vi.fn() });
    const done = vi.fn();
    void speak("Hello").then(done);
    await vi.advanceTimersByTimeAsync(1000);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5000);
    expect(done).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
});
