"use client";

import { useState } from "react";
import { CATEGORIES, THEME_LIST, TIMEZONE_OPTIONS } from "../lib/themes";
import {
  DEFAULT_WORK_DAYS,
  DEFAULT_WORK_HOURS_PER_DAY,
  fromLocalDateTimeInput,
  toLocalDateTimeInput,
} from "../lib/time";
import type {
  CategoryId,
  CountdownEvent,
  Recurrence,
  ThemeId,
} from "../lib/types";
import { IconX } from "./Icons";

interface EventModalProps {
  open: boolean;
  initialEvent: CountdownEvent | null;
  onClose: () => void;
  onSave: (event: CountdownEvent) => void;
}

const RECURRENCE_OPTIONS: { value: Recurrence; label: string }[] = [
  { value: "none", label: "One-time" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

const QUICK_OFFSETS = [
  { label: "+1 min", ms: 60 * 1000 },
  { label: "+1 hour", ms: 60 * 60 * 1000 },
  { label: "+1 day", ms: 24 * 60 * 60 * 1000 },
  { label: "+1 week", ms: 7 * 24 * 60 * 60 * 1000 },
  { label: "+30 days", ms: 30 * 24 * 60 * 60 * 1000 },
];

const WEEKDAY_BUTTONS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

function computeDefaultTargetInput(): string {
  const now = new Date();
  const target = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  target.setMinutes(0, 0, 0);
  return toLocalDateTimeInput(target.toISOString());
}

function computeOffsetInputs(msFromNow: number): { target: string; created: string } {
  const now = Date.now();
  return {
    target: toLocalDateTimeInput(new Date(now + msFromNow).toISOString()),
    created: toLocalDateTimeInput(new Date(now).toISOString()),
  };
}

function EventModalForm({
  initialEvent,
  onClose,
  onSave,
}: Omit<EventModalProps, "open">) {
  const [title, setTitle] = useState(initialEvent?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialEvent?.subtitle ?? "");
  const [targetInput, setTargetInput] = useState(() =>
    initialEvent
      ? toLocalDateTimeInput(initialEvent.targetIso)
      : computeDefaultTargetInput()
  );
  const [createdInput, setCreatedInput] = useState(() =>
    initialEvent
      ? toLocalDateTimeInput(initialEvent.createdAtIso)
      : toLocalDateTimeInput(new Date().toISOString())
  );
  const [category, setCategory] = useState<CategoryId>(
    initialEvent?.category ?? "event"
  );
  const [theme, setTheme] = useState<ThemeId>(initialEvent?.theme ?? "aurora");
  const [recurrence, setRecurrence] = useState<Recurrence>(
    initialEvent?.recurrence ?? "none"
  );
  const [countUp, setCountUp] = useState(
    initialEvent?.countUpAfterComplete ?? true
  );
  const [pinned, setPinned] = useState(Boolean(initialEvent?.pinned));
  const [timezone, setTimezone] = useState(initialEvent?.timezone ?? "");
  const [workDays, setWorkDays] = useState<number[]>(() =>
    initialEvent?.workDays && initialEvent.workDays.length > 0
      ? [...initialEvent.workDays]
      : [...DEFAULT_WORK_DAYS]
  );
  const [workHoursPerDay, setWorkHoursPerDay] = useState<number>(
    initialEvent?.workHoursPerDay ?? DEFAULT_WORK_HOURS_PER_DAY
  );
  const [error, setError] = useState("");

  const toggleWorkDay = (day: number) => {
    setWorkDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length === 1) return prev; // Keep at least 1 day selected
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Please enter a title for your countdown.");
      return;
    }
    if (!targetInput) {
      setError("Please pick a target date and time.");
      return;
    }
    const targetIso = fromLocalDateTimeInput(targetInput);
    const createdAtIso = createdInput
      ? fromLocalDateTimeInput(createdInput)
      : new Date().toISOString();

    const event: CountdownEvent = {
      id: initialEvent?.id || `evt-${crypto.randomUUID().slice(0, 8)}`,
      title: trimmed,
      subtitle: subtitle.trim() || undefined,
      targetIso,
      createdAtIso,
      category,
      theme,
      recurrence,
      countUpAfterComplete: countUp,
      pinned,
      timezone: timezone || undefined,
      workDays,
      workHoursPerDay: Math.min(24, Math.max(0.5, Number(workHoursPerDay) || DEFAULT_WORK_HOURS_PER_DAY)),
      celebratedTargetIso:
        initialEvent?.targetIso === targetIso
          ? initialEvent.celebratedTargetIso
          : undefined,
    };

    onSave(event);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--card-border)] bg-[var(--surface-elevated)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2
              id="event-modal-title"
              className="text-xl font-semibold tracking-tight text-[var(--fg)]"
            >
              {initialEvent ? "Edit Countdown" : "New Countdown"}
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Set your target moment, accent theme, and behavior.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--card-border)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            aria-label="Close modal"
          >
            <IconX width={16} height={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. Tokyo Trip, Product Launch, Birthday"
              autoFocus
              maxLength={60}
              className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--accent)] transition"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
              Subtitle <span className="normal-case opacity-60">(optional)</span>
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="A short note or motivation"
              maxLength={90}
              className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--accent)] transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                Target Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] font-mono outline-none focus:border-[var(--accent)] transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                Start Date <span className="normal-case opacity-60">(progress)</span>
              </label>
              <input
                type="datetime-local"
                value={createdInput}
                onChange={(e) => setCreatedInput(e.target.value)}
                className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] font-mono outline-none focus:border-[var(--accent)] transition"
              />
            </div>
          </div>

          {/* Quick preset chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] uppercase tracking-wider text-[var(--fg-subtle)] mr-1">
              Quick:
            </span>
            {QUICK_OFFSETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  const { target, created } = computeOffsetInputs(p.ms);
                  setTargetInput(target);
                  setCreatedInput(created);
                }}
                className="rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)] transition cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Accent theme swatches */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-2">
              Accent Theme
            </label>
            <div className="flex flex-wrap gap-2">
              {THEME_LIST.map((t) => {
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTheme(t.id)}
                    className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      active
                        ? "border-[var(--fg)] bg-[var(--surface-hover)] text-[var(--fg)]"
                        : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ background: t.swatch }}
                    />
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)] transition"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                Repeat
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as Recurrence)}
                className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)] transition"
              >
                {RECURRENCE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                Display Zone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)] transition"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz.value || "local"} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Work Schedule */}
          <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium uppercase tracking-wider text-[var(--fg-muted)]">
                Working Days
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[var(--fg-subtle)]">
                  Hours / day
                </span>
                <input
                  type="number"
                  min={0.5}
                  max={24}
                  step={0.5}
                  value={workHoursPerDay}
                  onChange={(e) =>
                    setWorkHoursPerDay(
                      Math.min(24, Math.max(0.5, Number(e.target.value) || 0.5))
                    )
                  }
                  className="w-16 rounded-lg border border-[var(--card-border)] bg-[var(--input-bg)] px-2 py-1 text-center font-mono text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAY_BUTTONS.map((day) => {
                const selected = workDays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleWorkDay(day.value)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                        : "border-[var(--card-border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="flex items-center gap-2.5 text-sm text-[var(--fg-muted)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={countUp}
                onChange={(e) => setCountUp(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--accent)]"
              />
              Count up after reaching zero
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[var(--fg-muted)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--accent)]"
              />
              Pin to top
            </label>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--card-border)]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[var(--card-border)] px-5 py-2 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full px-6 py-2 text-sm font-semibold text-zinc-950 shadow-lg transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
              style={{
                background: THEME_LIST.find((t) => t.id === theme)?.gradient,
              }}
            >
              {initialEvent ? "Save Changes" : "Create Countdown"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EventModal({
  open,
  initialEvent,
  onClose,
  onSave,
}: EventModalProps) {
  if (!open) return null;
  return (
    <EventModalForm
      key={initialEvent?.id ?? "new"}
      initialEvent={initialEvent}
      onClose={onClose}
      onSave={onSave}
    />
  );
}
