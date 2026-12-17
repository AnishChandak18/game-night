type Wave = OscillatorType;

let context: AudioContext | null = null;

interface WebkitWindow {
  webkitAudioContext?: typeof AudioContext;
}

export async function unlockAudio(): Promise<void> {
  try {
    const AudioContextClass = window.AudioContext as typeof AudioContext | undefined ?? (window as WebkitWindow).webkitAudioContext;
    if (!AudioContextClass) return;
    context ??= new AudioContextClass();
    if (context.state === "suspended") await context.resume();
  } catch {
    context = null;
  }
}

function tone(frequency: number, durationMs: number, wave: Wave = "sine", volume = 0.25, delayMs = 0): void {
  if (!context) return;
  try {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    gain.connect(context.destination);
    const start = context.currentTime + delayMs / 1000;
    const end = start + durationMs / 1000;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  } catch {
    // Audio is decoration; a failed beep must never break a round.
  }
}

export const sounds = {
  countdown: () => {
    tone(520, 140);
  },
  go: () => {
    tone(880, 220);
  },
  warning: () => {
    tone(660, 90, "square", 0.15);
  },
  correct: () => {
    tone(988, 120);
    tone(1319, 160, "sine", 0.25, 110);
  },
  pass: () => {
    tone(220, 220, "triangle");
  },
  timeUp: () => {
    tone(330, 500, "sawtooth", 0.2);
  },
} as const;

export type SoundName = keyof typeof sounds;
