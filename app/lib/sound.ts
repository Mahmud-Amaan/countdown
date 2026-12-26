import type { ChimeStyle } from "./types";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function playChime(style: ChimeStyle = "chime"): void {
  if (style === "none") return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (
    freq: number,
    startOffset: number,
    duration: number,
    volume: number,
    type: OscillatorType = "sine"
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);

    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.05);
  };

  if (style === "chime") {
    // Warm ascending major-9th arpeggio
    playTone(523.25, 0, 1.4, 0.14, "sine");
    playTone(659.25, 0.14, 1.4, 0.12, "sine");
    playTone(783.99, 0.28, 1.6, 0.12, "sine");
    playTone(1046.5, 0.42, 2.0, 0.1, "triangle");
  } else if (style === "bell") {
    // Resonant harmonic bell
    playTone(440, 0, 2.2, 0.18, "sine");
    playTone(880, 0, 1.6, 0.08, "sine");
    playTone(1318.5, 0, 1.1, 0.05, "sine");
    playTone(440, 0.85, 2.2, 0.14, "sine");
  } else if (style === "pulse") {
    // Crisp modern double-pulse alert
    playTone(880, 0, 0.18, 0.11, "triangle");
    playTone(1174.66, 0.18, 0.28, 0.11, "triangle");
    playTone(880, 0.65, 0.18, 0.09, "triangle");
    playTone(1174.66, 0.83, 0.45, 0.11, "triangle");
  }
}
