import type { ChimeStyle, SoundscapeId } from "./types";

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

// --- Ambient Focus Soundscape Synthesizer (Web Audio API) ---
let activeSoundscapeStop: (() => void) | null = null;
let activeAudioEl: HTMLAudioElement | null = null;
let activeYoutubeIframe: HTMLIFrameElement | null = null;

export function extractYouTubeId(url: string): string | null {
  try {
    const trimmed = url.trim();
    const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (shortMatch) return shortMatch[1];
    const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    if (watchMatch) return watchMatch[1];
    const embedMatch = trimmed.match(/youtube\.com\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
    return null;
  } catch {
    return null;
  }
}

export interface DistractionTrack {
  id: string;
  name: string;
  src: string;
  isCustom?: boolean;
}



export interface DistractionTrack {
  id: string;
  name: string;
  src: string;
  isCustom?: boolean;
}

export const DEFAULT_DISTRACTION_TRACKS: DistractionTrack[] = [
  {
    id: "trk-firefly",
    name: "keep going!",
    src: "/musics/firefysong.mp3",
  },
  {
    id: "trk-hyouka",
    name: "meaningless without ur goal",
    src: "/musics/Hyouka Op.MP3",
  },
  {
    id: "trk-3idiots",
    name: "if u dont reach ur goal",
    src: "/musics/Jaane Nahin Denge Tujhe - Lyrical _ 3 Idiots _ Aamir Khan, Kareena K, Madhavan, Sharman J_Sonu Nigam.mp3",
  },
  {
    id: "trk-endoftheworld",
    name: "end of u too..",
    src: "/musics/SIENNA SPIRO - The End Of The World (Lyrics).mp3",
  },
  {
    id: "trk-youvsyou",
    name: "MOTIVTION!!!",
    src: "/musics/You vs You..mp3",
  },
  {
    id: "trk-vinland-2",
    name: "u have to get this!",
    src: "https://www.youtube.com/watch?v=nkTj2Hk6nEc",
  },
  {
    id: "trk-violet",
    name: "relaxing?",
    src: "https://www.youtube.com/watch?v=loSsGeiTKQ0&list=PL6bZXt6yywSTThHcJnKorUfiHMuRNVtJY&index=71",
  },
  {
    id: "trk-tonikawa",
    name: "singe..",
    src: "https://www.youtube.com/watch?v=1dVfPq0wnrA",
  },
  {
    id: "trk-yosabi-romance",
    name: ">_<",
    src: "https://www.youtube.com/watch?v=reINsbFQfrM&list=PL6bZXt6yywSQrNz4UOV3LZFGzwHoSaj6M&index=14",
  },
  {
    id: "trk-world-end",
    name: "end?",
    src: "https://www.youtube.com/watch?v=M53gBWkk2WM&list=PL6bZXt6yywSQrNz4UOV3LZFGzwHoSaj6M&index=6",
  },
];

export function stopAudioTrack(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (activeYoutubeIframe) {
    try {
      activeYoutubeIframe.remove();
    } catch {
      // ignore
    }
    activeYoutubeIframe = null;
  }
}

export function playAudioTrack(src: string): void {
  stopSoundscape();
  stopAudioTrack();
  if (typeof window === "undefined") return;

  const ytId = extractYouTubeId(src);
  if (ytId) {
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&controls=0&playsinline=1&enablejsapi=1`;
    iframe.allow = "autoplay; encrypted-media";
    iframe.title = "YouTube Audio";
    iframe.style.cssText =
      "position:fixed;width:1px;height:1px;opacity:0.001;pointer-events:none;left:-9999px;bottom:0;border:0;";
    document.body.appendChild(iframe);
    activeYoutubeIframe = iframe;
    return;
  }

  const audio = new Audio(src);
  audio.loop = true;
  audio.volume = 0.65;
  void audio.play().catch(() => {
    // ignore autoplay restriction
  });
  activeAudioEl = audio;
}

export function stopSoundscape(): void {
  if (activeSoundscapeStop) {
    activeSoundscapeStop();
    activeSoundscapeStop = null;
  }
  stopAudioTrack();
}

export function startSoundscape(id: SoundscapeId): void {
  stopSoundscape();
  if (id === "none") return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
  masterGain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.6);
  masterGain.connect(ctx.destination);

  if (id === "binaural") {
    // Gentle 200Hz / 210Hz alpha focus hum
    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    const gain = ctx.createGain();
    oscL.type = "sine";
    oscR.type = "sine";
    oscL.frequency.value = 200;
    oscR.frequency.value = 210;
    gain.gain.value = 0.22;
    oscL.connect(gain);
    oscR.connect(gain);
    gain.connect(masterGain);
    oscL.start();
    oscR.start();
    activeSoundscapeStop = () => {
      try {
        oscL.stop();
        oscR.stop();
        masterGain.disconnect();
      } catch {
        // ignore
      }
    };
    return;
  }

  // Noise buffer (2 seconds seamless loop)
  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    if (id === "brown") {
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 3.5;
    } else if (id === "rain") {
      // Soft rain (pinkish filtered noise)
      lastOut = (lastOut + 0.08 * white) / 1.08;
      data[i] = lastOut * 2.2;
    } else if (id === "forest") {
      // Forest: more mid-range, occasional chirps simulated
      lastOut = (lastOut + 0.12 * white) / 1.12;
      const chirp = Math.sin(i * 0.0023) * Math.sin(i * 0.0047) * 0.15;
      data[i] = (lastOut * 1.8 + chirp);
    } else if (id === "ocean") {
      // Ocean: slow brown noise with rhythmic waves
      lastOut = (lastOut + 0.015 * white) / 1.015;
      const wave = Math.sin(i * 0.0012) * 0.3;
      data[i] = (lastOut * 2.8 + wave);
    } else if (id === "fireplace") {
      // Fireplace: crackling brown noise
      lastOut = (lastOut + 0.025 * white) / 1.025;
      const crackle = (Math.random() > 0.995) ? Math.random() * 0.4 : 0;
      data[i] = (lastOut * 3.2 + crackle);
    } else if (id === "cafe") {
      // Cafe: pink noise with low murmur
      lastOut = (lastOut + 0.06 * white) / 1.06;
      const murmur = Math.sin(i * 0.0008) * 0.2;
      data[i] = (lastOut * 2.0 + murmur);
    } else {
      // Default rain
      lastOut = (lastOut + 0.08 * white) / 1.08;
      data[i] = lastOut * 2.2;
    }
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";

  // Different filter frequencies for different soundscapes
  const filterFreqs: Record<SoundscapeId, number> = {
    none: 1000,
    brown: 360,
    rain: 1250,
    binaural: 1000,
    forest: 800,
    ocean: 280,
    fireplace: 420,
    cafe: 1100,
  };
  filter.frequency.value = filterFreqs[id] || 1000;

  source.connect(filter);
  filter.connect(masterGain);
  source.start();

  activeSoundscapeStop = () => {
    try {
      source.stop();
      masterGain.disconnect();
    } catch {
      // ignore
    }
  };
}
