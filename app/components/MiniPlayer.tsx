"use client";

import type { ThemePreset } from "../lib/themes";
import { formatCompactRemaining, formatTimerMs } from "../lib/time";
import type {
  AppMode,
  QuickTimerState,
  SoundscapeId,
  TimeBreakdown,
} from "../lib/types";
import {
  IconChevronRight,
  IconFlag,
  IconPause,
  IconPlay,
  IconPlus,
  IconRotateCcw,
  IconX,
} from "./Icons";

interface MiniPlayerProps {
  mode: AppMode;
  timer: QuickTimerState;
  remainingMs: number;
  countdownTitle: string;
  countdownBreakdown: TimeBreakdown | null;
  theme: ThemePreset;
  soundscape: SoundscapeId;
  isPip?: boolean;
  onClose: () => void;
  onStartPause: () => void;
  onReset: () => void;
  onAddTime: (ms: number) => void;
  onRecordLap: (name?: string) => void;
  onNextPhase: () => void;
  onCycleSoundscape: () => void;
}

const SOUNDSCAPE_LABELS: Record<SoundscapeId, string> = {
  none: "Audio Off",
  brown: "Brown",
  rain: "Rain",
  binaural: "Alpha",
  forest: "Forest",
  ocean: "Ocean",
  fireplace: "Fire",
  cafe: "Cafe",
};

export function MiniPlayer({
  mode,
  timer,
  remainingMs,
  countdownTitle,
  countdownBreakdown,
  theme,
  soundscape,
  isPip = false,
  onClose,
  onStartPause,
  onReset,
  onAddTime,
  onRecordLap,
  onNextPhase,
  onCycleSoundscape,
}: MiniPlayerProps) {
  const isTimer = mode === "timer";
  const progress =
    isTimer && timer.durationMs > 0
      ? Math.min(1, Math.max(0, 1 - remainingMs / timer.durationMs))
      : 0;

  const hasPhases = isTimer && Boolean(timer.phases && timer.phases.length > 0);
  const activeIdx = timer.activePhaseIndex ?? 0;
  const totalPhases = timer.phases?.length ?? 0;
  const canSkipPhase = hasPhases && activeIdx < totalPhases - 1;

  const size = 128;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const statusText =
    timer.status === "running"
      ? "Running"
      : timer.status === "paused"
      ? "Paused"
      : timer.status === "completed"
      ? "Complete"
      : "Ready";

  return (
    <div
      className={
        isPip
          ? "flex h-screen w-screen flex-col items-center justify-between bg-[var(--bg)] p-4 text-[var(--fg)] select-none overflow-hidden"
          : "fixed bottom-5 right-5 z-50 w-[290px] rounded-3xl border border-[var(--card-border)] bg-[var(--surface-elevated)] p-4 text-[var(--fg)] shadow-2xl backdrop-blur-xl animate-panel-in"
      }
    >
      {/* Header */}
      <div className="flex w-full items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--fg-muted)]">
            {isTimer ? timer.label : countdownTitle}
          </div>
          {isTimer && timer.objective && (
            <div className="truncate text-[11px] text-[var(--fg-subtle)]">
              {timer.objective}
            </div>
          )}
        </div>
        {!isPip && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--fg-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] transition cursor-pointer"
            aria-label="Close mini player"
          >
            <IconX width={13} height={13} />
          </button>
        )}
      </div>

      {/* Main readout */}
      {isTimer ? (
        <div className="my-2 flex flex-col items-center">
          <div className="relative flex h-[128px] w-[128px] items-center justify-center">
            <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="var(--ring-track)"
                strokeWidth={stroke}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={theme.accent}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-150 linear"
                style={{ filter: `drop-shadow(0 0 6px ${theme.glow})` }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="font-mono text-2xl font-bold tabular-nums tracking-tight text-[var(--fg)]">
                {formatTimerMs(
                  timer.countUp
                    ? Math.max(0, timer.durationMs - remainingMs)
                    : remainingMs
                )}
              </div>
              <div
                className="mt-0.5 text-[9px] font-mono uppercase tracking-[0.2em]"
                style={{
                  color:
                    timer.status === "running" || timer.status === "completed"
                      ? theme.accent
                      : "var(--fg-subtle)",
                }}
              >
                {statusText}
              </div>
              {hasPhases && (
                <div className="mt-0.5 text-[9px] font-mono text-[var(--fg-subtle)]">
                  P{activeIdx + 1}/{totalPhases}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="my-5 text-center">
          <div
            className="font-mono text-3xl font-bold tabular-nums"
            style={{ color: theme.accent }}
          >
            {countdownBreakdown ? formatCompactRemaining(countdownBreakdown) : "00:00"}
          </div>
          <div className="mt-1 text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--fg-subtle)]">
            Countdown
          </div>
        </div>
      )}

      {/* Full Timer Controls */}
      {isTimer && (
        <div className="w-full space-y-2">
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={onReset}
              title="Reset"
              aria-label="Reset timer"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            >
              <IconRotateCcw width={14} height={14} />
            </button>

            <button
              type="button"
              onClick={onStartPause}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-zinc-950 shadow-md transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
              style={{ background: theme.gradient }}
            >
              {timer.status === "running" ? (
                <>
                  <IconPause width={13} height={13} />
                  Pause
                </>
              ) : (
                <>
                  <IconPlay width={13} height={13} />
                  {timer.status === "paused" ? "Resume" : "Start"}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onAddTime(60_000)}
              title="Add 1 minute"
              className="flex h-9 items-center gap-0.5 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-2.5 text-[11px] font-mono text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            >
              <IconPlus width={11} height={11} />
              1m
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5">
            {timer.status === "running" && (
              <button
                type="button"
                onClick={() => onRecordLap()}
                title="Mark checkpoint"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-2.5 py-1 text-[10px] font-medium text-[var(--fg-muted)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition cursor-pointer"
              >
                <IconFlag width={10} height={10} />
                Mark
              </button>
            )}
            <button
              type="button"
              onClick={onCycleSoundscape}
              title="Cycle ambient soundscape"
              className="rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-2.5 py-1 text-[10px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] transition cursor-pointer"
            >
              {SOUNDSCAPE_LABELS[soundscape]}
            </button>
            {canSkipPhase && (
              <button
                type="button"
                onClick={onNextPhase}
                title="Next phase"
                className="inline-flex items-center gap-0.5 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-2.5 py-1 text-[10px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)] transition cursor-pointer"
              >
                Next <IconChevronRight width={10} height={10} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
