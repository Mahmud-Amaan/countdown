"use client";

import { useState, useMemo } from "react";
import type { ThemeId } from "../lib/types";
import { THEMES } from "../lib/themes";
import { IconBook } from "./Icons";

interface RevisionItem {
  id: string;
  topic: string;
  initialDate: string; // YYYY-MM-DD
  interval: number; // days
  nextReview: string; // YYYY-MM-DD
  completedRevisions: number;
}

interface SpacedRepetitionProps {
  theme: ThemeId;
}

const REVISION_INTERVALS = [1, 3, 7, 14, 30]; // days

export function SpacedRepetition({ theme }: SpacedRepetitionProps) {
  const [items, setItems] = useState<RevisionItem[]>([]);
  const [newTopic, setNewTopic] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedInterval, setSelectedInterval] = useState(1);

  const themeData = THEMES[theme];

  const todayKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const addItem = () => {
    if (!newTopic.trim()) return;
    const today = new Date();
    const nextReview = new Date(today);
    nextReview.setDate(nextReview.getDate() + selectedInterval);
    const nextReviewKey = `${nextReview.getFullYear()}-${String(nextReview.getMonth() + 1).padStart(2, "0")}-${String(nextReview.getDate()).padStart(2, "0")}`;

    const newItem: RevisionItem = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      topic: newTopic.trim(),
      initialDate: todayKey,
      interval: selectedInterval,
      nextReview: nextReviewKey,
      completedRevisions: 0,
    };

    setItems((prev) => [newItem, ...prev]);
    setNewTopic("");
    setShowAddForm(false);
  };

  const markReviewed = (id: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const currentIdx = REVISION_INTERVALS.indexOf(item.interval);
        const nextInterval = currentIdx < REVISION_INTERVALS.length - 1
          ? REVISION_INTERVALS[currentIdx + 1]
          : item.interval * 2; // Continue doubling after 30 days
        const nextReview = new Date();
        nextReview.setDate(nextReview.getDate() + nextInterval);
        const nextReviewKey = `${nextReview.getFullYear()}-${String(nextReview.getMonth() + 1).padStart(2, "0")}-${String(nextReview.getDate()).padStart(2, "0")}`;
        return {
          ...item,
          interval: nextInterval,
          nextReview: nextReviewKey,
          completedRevisions: item.completedRevisions + 1,
        };
      })
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Get items due for review today or overdue
  const dueToday = items.filter((item) => item.nextReview <= todayKey);
  const upcoming = items.filter((item) => item.nextReview > todayKey).slice(0, 5);

  const daysUntil = (dateStr: string) => {
    const target = new Date(dateStr);
    const today = new Date();
    return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="w-full max-w-md mx-auto mt-8 rounded-2xl border border-[var(--card-border)] bg-[var(--surface)]/70 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <IconBook width={16} height={16} style={{ color: themeData.accent }} />
          <span className="text-xs font-semibold text-[var(--fg)]">Spaced Repetition</span>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm(!showAddForm)}
          className="text-[10px] font-mono text-[var(--fg-muted)] hover:text-[var(--fg)] transition cursor-pointer"
        >
          {showAddForm ? "Cancel" : "+ Add Topic"}
        </button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <div className="mb-4 space-y-2 rounded-lg border border-[var(--card-border)] bg-[var(--surface-elevated)] p-3">
          <input
            type="text"
            value={newTopic}
            onChange={(e) => setNewTopic(e.target.value)}
            placeholder="Topic to revise (e.g., Rochona, English Grammar)..."
            className="w-full rounded-lg border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-1.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            onKeyDown={(e) => e.key === "Enter" && addItem()}
          />
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-[var(--fg-subtle)]">Interval:</span>
            <div className="flex gap-1">
              {REVISION_INTERVALS.map((interval) => (
                <button
                  key={interval}
                  type="button"
                  onClick={() => setSelectedInterval(interval)}
                  className={`rounded px-2 py-0.5 text-[10px] font-mono transition cursor-pointer ${
                    selectedInterval === interval
                      ? "bg-[var(--fg)] text-[var(--bg)]"
                      : "bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {interval}d
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={addItem}
            className="w-full rounded-lg py-1.5 text-xs font-semibold text-zinc-950 transition hover:brightness-110 cursor-pointer"
            style={{ background: themeData.gradient }}
          >
            Add to Revision Schedule
          </button>
        </div>
      )}

      {/* Due today section */}
      {dueToday.length > 0 && (
        <div className="mb-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-rose-400 mb-2">
            Due Today ({dueToday.length})
          </div>
          <div className="space-y-1.5">
            {dueToday.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-2"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-[var(--fg)] truncate">{item.topic}</div>
                  <div className="text-[10px] font-mono text-[var(--fg-subtle)]">
                    {item.interval}d interval · {item.completedRevisions} revisions
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => markReviewed(item.id)}
                    className="rounded-full bg-[var(--fg)] px-2.5 py-1 text-[10px] font-semibold text-[var(--bg)] transition hover:opacity-80 cursor-pointer"
                  >
                    Reviewed
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-[10px] text-[var(--fg-subtle)] hover:text-rose-400 transition cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming section */}
      {upcoming.length > 0 && (
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--fg-subtle)] mb-2">
            Upcoming
          </div>
          <div className="space-y-1.5">
            {upcoming.map((item) => {
              const days = daysUntil(item.nextReview);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-[var(--card-border)] bg-[var(--surface)] px-2.5 py-2"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-[var(--fg)] truncate">{item.topic}</div>
                    <div className="text-[10px] font-mono text-[var(--fg-subtle)]">
                      Next: {item.nextReview} · {item.interval}d interval
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-[var(--fg-muted)]">
                      {days === 0 ? "Today" : `${days}d`}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-[10px] text-[var(--fg-subtle)] hover:text-rose-400 transition cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {items.length === 0 && !showAddForm && (
        <div className="text-center py-4">
          <p className="text-xs text-[var(--fg-muted)]">No revision items yet</p>
          <p className="text-[10px] text-[var(--fg-subtle)] mt-1">
            Add topics to get spaced repetition reminders (1d, 3d, 7d, 14d, 30d)
          </p>
        </div>
      )}
    </div>
  );
}
