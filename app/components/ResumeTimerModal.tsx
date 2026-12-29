"use client";

import type { QuickTimerState } from "../lib/types";
import { formatTimerMs } from "../lib/time";
import { IconTimer } from "./Icons";

interface ResumeTimerModalProps {
  open: boolean;
  timer: QuickTimerState | null;
  onResume: () => void;
  onStartNew: () => void;
  onClose: () => void;
  accentColor: string;
  gradient: string;
}

export function ResumeTimerModal({
  open,
  timer,
  onResume,
  onStartNew,
  onClose,
  accentColor,
  gradient,
}: ResumeTimerModalProps) {
  if (!open || !timer) return null;

  const remainingMs = timer.remainingMs;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[var(--card-border)] bg-[var(--surface-elevated)] shadow-2xl backdrop-blur-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 mb-4">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl shrink-0"
            style={{ background: accentColor + "20" }}
          >
            <IconTimer width={20} height={20} style={{ color: accentColor }} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--fg)]">Resume Timer?</h2>
            <p className="text-sm text-[var(--fg-muted)] mt-1">
              You had a timer running. Would you like to continue from where you left off?
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-4 mb-4">
          <div className="text-xs font-medium text-[var(--fg-subtle)] mb-1">Timer Label</div>
          <div className="text-sm font-semibold text-[var(--fg)]">{timer.label}</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--fg-subtle)]">Remaining</div>
              <div className="font-mono text-lg text-[var(--fg)]" style={{ color: accentColor }}>
                {formatTimerMs(remainingMs)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--fg-subtle)]">Total Duration</div>
              <div className="font-mono text-lg text-[var(--fg)]">
                {formatTimerMs(timer.durationMs)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full rounded-full py-2.5 text-sm font-semibold text-zinc-950 transition hover:brightness-110 cursor-pointer"
            style={{ background: gradient }}
          >
            Resume Timer
          </button>
          <button
            type="button"
            onClick={onStartNew}
            className="w-full rounded-full border border-[var(--card-border)] bg-[var(--surface)] py-2.5 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
          >
            Start New Timer
          </button>
        </div>
      </div>
    </div>
  );
}
