"use client";

import { useMemo, useState } from "react";
import { CATEGORIES, CATEGORY_LABELS, THEMES } from "../lib/themes";
import {
  computeBreakdown,
  formatCompactRemaining,
  formatTargetDate,
} from "../lib/time";
import type { CategoryId, CountdownEvent } from "../lib/types";
import {
  IconCalendar,
  IconCopy,
  IconEdit,
  IconPin,
  IconRepeat,
  IconSearch,
  IconShare,
  IconTrash,
} from "./Icons";

interface EventListProps {
  events: CountdownEvent[];
  activeId: string;
  nowMs: number;
  onSelect: (id: string) => void;
  onEdit: (event: CountdownEvent) => void;
  onDuplicate: (event: CountdownEvent) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onShare: (event: CountdownEvent) => void;
  onExportIcs: (event: CountdownEvent) => void;
}

export function EventList({
  events,
  activeId,
  nowMs,
  onSelect,
  onEdit,
  onDuplicate,
  onDelete,
  onTogglePin,
  onShare,
  onExportIcs,
}: EventListProps) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | "all">("all");

  const sortedAndFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((ev) => {
        if (categoryFilter !== "all" && ev.category !== categoryFilter) {
          return false;
        }
        if (!q) return true;
        return (
          ev.title.toLowerCase().includes(q) ||
          (ev.subtitle || "").toLowerCase().includes(q) ||
          CATEGORY_LABELS[ev.category].toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) {
          return a.pinned ? -1 : 1;
        }
        return new Date(a.targetIso).getTime() - new Date(b.targetIso).getTime();
      });
  }, [events, query, categoryFilter]);

  const usedCategories = useMemo(() => {
    const set = new Set<CategoryId>(events.map((e) => e.category));
    return CATEGORIES.filter((c) => set.has(c.id));
  }, [events]);

  return (
    <section className="mt-10 sm:mt-14">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--fg-muted)]">
            All Countdowns
          </h2>
          <span className="rounded-full bg-[var(--surface)] border border-[var(--card-border)] px-2 py-0.5 text-[11px] font-mono text-[var(--fg-subtle)]">
            {events.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {events.length > 2 && (
            <div className="relative">
              <IconSearch
                width={14}
                height={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--fg-subtle)]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="w-40 sm:w-48 rounded-full border border-[var(--card-border)] bg-[var(--surface)] pl-8 pr-3 py-1.5 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--accent)] transition"
              />
            </div>
          )}
        </div>
      </div>

      {usedCategories.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-5">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-full px-3 py-1 text-xs font-medium border transition cursor-pointer ${
              categoryFilter === "all"
                ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            All
          </button>
          {usedCategories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(c.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition cursor-pointer ${
                categoryFilter === c.id
                  ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                  : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {sortedAndFiltered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--card-border)] py-12 text-center text-sm text-[var(--fg-muted)]">
          No countdowns match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedAndFiltered.map((ev) => {
            const theme = THEMES[ev.theme];
            const breakdown = computeBreakdown(ev.targetIso, ev.createdAtIso, nowMs);
            const isActive = ev.id === activeId;

            return (
              <div
                key={ev.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(ev.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(ev.id);
                  }
                }}
                className={`group relative flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-[var(--surface-elevated)] shadow-xl"
                    : "border-[var(--card-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)]"
                }`}
                style={
                  isActive
                    ? {
                        borderColor: theme.accent,
                        boxShadow: `0 12px 36px -18px ${theme.glow}`,
                      }
                    : undefined
                }
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ background: theme.accent }}
                        />
                        <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)]">
                          {CATEGORY_LABELS[ev.category]}
                        </span>
                        {ev.recurrence !== "none" && (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]"
                            title={`Repeats ${ev.recurrence}`}
                          >
                            <IconRepeat width={11} height={11} />
                            {ev.recurrence}
                          </span>
                        )}
                      </div>
                      <h3 className="truncate text-base font-semibold text-[var(--fg)]">
                        {ev.title}
                      </h3>
                      <p className="truncate text-xs text-[var(--fg-subtle)] mt-0.5">
                        {formatTargetDate(ev.targetIso, ev.timezone)}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className="font-mono text-sm sm:text-base font-semibold tabular-nums"
                        style={{ color: breakdown.isPast ? theme.accent : "var(--fg)" }}
                      >
                        {breakdown.isPast && !ev.countUpAfterComplete
                          ? "Reached"
                          : formatCompactRemaining(breakdown)}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--fg-subtle)] mt-0.5">
                        {breakdown.isPast ? "since target" : `${breakdown.progress.toFixed(0)}%`}
                      </div>
                    </div>
                  </div>

                  {/* Mini progress bar */}
                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ring-track)]">
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${Math.max(2, breakdown.progress)}%`,
                        background: theme.gradient,
                      }}
                    />
                  </div>
                </div>

                {/* Action strip */}
                <div
                  className="mt-3.5 flex items-center justify-end gap-1 opacity-75 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onTogglePin(ev.id)}
                    title={ev.pinned ? "Unpin" : "Pin to top"}
                    aria-label={ev.pinned ? "Unpin countdown" : "Pin countdown"}
                    className={`flex h-7 w-7 items-center justify-center rounded-lg transition cursor-pointer ${
                      ev.pinned
                        ? "text-[var(--fg)] bg-[var(--surface-hover)]"
                        : "text-[var(--fg-subtle)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    <IconPin width={13} height={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onShare(ev)}
                    title="Copy share link"
                    aria-label="Share countdown link"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-subtle)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                  >
                    <IconShare width={13} height={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportIcs(ev)}
                    title="Download calendar file (.ics)"
                    aria-label="Download .ics"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-subtle)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                  >
                    <IconCalendar width={13} height={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicate(ev)}
                    title="Duplicate"
                    aria-label="Duplicate countdown"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-subtle)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                  >
                    <IconCopy width={13} height={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(ev)}
                    title="Edit"
                    aria-label="Edit countdown"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-subtle)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                  >
                    <IconEdit width={13} height={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(ev.id)}
                    title="Delete"
                    aria-label="Delete countdown"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--fg-subtle)] hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                  >
                    <IconTrash width={13} height={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
