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

/** Subtle mechanical watch escapement tick */
export function playTick(intense = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(intense ? 1480 : 1080, now);
  osc.frequency.exponentialRampToValueAtTime(intense ? 520 : 380, now + 0.022);

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(intense ? 1800 : 1200, now);
  filter.Q.setValueAtTime(1.8, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(intense ? 0.065 : 0.028, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.04);
}

/** Gentle phase-transition tone for Pomodoro breaks/resumes */
export function playPhaseTone(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(587.33, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.5);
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
