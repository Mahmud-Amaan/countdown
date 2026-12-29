"use client";

import { useState } from "react";
import type { DailyNote } from "../lib/types";
import { getTodayKey } from "../lib/time";
import { IconX } from "./Icons";

interface DailyNotesModalProps {
  open: boolean;
  onClose: () => void;
  dailyNotes: DailyNote[];
  onSave: (todayNote: string, yesterdayNote: string) => void;
  accentColor: string;
  gradient: string;
}

export function DailyNotesModal({
  open,
  onClose,
  dailyNotes,
  onSave,
  gradient,
}: DailyNotesModalProps) {
  const [todayNote, setTodayNote] = useState("");
  const [yesterdayNote, setYesterdayNote] = useState("");
  const [initialized, setInitialized] = useState(false);

  // Load existing note for today when modal opens (lazy initialization)
  const handleOpen = () => {
    if (!initialized) {
      const todayKey = getTodayKey();
      const existing = dailyNotes.find((n) => n.date === todayKey);
      if (existing) {
        setTodayNote(existing.todayNote);
        setYesterdayNote(existing.yesterdayNote);
      } else {
        setTodayNote("");
        setYesterdayNote("");
      }
      setInitialized(true);
    }
  };

  // Reset initialized when modal closes
  const handleClose = () => {
    setInitialized(false);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(todayNote, yesterdayNote);
    handleClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      onClick={handleClose}
      onMouseDown={handleOpen}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-[var(--card-border)] bg-[var(--surface-elevated)] shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--card-border)] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--fg)]">Daily Notes</h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Track what you finished today and yesterday
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            aria-label="Close"
          >
            <IconX width={16} height={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--fg)] mb-2">
              What did you finish today?
            </label>
            <textarea
              value={todayNote}
              onChange={(e) => setTodayNote(e.target.value)}
              placeholder="Write about today's accomplishments..."
              rows={4}
              maxLength={1000}
              className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--accent)] resize-none"
            />
            <div className="text-[10px] text-[var(--fg-subtle)] mt-1 text-right">
              {todayNote.length}/1000
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--fg)] mb-2">
              What did you finish yesterday?
            </label>
            <textarea
              value={yesterdayNote}
              onChange={(e) => setYesterdayNote(e.target.value)}
              placeholder="Write about yesterday's accomplishments..."
              rows={4}
              maxLength={1000}
              className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--accent)] resize-none"
            />
            <div className="text-[10px] text-[var(--fg-subtle)] mt-1 text-right">
              {yesterdayNote.length}/1000
            </div>
          </div>

          {/* Recent notes history */}
          {dailyNotes.length > 0 && (
            <div className="pt-3 border-t border-[var(--card-border)]">
              <h3 className="text-xs font-medium text-[var(--fg-muted)] mb-2">
                Recent Notes
              </h3>
              <div className="max-h-32 overflow-y-auto space-y-2">
                {dailyNotes.slice(0, 5).map((note) => (
                  <div
                    key={note.id}
                    className="rounded-lg border border-[var(--card-border)] bg-[var(--surface)] p-2.5"
                  >
                    <div className="text-[10px] font-mono text-[var(--fg-subtle)] mb-1">
                      {note.date}
                    </div>
                    {note.todayNote && (
                      <div className="text-xs text-[var(--fg)] mb-1">
                        <span className="font-medium">Today:</span> {note.todayNote}
                      </div>
                    )}
                    {note.yesterdayNote && (
                      <div className="text-xs text-[var(--fg-muted)]">
                        <span className="font-medium">Yesterday:</span> {note.yesterdayNote}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full px-5 py-2 text-xs font-semibold text-zinc-950 transition hover:brightness-110 cursor-pointer"
              style={{ background: gradient }}
            >
              Save Notes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
