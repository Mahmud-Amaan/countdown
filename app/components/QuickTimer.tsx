"use client";

import { useState } from "react";
import { THEMES } from "../lib/themes";
import { formatTimerMs } from "../lib/time";
import type { QuickTimerState } from "../lib/types";
import { IconPause, IconPlay, IconPlus, IconRotateCcw } from "./Icons";

interface QuickTimerProps {
  timer: QuickTimerState;
  remainingMs: number;
  onStartPause: () => void;
  onReset: () => void;
  onSelectPreset: (minutes: number, label: string) => void;
  onAddTime: (ms: number) => void;
  onSetCustom: (hours: number, minutes: number, seconds: number, label: string) => void;
}

const PRESETS = [
  { label: "1 min", minutes: 1, name: "Quick Reset" },
  { label: "5 min", minutes: 5, name: "Short Break" },
  { label: "15 min", minutes: 15, name: "Sprint" },
  { label: "25 min", minutes: 25, name: "Pomodoro Focus" },
  { label: "45 min", minutes: 45, name: "Deep Session" },
  { label: "60 min", minutes: 60, name: "Power Hour" },
];

export function QuickTimer({
  timer,
  remainingMs,
  onStartPause,
  onReset,
  onSelectPreset,
  onAddTime,
  onSetCustom,
}: QuickTimerProps) {
  const [showCustom, setShowCustom] = useState(false);
  const [customH, setCustomH] = useState(0);
  const [customM, setCustomM] = useState(10);
  const [customS, setCustomS] = useState(0);
  const [customLabel, setCustomLabel] = useState("Custom Timer");

  const theme = THEMES[timer.theme];
  const progress =
    timer.durationMs > 0
      ? Math.min(1, Math.max(0, 1 - remainingMs / timer.durationMs))
      : 0;

  const size = 290;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const totalSec = customH * 3600 + customM * 60 + customS;
    if (totalSec <= 0) return;
    onSetCustom(customH, customM, customS, customLabel.trim() || "Custom Timer");
    setShowCustom(false);
  };

  return (
    <div className="flex flex-col items-center py-6 sm:py-10">
      <div className="text-xs font-medium uppercase tracking-[0.25em] text-[var(--fg-muted)] mb-6">
        {timer.label}
      </div>

      {/* Circular progress dial */}
      <div className="relative flex h-[240px] w-[240px] sm:h-[290px] sm:w-[290px] items-center justify-center">
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
          <defs>
            <linearGradient id="quick-timer-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={theme.accent} />
              <stop offset="100%" stopColor={theme.ringSecondary} />
            </linearGradient>
          </defs>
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
            stroke="url(#quick-timer-grad)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-150 linear"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-mono text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums text-[var(--fg)]">
            {formatTimerMs(remainingMs)}
          </div>
          <div
            className="mt-2 text-xs font-medium uppercase tracking-[0.22em]"
            style={{
              color:
                timer.status === "completed"
                  ? theme.accent
                  : "var(--fg-subtle)",
            }}
          >
            {timer.status === "running"
              ? "Running"
              : timer.status === "paused"
              ? "Paused"
              : timer.status === "completed"
              ? "Complete!"
              : "Ready"}
          </div>
        </div>
      </div>

      {/* Main controls */}
      <div className="mt-8 flex items-center gap-3">
        <button
          type="button"
          onClick={onReset}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
          aria-label="Reset timer"
          title="Reset timer"
        >
          <IconRotateCcw width={18} height={18} />
        </button>

        <button
          type="button"
          onClick={onStartPause}
          className="flex h-14 items-center gap-2.5 rounded-full px-9 text-base font-semibold text-zinc-950 shadow-xl transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
          style={{
            background: theme.gradient,
            boxShadow: `0 12px 32px -12px ${theme.glow}`,
          }}
        >
          {timer.status === "running" ? (
            <>
              <IconPause width={18} height={18} />
              Pause
            </>
          ) : (
            <>
              <IconPlay width={18} height={18} />
              {timer.status === "paused" ? "Resume" : "Start"}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onAddTime(60 * 1000)}
          className="flex h-12 items-center gap-1 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-4 text-xs font-mono font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
          title="Add 1 minute"
        >
          <IconPlus width={13} height={13} />
          1m
        </button>
      </div>

      {/* Presets */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-2 max-w-lg">
        {PRESETS.map((preset) => {
          const isCurrent = timer.durationMs === preset.minutes * 60 * 1000;
          return (
            <button
              key={preset.minutes}
              type="button"
              onClick={() => onSelectPreset(preset.minutes, preset.name)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                isCurrent
                  ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                  : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)]"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setShowCustom((v) => !v)}
          className="rounded-full border border-dashed border-[var(--card-border)] px-3.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)] transition cursor-pointer"
        >
          Custom
        </button>
      </div>

      {showCustom && (
        <form
          onSubmit={handleApplyCustom}
          className="mt-5 w-full max-w-md rounded-2xl border border-[var(--card-border)] bg-[var(--surface-elevated)] p-4 space-y-3"
        >
          <input
            type="text"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="Timer label"
            className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]"
          />
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: "Hours", value: customH, max: 99, setter: setCustomH },
              { label: "Min", value: customM, max: 59, setter: setCustomM },
              { label: "Sec", value: customS, max: 59, setter: setCustomS },
            ].map((field) => (
              <div key={field.label}>
                <label className="block text-[10px] uppercase tracking-wider text-[var(--fg-subtle)] mb-1">
                  {field.label}
                </label>
                <input
                  type="number"
                  min={0}
                  max={field.max}
                  value={field.value}
                  onChange={(e) =>
                    field.setter(
                      Math.min(field.max, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-2 text-center font-mono text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            className="w-full rounded-full py-2 text-xs font-semibold text-zinc-950 transition hover:brightness-110 cursor-pointer"
            style={{ background: theme.gradient }}
          >
            Set Custom Timer
          </button>
        </form>
      )}
    </div>
  );
}
