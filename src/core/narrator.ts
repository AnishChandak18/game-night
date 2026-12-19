import { useSyncExternalStore } from "react";

type VoiceInfo = Pick<SpeechSynthesisVoice, "lang" | "localService">;

const BASE_TIMEOUT_MS = 2500;
const TIMEOUT_PER_LETTER_MS = 110;

function synthesis(): SpeechSynthesis | null {
  return "speechSynthesis" in window && "SpeechSynthesisUtterance" in window ? window.speechSynthesis : null;
}

const languageOf = (voice: VoiceInfo) => voice.lang.replace("_", "-").toLowerCase();

// Online voices go silent without a network, and the game has to work offline, so only voices on the phone count.
export function pickVoice<Voice extends VoiceInfo>(voices: readonly Voice[]): Voice | null {
  const onPhone = voices.filter((voice) => voice.localService && languageOf(voice).startsWith("en"));
  return onPhone.find((voice) => languageOf(voice) === "en-in") ?? onPhone[0] ?? null;
}

function currentVoice(): SpeechSynthesisVoice | null {
  return pickVoice(synthesis()?.getVoices() ?? []);
}

function subscribe(onChange: () => void): () => void {
  const synth = synthesis();
  if (!synth) return () => undefined;
  synth.addEventListener("voiceschanged", onChange);
  return () => {
    synth.removeEventListener("voiceschanged", onChange);
  };
}

export function useHasNarratorVoice(): boolean {
  return useSyncExternalStore(subscribe, () => currentVoice() !== null);
}

// Chrome can garbage-collect an utterance mid-sentence and never fire its end event, so hold a reference.
const speaking = new Set<SpeechSynthesisUtterance>();

export function speak(text: string): Promise<void> {
  const synth = synthesis();
  const voice = currentVoice();
  if (!synth || !voice) return Promise.resolve();
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.95;
    const finish = () => {
      window.clearTimeout(timeout);
      speaking.delete(utterance);
      resolve();
    };
    const timeout = window.setTimeout(finish, BASE_TIMEOUT_MS + text.length * TIMEOUT_PER_LETTER_MS);
    utterance.onend = finish;
    utterance.onerror = finish;
    speaking.add(utterance);
    synth.speak(utterance);
  });
}

// Safari can drop a line that directly follows a cancel, so only cancel when there is something to stop.
export function stopSpeaking(): void {
  const synth = synthesis();
  if (synth && (synth.speaking || synth.pending)) synth.cancel();
}

// iPhone only allows speech that first starts from a tap.
export function unlockNarrator(): void {
  const synth = synthesis();
  if (!synth) return;
  const silence = new SpeechSynthesisUtterance(" ");
  silence.volume = 0;
  synth.speak(silence);
}
