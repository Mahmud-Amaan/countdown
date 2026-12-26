"use client";

import { useState } from "react";
import { THEME_LIST, THEMES } from "../lib/themes";
import { formatTimerMs } from "../lib/time";
import type { PomodoroPhase, QuickTimerState, ThemeId } from "../lib/types";
import {
  IconFlag,
  IconFlame,
  IconPause,
  IconPlay,
  IconPlus,
  IconRotateCcw,
} from "./Icons";

interface QuickTimerProps {
  timer: QuickTimerState;
  remainingMs: number;
  onStartPause: () => void;
  onReset: () => void;
  onSelectPreset: (minutes: number, label: string) => void;
  onAddTime: (ms: number) => void;
  onSetCustom: (hours: number, minutes: number, seconds: number, label: string) => void;
  onTogglePomodoro: () => void;
  onSelectPhase: (phase: PomodoroPhase) => void;
  onThemeChange: (theme: ThemeId) => void;
  onRecordLap: () => void;
}

const PRESETS = [
  { label: "1 min", minutes: 1, name: "Quick Reset" },
  { label: "5 min", minutes: 5, name: "Short Break" },
  { label: "15 min", minutes: 15, name: "Sprint" },
  { label: "25 min", minutes: 25, name: "Pomodoro Focus" },
  { label: "45 min", minutes: 45, name: "Deep Session" },
  { label: "60 min", minutes: 60, name: "Power Hour" },
];

const POMODORO_PHASES: { id: PomodoroPhase; label: string; minutes: number }[] = [
  { id: "focus", label: "Focus", minutes: 25 },
  { id: "shortBreak", label: "Short Break", minutes: 5 },
  { id: "longBreak", label: "Long Break", minutes: 15 },
];

export function QuickTimer({
  timer,
  remainingMs,
  onStartPause,
  onReset,
  onSelectPreset,
  onAddTime,
  onSetCustom,
  onTogglePomodoro,
  onSelectPhase,
  onThemeChange,
  onRecordLap,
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

  const size = 300;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const sessions = timer.completedSessions ?? 0;
  const focusMinutes = timer.totalFocusMinutes ?? 0;
  const pomodoroRound = timer.pomodoroRound ?? 1;
  const laps = timer.laps ?? [];
  const isFinalTen = timer.status === "running" && remainingMs > 0 && remainingMs <= 10_000;

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const totalSec = customH * 3600 + customM * 60 + customS;
    if (totalSec <= 0) return;
    onSetCustom(customH, customM, customS, customLabel.trim() || "Custom Timer");
    setShowCustom(false);
  };

  return (
    <div className="flex flex-col items-center py-4 sm:py-8">
      {/* Top strip: Pomodoro toggle & daily stats */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 mb-6">
        <button
          type="button"
          onClick={onTogglePomodoro}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
            timer.pomodoroEnabled
              ? "border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--accent)]"
              : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          }`}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{
              background: timer.pomodoroEnabled ? theme.accent : "var(--fg-subtle)",
            }}
          />
          Auto Pomodoro {timer.pomodoroEnabled ? "On" : "Off"}
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs text-[var(--fg-muted)]">
          <IconFlame width={13} height={13} style={{ color: theme.accent }} />
          <span className="font-mono font-medium text-[var(--fg)]">{sessions}</span>
          <span>today</span>
          {focusMinutes > 0 && (
            <>
              <span className="opacity-40">·</span>
              <span className="font-mono">{focusMinutes}m</span>
            </>
          )}
        </div>
      </div>

      {/* Phase selector when Pomodoro mode is enabled */}
      {timer.pomodoroEnabled && (
        <div className="mb-5 flex flex-col items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)] p-1">
            {POMODORO_PHASES.map((phase) => {
              const active = (timer.pomodoroPhase ?? "focus") === phase.id;
              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => onSelectPhase(phase.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "bg-[var(--fg)] text-[var(--bg)]"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {phase.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1.5" title={`Round ${((pomodoroRound - 1) % 4) + 1} of 4`}>
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < sessions % 4 || (sessions > 0 && sessions % 4 === 0);
              const isCurrent = idx === sessions % 4 && (timer.pomodoroPhase ?? "focus") === "focus";
              return (
                <span
                  key={idx}
                  className={`h-2 w-2 rounded-full transition-all ${
                    isCurrent ? "scale-125" : ""
                  }`}
                  style={{
                    background:
                      filled || isCurrent ? theme.accent : "var(--ring-track)",
                    opacity: filled ? 1 : isCurrent ? 0.65 : 1,
                  }}
                />
              );
            })}
            <span className="ml-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--fg-subtle)]">
              Cycle {((pomodoroRound - 1) % 4) + 1}/4
            </span>
          </div>
        </div>
      )}

      <div className="text-xs font-medium uppercase tracking-[0.25em] text-[var(--fg-muted)] mb-5">
        {timer.label}
      </div>

      {/* Circular progress dial */}
      <div className="relative flex h-[248px] w-[248px] sm:h-[300px] sm:w-[300px] items-center justify-center">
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
            style={{ filter: `drop-shadow(0 0 10px ${theme.glow})` }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div
            className={`font-mono text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums text-[var(--fg)] ${
              isFinalTen ? "animate-precision-pulse" : ""
            }`}
          >
            {formatTimerMs(remainingMs)}
          </div>
          <div
            className="mt-2 text-xs font-medium uppercase tracking-[0.22em]"
            style={{
              color:
                timer.status === "completed" || isFinalTen
                  ? theme.accent
                  : "var(--fg-subtle)",
            }}
          >
            {timer.status === "running"
              ? isFinalTen
                ? "Final Seconds"
                : "Running"
              : timer.status === "paused"
              ? "Paused"
              : timer.status === "completed"
              ? "Complete!"
              : "Ready"}
          </div>
          <div className="mt-1 text-[10px] font-mono text-[var(--fg-subtle)]">
            {Math.round(progress * 100)}% elapsed
          </div>
        </div>
      </div>

      {/* Main controls */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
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

        {timer.status === "running" && (
          <button
            type="button"
            onClick={onRecordLap}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            title="Mark lap checkpoint"
            aria-label="Mark lap checkpoint"
          >
            <IconFlag width={16} height={16} />
          </button>
        )}
      </div>

      {/* Lap checkpoints */}
      {laps.length > 0 && (
        <div className="mt-6 w-full max-w-sm rounded-2xl border border-[var(--card-border)] bg-[var(--surface)]/70 p-3">
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--fg-subtle)] mb-2 px-1">
            Checkpoints ({laps.length})
          </div>
          <div className="max-h-28 overflow-y-auto space-y-1">
            {laps.map((lap, idx) => (
              <div
                key={lap.id}
                className="flex items-center justify-between rounded-lg px-2 py-1 text-xs font-mono"
              >
                <span className="text-[var(--fg-subtle)]">
                  #{laps.length - idx}
                </span>
                <span className="text-[var(--fg)]">
                  +{formatTimerMs(lap.elapsedMs)}
                </span>
                <span className="text-[var(--fg-muted)]">
                  {formatTimerMs(lap.remainingMs)} left
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Presets */}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-2 max-w-lg">
        {PRESETS.map((preset) => {
          const isCurrent =
            !timer.pomodoroEnabled &&
            timer.durationMs === preset.minutes * 60 * 1000;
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

      {/* Accent swatch picker */}
      <div className="mt-5 flex items-center gap-2">
        {THEME_LIST.map((t) => {
          const active = t.id === timer.theme;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onThemeChange(t.id)}
              title={t.name}
              aria-label={`Set timer theme to ${t.name}`}
              className={`h-5 w-5 rounded-full transition cursor-pointer ${
                active
                  ? "ring-2 ring-[var(--fg)] ring-offset-2 ring-offset-[var(--bg)] scale-110"
                  : "opacity-65 hover:opacity-100"
              }`}
              style={{ background: t.swatch }}
            />
          );
        })}
      </div>

      {showCustom && (
        <form
          onSubmit={handleApplyCustom}
          className="mt-5 w-full max-w-md rounded-2xl border border-[var(--card-border)] bg-[var(--surface-elevated)] p-4 space-y-3 animate-panel-in"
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
