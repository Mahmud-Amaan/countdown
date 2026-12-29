"use client";

import { useState } from "react";
import type { TimerHistoryEntry } from "../lib/types";
import { formatTimerMs } from "../lib/time";
import { IconX, IconActivity } from "./Icons";

interface HistoryModalProps {
  open: boolean;
  onClose: () => void;
  timerHistory: TimerHistoryEntry[];
  onRename: (id: string, newLabel: string) => void;
  accentColor: string;
  gradient: string;
}

export function HistoryModal({
  open,
  onClose,
  timerHistory,
  onRename,
  accentColor,
  gradient,
}: HistoryModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");

  const handleStartEdit = (entry: TimerHistoryEntry) => {
    setEditingId(entry.id);
    setEditingLabel(entry.label);
  };

  const handleSaveEdit = () => {
    if (editingId && editingLabel.trim()) {
      onRename(editingId, editingLabel.trim());
      setEditingId(null);
      setEditingLabel("");
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingLabel("");
  };

  // Group by date
  const grouped = timerHistory.reduce((acc, entry) => {
    if (!acc[entry.date]) {
      acc[entry.date] = [];
    }
    acc[entry.date].push(entry);
    return acc;
  }, {} as Record<string, TimerHistoryEntry[]>);

  // Calculate daily totals
  const dailyTotals = Object.entries(grouped).map(([date, entries]) => {
    const totalMinutes = entries.reduce((sum, e) => sum + e.totalFocusMinutes, 0);
    const totalSessions = entries.reduce((sum, e) => sum + e.completedSessions, 0);
    return { date, entries, totalMinutes, totalSessions };
  }).sort((a, b) => b.date.localeCompare(a.date));

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[80vh] flex flex-col rounded-2xl border border-[var(--card-border)] bg-[var(--surface-elevated)] shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-4 shrink-0">
          <div className="flex items-center gap-2">
            <IconActivity width={18} height={18} style={{ color: accentColor }} />
            <div>
              <h2 className="text-base font-semibold text-[var(--fg)]">Timer History</h2>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                Track your daily focus sessions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            aria-label="Close"
          >
            <IconX width={16} height={16} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {dailyTotals.length === 0 ? (
            <div className="text-center py-12">
              <IconActivity width={32} height={32} className="mx-auto text-[var(--fg-subtle)] mb-3" />
              <p className="text-sm text-[var(--fg-muted)]">No timer history yet</p>
              <p className="text-xs text-[var(--fg-subtle)] mt-1">
                Complete some timers to see your history here
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {dailyTotals.map(({ date, entries, totalMinutes, totalSessions }) => (
                <div key={date} className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs font-mono text-[var(--fg-subtle)]">{date}</div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-[var(--fg-muted)]">
                        {totalSessions} session{totalSessions !== 1 ? "s" : ""}
                      </span>
                      <span className="font-mono text-[var(--fg)]" style={{ color: accentColor }}>
                        {Math.floor(totalMinutes)}m
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {entries.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between rounded-lg bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs"
                      >
                        {editingId === entry.id ? (
                          <div className="flex items-center gap-2 flex-1">
                            <input
                              type="text"
                              value={editingLabel}
                              onChange={(e) => setEditingLabel(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleSaveEdit();
                                if (e.key === "Escape") handleCancelEdit();
                              }}
                              autoFocus
                              className="flex-1 rounded border border-[var(--accent)] bg-[var(--input-bg)] px-2 py-0.5 text-[var(--fg)] outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleSaveEdit}
                              className="rounded px-2 py-0.5 text-[10px] font-semibold text-zinc-950 cursor-pointer"
                              style={{ background: gradient }}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              className="rounded px-2 py-0.5 text-[10px] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(entry)}
                              className="truncate text-left text-[var(--fg)] hover:text-[var(--accent)] cursor-pointer max-w-[180px]"
                              title="Click to rename"
                            >
                              {entry.label}
                            </button>
                            <div className="flex items-center gap-2 text-[var(--fg-muted)]">
                              <span className="font-mono">{formatTimerMs(entry.durationMs)}</span>
                              <span className="text-[10px] opacity-60">
                                {entry.completedSessions}x
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--card-border)] px-5 py-3 shrink-0">
          <div className="flex items-center justify-between text-xs text-[var(--fg-subtle)]">
            <span>Total sessions: {timerHistory.reduce((sum, e) => sum + e.completedSessions, 0)}</span>
            <span className="font-mono">
              Total focus: {Math.floor(timerHistory.reduce((sum, e) => sum + e.totalFocusMinutes, 0))}m
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
