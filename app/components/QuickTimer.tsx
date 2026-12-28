"use client";

import { useState } from "react";
import { THEMES } from "../lib/themes";
import { formatTimerMs } from "../lib/time";
import type {
  PomodoroPhase,
  QuickTimerState,
  ReflectionRating,
  SoundscapeId,
} from "../lib/types";
import {
  IconBook,
  IconChevronRight,
  IconFlag,
  IconFlame,
  IconLifeBuoy,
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
  onRecordLap: (name?: string) => void;
  onRenameLap: (id: string, name: string) => void;
  onUpdateObjective: (objective: string) => void;
  onNextSequencePhase: () => void;
  onOpenModels: () => void;
  onOpenSos: () => void;
  soundscape: SoundscapeId;
  onChangeSoundscape: (id: SoundscapeId) => void;
  onSetDailyGoal: (minutes: number) => void;
  onAdjustFocusMinutes: (deltaMinutes: number) => void;
  onSaveReflection: (rating: ReflectionRating, note: string) => void;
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
  onRecordLap,
  onRenameLap,
  onUpdateObjective,
  onNextSequencePhase,
  onOpenModels,
  onOpenSos,
  soundscape,
  onChangeSoundscape,
  onSetDailyGoal,
  onAdjustFocusMinutes,
  onSaveReflection,
}: QuickTimerProps) {
  const [showCustom, setShowCustom] = useState(false);
  const [showGoalEditor, setShowGoalEditor] = useState(false);
  const [customH, setCustomH] = useState(0);
  const [customM, setCustomM] = useState(10);
  const [customS, setCustomS] = useState(0);
  const [customLabel, setCustomLabel] = useState("Custom Timer");
  const [lapName, setLapName] = useState("");
  const [editingLapId, setEditingLapId] = useState<string | null>(null);
  const [editingLapText, setEditingLapText] = useState("");
  const [reflectionRating, setReflectionRating] = useState<ReflectionRating>("focused");
  const [reflectionNote, setReflectionNote] = useState("");
  const [reflectionSaved, setReflectionSaved] = useState(false);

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
  const activeSeqPhase =
    timer.phases && timer.phases.length > 0
      ? timer.phases[timer.activePhaseIndex ?? 0]
      : null;
  const isFocusPhase = activeSeqPhase
    ? activeSeqPhase.kind !== "break"
    : !timer.pomodoroEnabled || (timer.pomodoroPhase ?? "focus") === "focus";
  const liveElapsedMinutes =
    (timer.status === "running" || timer.status === "paused") && isFocusPhase
      ? Math.max(0, timer.durationMs - remainingMs) / 60_000
      : 0;
  const focusMinutes = (timer.totalFocusMinutes ?? 0) + liveElapsedMinutes;
  const dailyGoalMinutes = Math.max(15, timer.dailyGoalMinutes ?? 480);
  const dailyPctExact = Math.min(100, (focusMinutes / dailyGoalMinutes) * 100);
  const dailyPct = Math.round(dailyPctExact);
  const remainingGoalMinutes = Math.max(0, dailyGoalMinutes - focusMinutes);
  const formatHm = (mins: number) => {
    const total = Math.max(0, Math.floor(mins));
    const h = Math.floor(total / 60);
    const m = total % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };
  const goalHoursDefault = Number((dailyGoalMinutes / 60).toFixed(2));
  const streakDays = timer.streakDays ?? 0;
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
      {/* Top strip: Pomodoro toggle (or Sequence badge) & daily stats */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 mb-6">
        {timer.phases && timer.phases.length > 0 ? (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent)]">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: theme.accent }}
            />
            Phase {(timer.activePhaseIndex ?? 0) + 1} of {timer.phases.length}
          </div>
        ) : (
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
        )}

        <button
          type="button"
          onClick={() => setShowGoalEditor((v) => !v)}
          title="Click to customize daily study target"
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition cursor-pointer ${
            showGoalEditor || dailyPctExact >= 100
              ? "border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--fg)]"
              : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--accent)]"
          }`}
        >
          {/* Mini SVG Daily Target Ring */}
          <svg width="16" height="16" viewBox="0 0 20 20" className="-rotate-90 shrink-0">
            <circle
              cx="10"
              cy="10"
              r="7.5"
              fill="none"
              stroke="var(--ring-track)"
              strokeWidth="2.5"
            />
            <circle
              cx="10"
              cy="10"
              r="7.5"
              fill="none"
              stroke={theme.accent}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={47.12}
              strokeDashoffset={47.12 * (1 - dailyPctExact / 100)}
              className="transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <span className="font-mono font-medium text-[var(--fg)]">
            {formatHm(focusMinutes)}
          </span>
          <span className="opacity-50">/</span>
          <span className="font-mono">{formatHm(dailyGoalMinutes)}</span>
          <span className="text-[10px] font-mono opacity-65">{dailyPct}%</span>
          {streakDays > 0 && (
            <>
              <span className="opacity-40">·</span>
              <IconFlame width={12} height={12} style={{ color: theme.accent }} />
              <span className="font-mono text-[var(--fg)]">{streakDays}d</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenModels}
          title="Study Models, Distraction Register & Motivations"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)] transition cursor-pointer"
        >
          <IconBook width={13} height={13} />
          <span>Study</span>
        </button>

        <button
          type="button"
          onClick={onOpenSos}
          title="Psychological SOS — Feeling distracted?"
          className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-3.5 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/20 transition cursor-pointer"
        >
          <IconLifeBuoy width={13} height={13} />
          <span>SOS</span>
        </button>
      </div>

      {/* Expandable Daily Study Target panel */}
      {showGoalEditor && (
        <div className="mb-5 w-full max-w-md rounded-2xl border border-[var(--card-border)] bg-[var(--surface-elevated)] p-4 space-y-3 animate-panel-in">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[var(--fg)]">
                Daily Study Target
              </div>
              <div className="text-[11px] text-[var(--fg-muted)]">
                {dailyPctExact >= 100
                  ? "Target reached today! Great discipline."
                  : `${formatHm(remainingGoalMinutes)} remaining · ${sessions} session${sessions === 1 ? "" : "s"} done`}
              </div>
            </div>
            <div className="font-mono text-sm font-bold" style={{ color: theme.accent }}>
              {dailyPct}%
            </div>
          </div>

          {/* Visual progress bar */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--ring-track)]">
            <div
              className="h-full rounded-full transition-[width] duration-300 ease-out"
              style={{
                width: `${dailyPctExact}%`,
                background: theme.gradient,
              }}
            />
          </div>

          {/* Preset goals + custom hours input */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[2, 4, 6, 8, 10, 12].map((hrs) => {
              const active = dailyGoalMinutes === hrs * 60;
              return (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => onSetDailyGoal(hrs * 60)}
                  className={`rounded-full border px-3 py-1 text-xs font-mono transition cursor-pointer ${
                    active
                      ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                      : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {hrs}h
                </button>
              );
            })}
            <input
              key={dailyGoalMinutes}
              type="number"
              min={0.25}
              max={24}
              step={0.25}
              defaultValue={goalHoursDefault}
              onBlur={(e) => {
                const hrs = Number(e.target.value);
                if (Number.isFinite(hrs) && hrs > 0) {
                  onSetDailyGoal(Math.round(hrs * 60));
                } else {
                  e.currentTarget.value = String(goalHoursDefault);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const hrs = Number(e.currentTarget.value);
                  if (Number.isFinite(hrs) && hrs > 0) {
                    onSetDailyGoal(Math.round(hrs * 60));
                  }
                  e.currentTarget.blur();
                }
              }}
              title="Custom daily target in hours"
              aria-label="Custom daily target in hours"
              className="w-16 rounded-full border border-[var(--card-border)] bg-[var(--input-bg)] px-2.5 py-1 text-center font-mono text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* Offline / manual time adjustment */}
          <div className="flex items-center justify-between border-t border-[var(--card-border)] pt-2.5 text-[11px]">
            <span className="text-[var(--fg-subtle)]">Adjust today&apos;s log:</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAdjustFocusMinutes(-15)}
                className="rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                -15m
              </button>
              <button
                type="button"
                onClick={() => onAdjustFocusMinutes(15)}
                className="rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                +15m
              </button>
              <button
                type="button"
                onClick={() => onAdjustFocusMinutes(30)}
                className="rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                +30m
              </button>
            </div>
          </div>
        </div>
      )}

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

      <div className="text-xs font-medium uppercase tracking-[0.25em] text-[var(--fg-muted)] mb-2">
        {timer.label}
      </div>

      {/* Clear Objective (Anticipation Mechanism) */}
      <input
        type="text"
        value={timer.objective ?? ""}
        onChange={(e) => onUpdateObjective(e.target.value)}
        placeholder="Set a clear session objective..."
        maxLength={80}
        className="mb-4 w-full max-w-sm rounded-full border border-[var(--card-border)] bg-[var(--surface)]/70 px-4 py-1.5 text-center text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--accent)] transition"
      />

      {/* Multi-Phase Sequence Stepper */}
      {timer.phases && timer.phases.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-center gap-1.5 max-w-xl">
          {timer.phases.map((p, idx) => {
            const activeIdx = timer.activePhaseIndex ?? 0;
            const isCurrent = idx === activeIdx;
            const isDone = idx < activeIdx;
            return (
              <div
                key={p.id}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  isCurrent
                    ? "border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--fg)]"
                    : isDone
                    ? "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-subtle)] line-through opacity-60"
                    : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                }`}
              >
                <span className="font-mono text-[10px] opacity-70">
                  {idx + 1}.
                </span>
                <span>{p.label}</span>
                <span className="font-mono text-[10px] opacity-75">
                  {p.minutes}m
                </span>
              </div>
            );
          })}
          {(timer.activePhaseIndex ?? 0) < timer.phases.length - 1 && (
            <button
              type="button"
              onClick={onNextSequencePhase}
              title="Skip to next phase"
              className="inline-flex items-center gap-0.5 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)] transition cursor-pointer"
            >
              Next <IconChevronRight width={12} height={12} />
            </button>
          )}
        </div>
      )}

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
      </div>

      {/* Named Checkpoint bar (when running) */}
      {timer.status === "running" && (
        <div className="mt-4 flex items-center justify-center gap-2 w-full max-w-xs">
          <input
            type="text"
            value={lapName}
            onChange={(e) => setLapName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onRecordLap(lapName.trim() || undefined);
                setLapName("");
              }
            }}
            placeholder="Name this checkpoint..."
            maxLength={32}
            className="flex-1 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-3.5 py-2 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={() => {
              onRecordLap(lapName.trim() || undefined);
              setLapName("");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition cursor-pointer shrink-0"
            title="Mark named checkpoint"
            aria-label="Mark named checkpoint"
          >
            <IconFlag width={13} height={13} />
            Checkpoint
          </button>
        </div>
      )}

      {/* Lap checkpoints */}
      {laps.length > 0 && (
        <div className="mt-6 w-full max-w-md rounded-2xl border border-[var(--card-border)] bg-[var(--surface)]/70 p-3">
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--fg-subtle)] mb-2 px-1">
            Checkpoints ({laps.length}) · click name to edit
          </div>
          <div className="max-h-32 overflow-y-auto space-y-1">
            {laps.map((lap, idx) => {
              const defaultLabel = `#${laps.length - idx}`;
              const isEditing = editingLapId === lap.id;
              return (
                <div
                  key={lap.id}
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs font-mono"
                >
                  {isEditing ? (
                    <input
                      type="text"
                      value={editingLapText}
                      autoFocus
                      maxLength={32}
                      onChange={(e) => setEditingLapText(e.target.value)}
                      onBlur={() => {
                        onRenameLap(lap.id, editingLapText.trim());
                        setEditingLapId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          onRenameLap(lap.id, editingLapText.trim());
                          setEditingLapId(null);
                        } else if (e.key === "Escape") {
                          setEditingLapId(null);
                        }
                      }}
                      className="w-36 rounded border border-[var(--accent)] bg-[var(--input-bg)] px-2 py-0.5 text-xs text-[var(--fg)] outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLapId(lap.id);
                        setEditingLapText(lap.name || "");
                      }}
                      className="truncate max-w-[140px] text-left text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                      title="Click to rename checkpoint"
                    >
                      {lap.name ? lap.name : defaultLabel}
                    </button>
                  )}
                  <span className="text-[var(--fg)]">
                    +{formatTimerMs(lap.elapsedMs)}
                  </span>
                  <span className="text-[var(--fg-muted)]">
                    {formatTimerMs(lap.remainingMs)} left
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* End-of-Session Reflection (when completed) */}
      {timer.status === "completed" && !reflectionSaved && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveReflection(reflectionRating, reflectionNote.trim());
            setReflectionNote("");
            setReflectionSaved(true);
          }}
          className="mt-6 w-full max-w-md rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface-elevated)] p-4 space-y-3 animate-panel-in"
        >
          <div className="text-xs font-semibold text-[var(--fg)]">
            Session Complete — Quick Reflection
          </div>
          <div className="flex gap-1.5">
            {(
              [
                { id: "flow", label: "Flow" },
                { id: "focused", label: "Focused" },
                { id: "distracted", label: "Distracted" },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setReflectionRating(r.id)}
                className={`flex-1 rounded-full border py-1.5 text-xs font-medium transition cursor-pointer ${
                  reflectionRating === r.id
                    ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                    : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={reflectionNote}
              onChange={(e) => setReflectionNote(e.target.value)}
              placeholder="What did you finish? (optional)"
              maxLength={80}
              className="flex-1 rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              className="rounded-xl px-4 py-1.5 text-xs font-semibold text-zinc-950 cursor-pointer"
              style={{ background: theme.gradient }}
            >
              Save
            </button>
          </div>
        </form>
      )}

      {/* Ambient Focus Soundscapes */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--fg-subtle)] mr-1">
          Soundscape:
        </span>
        {(
          [
            { id: "none", label: "Off" },
            { id: "brown", label: "Brown Noise" },
            { id: "rain", label: "Soft Rain" },
            { id: "binaural", label: "Alpha Focus" },
          ] as const
        ).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onChangeSoundscape(s.id)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
              soundscape === s.id
                ? "border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--accent)]"
                : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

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
        <button
          type="button"
          onClick={onOpenModels}
          className="rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent)] hover:border-[var(--accent)] transition cursor-pointer"
        >
          Models &amp; Builder
        </button>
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
