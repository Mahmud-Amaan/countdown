"use client";

import { useState } from "react";
import { MOTIVATIONS, STUDY_MODELS } from "../lib/studyModels";
import type {
  DistractionEntry,
  DistractionTrigger,
  StudyModel,
  TimerPhase,
} from "../lib/types";
import { IconPlay, IconPlus, IconTrash, IconX } from "./Icons";

interface StudyToolkitModalProps {
  open: boolean;
  initialTab?: "models" | "distractions" | "motivations";
  onClose: () => void;
  accentColor: string;
  gradient: string;
  onStartModelTimer: (model: StudyModel) => void;
  customModels: StudyModel[];
  onSaveCustomModel: (model: StudyModel) => void;
  onDeleteCustomModel: (id: string) => void;
  distractions: DistractionEntry[];
  onAddDistraction: (note: string, trigger: DistractionTrigger) => void;
  onDeleteDistraction: (id: string) => void;
  onClearDistractions: () => void;
  customMotivations: string[];
  onAddMotivation: (quote: string) => void;
}

const TRIGGERS: { id: DistractionTrigger; label: string }[] = [
  { id: "phone", label: "Phone / Social" },
  { id: "thoughts", label: "Wandering Mind" },
  { id: "environment", label: "Noise / People" },
  { id: "fatigue", label: "Tired / Hungry" },
  { id: "other", label: "Other" },
];

export function StudyToolkitModal({
  open,
  initialTab = "models",
  onClose,
  accentColor,
  gradient,
  onStartModelTimer,
  customModels,
  onSaveCustomModel,
  onDeleteCustomModel,
  distractions,
  onAddDistraction,
  onDeleteDistraction,
  onClearDistractions,
  customMotivations,
  onAddMotivation,
}: StudyToolkitModalProps) {
  const [tab, setTab] = useState<"models" | "distractions" | "motivations">(initialTab);
  const [note, setNote] = useState("");
  const [trigger, setTrigger] = useState<DistractionTrigger>("phone");
  const [newQuote, setNewQuote] = useState("");
  const [quoteIdx, setQuoteIdx] = useState(0);

  // Custom model builder state
  const [showBuilder, setShowBuilder] = useState(false);
  const [modelName, setModelName] = useState("");
  const [modelDesc, setModelDesc] = useState("");
  const [phases, setPhases] = useState<TimerPhase[]>([
    { id: "c-1", label: "Setup & Objective", minutes: 5, kind: "setup" },
    { id: "c-2", label: "Deep Focus", minutes: 25, kind: "focus" },
    { id: "c-3", label: "Short Break", minutes: 5, kind: "break" },
  ]);

  if (!open) return null;

  const allModels = [...customModels, ...STUDY_MODELS];

  const handleAddPhase = () => {
    setPhases((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}-${prev.length}`,
        label: `Phase ${prev.length + 1}`,
        minutes: 15,
        kind: "focus",
      },
    ]);
  };

  const handleCreateModel = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = modelName.trim();
    if (!trimmed || phases.length === 0) return;
    const totalFocus = phases
      .filter((p) => p.kind === "focus" || p.kind === "setup")
      .reduce((acc, p) => acc + p.minutes, 0);
    const totalBreak = phases
      .filter((p) => p.kind === "break")
      .reduce((acc, p) => acc + p.minutes, 0);
    const tagline = phases.map((p) => `${p.minutes}m`).join(" · ");

    const newModel: StudyModel = {
      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
      name: trimmed,
      tagline,
      focusMinutes: totalFocus || phases[0].minutes,
      breakMinutes: totalBreak,
      description:
        modelDesc.trim() || `Custom ${phases.length}-phase sequence timer.`,
      bestFor: "Personalized study workflow",
      steps: phases.map((p) => `${p.label} (${p.minutes}m)`),
      phases: phases.map((p) => ({
        ...p,
        label: p.label.trim() || "Phase",
        minutes: Math.max(1, Math.min(180, Number(p.minutes) || 1)),
      })),
      isCustom: true,
    };

    onSaveCustomModel(newModel);
    setModelName("");
    setModelDesc("");
    setShowBuilder(false);
  };

  const allMotivations = [
    ...customMotivations.map((q) => ({ quote: q, author: "You" })),
    ...MOTIVATIONS,
  ];
  const currentMotivation = allMotivations[quoteIdx % allMotivations.length];

  const handleLogDistraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    onAddDistraction(note.trim(), trigger);
    setNote("");
  };

  const handleSaveQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuote.trim()) return;
    onAddMotivation(newQuote.trim());
    setNewQuote("");
    setQuoteIdx(0);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="toolkit-title"
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-[var(--card-border)] bg-[var(--surface-elevated)] p-6 shadow-2xl animate-panel-in space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="toolkit-title"
              className="text-lg font-semibold tracking-tight text-[var(--fg)]"
            >
              Study Toolkit
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Proven study models, distraction register, and focus motivations.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--card-border)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            aria-label="Close toolkit"
          >
            <IconX width={15} height={15} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-full border border-[var(--card-border)] bg-[var(--surface)] p-1 w-fit">
          {[
            { id: "models" as const, label: "Study Models" },
            {
              id: "distractions" as const,
              label: `Distractions (${distractions.length})`,
            },
            { id: "motivations" as const, label: "Motivations" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                tab === t.id
                  ? "bg-[var(--fg)] text-[var(--bg)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Study Models & Model-Oriented Timers */}
        {tab === "models" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[var(--fg-muted)]">
                Pick a study architecture or build your own multi-phase sequence.
              </span>
              <button
                type="button"
                onClick={() => setShowBuilder((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] transition cursor-pointer shrink-0"
              >
                <IconPlus width={12} height={12} />
                {showBuilder ? "Close Builder" : "Custom Model"}
              </button>
            </div>

            {showBuilder && (
              <form
                onSubmit={handleCreateModel}
                className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] p-4 space-y-3 animate-panel-in"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    placeholder="Model name (e.g. Math Sprint)"
                    maxLength={40}
                    required
                    className="rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    type="text"
                    value={modelDesc}
                    onChange={(e) => setModelDesc(e.target.value)}
                    placeholder="Short goal or note (optional)"
                    maxLength={80}
                    className="rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--fg-subtle)]">
                    Phases ({phases.length})
                  </div>
                  {phases.map((p, idx) => (
                    <div key={p.id} className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-mono text-[var(--fg-subtle)] w-4">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={p.label}
                        onChange={(e) =>
                          setPhases((prev) =>
                            prev.map((item) =>
                              item.id === p.id ? { ...item, label: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Phase label"
                        maxLength={32}
                        className="flex-1 min-w-[120px] rounded-lg border border-[var(--card-border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                      />
                      <input
                        type="number"
                        min={1}
                        max={180}
                        value={p.minutes}
                        onChange={(e) =>
                          setPhases((prev) =>
                            prev.map((item) =>
                              item.id === p.id
                                ? { ...item, minutes: Number(e.target.value) || 1 }
                                : item
                            )
                          )
                        }
                        className="w-16 rounded-lg border border-[var(--card-border)] bg-[var(--input-bg)] px-2 py-1.5 text-center font-mono text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                      />
                      <span className="text-[11px] text-[var(--fg-subtle)]">min</span>
                      <select
                        value={p.kind}
                        onChange={(e) =>
                          setPhases((prev) =>
                            prev.map((item) =>
                              item.id === p.id
                                ? {
                                    ...item,
                                    kind: e.target.value as TimerPhase["kind"],
                                  }
                                : item
                            )
                          )
                        }
                        className="rounded-lg border border-[var(--card-border)] bg-[var(--input-bg)] px-2 py-1.5 text-xs text-[var(--fg)] outline-none"
                      >
                        <option value="setup">Setup</option>
                        <option value="focus">Focus</option>
                        <option value="break">Break</option>
                        <option value="eval">Eval</option>
                      </select>
                      {phases.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPhases((prev) => prev.filter((item) => item.id !== p.id))
                          }
                          className="text-[var(--fg-subtle)] hover:text-rose-400 cursor-pointer"
                          aria-label="Remove phase"
                        >
                          <IconTrash width={13} height={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleAddPhase}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <IconPlus width={12} height={12} />
                    Add Phase
                  </button>
                  <button
                    type="submit"
                    className="rounded-full px-4 py-1.5 text-xs font-semibold text-zinc-950 cursor-pointer"
                    style={{ background: gradient }}
                  >
                    Save Model
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allModels.map((model) => (
                <div
                  key={model.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--card-border)] bg-[var(--surface)] p-4 space-y-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--fg)] leading-snug">
                        {model.name}
                      </h3>
                      {model.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomModel(model.id)}
                          className="text-[var(--fg-subtle)] hover:text-rose-400 cursor-pointer shrink-0"
                          aria-label="Delete custom model"
                        >
                          <IconTrash width={12} height={12} />
                        </button>
                      )}
                    </div>
                    <div className="mt-1.5">
                      <span
                        className="inline-block max-w-full rounded-full px-2.5 py-0.5 text-[10px] font-mono leading-relaxed"
                        style={{
                          background: `${accentColor}1f`,
                          color: accentColor,
                        }}
                      >
                        {model.tagline}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[var(--fg-muted)] leading-relaxed">
                      {model.description}
                    </p>
                    <p className="mt-2 text-[11px] text-[var(--fg-subtle)]">
                      <strong className="text-[var(--fg-muted)]">Best for:</strong>{" "}
                      {model.bestFor}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onStartModelTimer(model);
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold text-zinc-950 transition hover:brightness-110 cursor-pointer"
                    style={{ background: gradient }}
                  >
                    <IconPlay width={12} height={12} />
                    Start {model.phases ? `${model.phases.length}-Phase` : `${model.focusMinutes}m`} Timer
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Distraction Register */}
        {tab === "distractions" && (
          <div className="space-y-4">
            <form onSubmit={handleLogDistraction} className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {TRIGGERS.map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => setTrigger(tr.id)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                      trigger === tr.id
                        ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                        : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                    }`}
                  >
                    {tr.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What pulled your attention? (write it down & return)"
                  maxLength={100}
                  className="flex-1 rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3.5 py-2 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold text-zinc-950 cursor-pointer"
                  style={{ background: gradient }}
                >
                  <IconPlus width={13} height={13} />
                  Log
                </button>
              </div>
            </form>

            {distractions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--card-border)] py-10 text-center text-xs text-[var(--fg-muted)]">
                No distractions logged yet. Externalize them here instead of acting on them.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[var(--fg-subtle)]">
                  <span>Logged distractions ({distractions.length})</span>
                  <button
                    type="button"
                    onClick={onClearDistractions}
                    className="hover:text-rose-400 transition cursor-pointer"
                  >
                    Clear all
                  </button>
                </div>
                <div className="max-h-56 overflow-y-auto space-y-1.5">
                  {distractions.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--card-border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-[var(--fg)] truncate">{d.note}</div>
                        <div className="text-[10px] font-mono text-[var(--fg-subtle)] mt-0.5">
                          {d.trigger} ·{" "}
                          {new Date(d.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteDistraction(d.id)}
                        className="text-[var(--fg-subtle)] hover:text-rose-400 transition cursor-pointer shrink-0"
                        aria-label="Remove distraction"
                      >
                        <IconTrash width={13} height={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Motivations */}
        {tab === "motivations" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--surface)] p-5 text-center space-y-3">
              <p className="text-base sm:text-lg font-medium text-[var(--fg)] leading-relaxed">
                &ldquo;{currentMotivation.quote}&rdquo;
              </p>
              <div className="text-xs font-mono text-[var(--fg-subtle)]">
                — {currentMotivation.author}
              </div>
              <button
                type="button"
                onClick={() => setQuoteIdx((i) => i + 1)}
                className="rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] transition cursor-pointer"
              >
                Next Motivation
              </button>
            </div>

            <form onSubmit={handleSaveQuote} className="flex gap-2">
              <input
                type="text"
                value={newQuote}
                onChange={(e) => setNewQuote(e.target.value)}
                placeholder="Add your own personal motivation..."
                maxLength={120}
                className="flex-1 rounded-xl border border-[var(--card-border)] bg-[var(--input-bg)] px-3.5 py-2 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] outline-none focus:border-[var(--accent)]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold text-zinc-950 cursor-pointer"
                style={{ background: gradient }}
              >
                Save
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
