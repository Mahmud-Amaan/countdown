"use client";

import { useEffect, useState } from "react";
import { IconPlay, IconX } from "./Icons";

interface SosModalProps {
  open: boolean;
  onClose: () => void;
  accentColor: string;
  gradient: string;
  onStartMicroTimer: (minutes: number, label: string) => void;
  onOpenDistractionList: () => void;
}

const BREATH_PHASES = [
  { label: "Inhale Slowly", seconds: 4, scale: 1.25 },
  { label: "Hold", seconds: 4, scale: 1.25 },
  { label: "Exhale Gently", seconds: 4, scale: 0.9 },
  { label: "Rest", seconds: 4, scale: 0.9 },
];

export function SosModal({
  open,
  onClose,
  accentColor,
  gradient,
  onStartMicroTimer,
  onOpenDistractionList,
}: SosModalProps) {
  const [breathing, setBreathing] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(4);

  useEffect(() => {
    if (!open || !breathing) return;
    const id = window.setInterval(() => {
      setSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIdx((p) => (p + 1) % BREATH_PHASES.length);
        return 4;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, breathing]);

  if (!open) return null;

  const phase = BREATH_PHASES[phaseIdx];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-title"
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--card-border)] bg-[var(--surface-elevated)] p-6 shadow-2xl animate-panel-in space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-[0.2em] mb-1.5"
              style={{ background: `${accentColor}20`, color: accentColor }}
            >
              Psychological SOS · Urge Reset
            </span>
            <h2
              id="sos-title"
              className="text-xl font-semibold tracking-tight text-[var(--fg)]"
            >
              Distracted, yet wanting to study?
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-1">
              That tug-of-war is normal. Your brain is avoiding friction, not the goal.
              Reset in 30 seconds and start tiny.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--card-border)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            aria-label="Close SOS"
          >
            <IconX width={15} height={15} />
          </button>
        </div>

        {/* Guided Box Breathing */}
        <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--surface)] p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 transition-transform duration-1000 ease-in-out font-mono text-lg font-semibold"
              style={{
                borderColor: accentColor,
                color: accentColor,
                transform: breathing ? `scale(${phase.scale})` : "scale(1)",
                background: `${accentColor}15`,
              }}
            >
              {breathing ? secLeft : "4-4"}
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--fg)]">
                {breathing ? phase.label : "Box Breathing (16s cycle)"}
              </div>
              <div className="text-xs text-[var(--fg-muted)]">
                {breathing
                  ? "Follow the circle. Let the urge pass."
                  : "Calms amygdala fight-or-flight in 2 cycles."}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPhaseIdx(0);
              setSecLeft(4);
              setBreathing((b) => !b);
            }}
            className="rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] transition cursor-pointer shrink-0"
          >
            {breathing ? "Stop" : "Breathe"}
          </button>
        </div>

        {/* 3 Cognitive Reframes */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)]">
            3-Step Mental Reset
          </div>
          <div className="grid grid-cols-1 gap-2 text-xs">
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-3">
              <span className="font-semibold text-[var(--fg)]">1. Name the urge:</span>{" "}
              <span className="text-[var(--fg-muted)]">
                &ldquo;My brain wants easy dopamine right now. I don&apos;t have to obey it.&rdquo;
              </span>
            </div>
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-3">
              <span className="font-semibold text-[var(--fg)]">2. Shrink the target:</span>{" "}
              <span className="text-[var(--fg-muted)]">
                Don&apos;t study for 2 hours. Just open the page and do 1 problem or 1 paragraph.
              </span>
            </div>
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-3">
              <span className="font-semibold text-[var(--fg)]">3. 5-Minute Rule:</span>{" "}
              <span className="text-[var(--fg-muted)]">
                If you still want to stop after 5 minutes, you have permission to stop.
              </span>
            </div>
          </div>
        </div>

        {/* Quick Distraction Remedies */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)]">
            Quick Distraction Remedy
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                onStartMicroTimer(1, "Wall-Staring Reset (1m)");
                onClose();
              }}
              className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-3 text-left hover:border-[var(--accent)] transition cursor-pointer"
            >
              <div className="font-semibold text-[var(--fg)]">Wall-Staring 1m</div>
              <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                Zero-stimulus dopamine reset
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDistractionList();
              }}
              className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-3 text-left hover:border-[var(--accent)] transition cursor-pointer"
            >
              <div className="font-semibold text-[var(--fg)]">Check the List</div>
              <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                Open Distraction Register
              </div>
            </button>
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-3 text-left">
              <div className="font-semibold text-[var(--fg)]">Full Wudu Method</div>
              <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">
                Cool water &amp; physical reset
              </div>
            </div>
          </div>
        </div>

        {/* Instant Ignition Timers */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--card-border)]">
          <button
            type="button"
            onClick={() => {
              onStartMicroTimer(2, "2-Min Ignition");
              onClose();
            }}
            className="rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] transition cursor-pointer"
          >
            Start 2m Ignition
          </button>
          <button
            type="button"
            onClick={() => {
              onStartMicroTimer(5, "5-Min Anti-Procrastination");
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-zinc-950 shadow-lg transition hover:brightness-110 cursor-pointer"
            style={{ background: gradient }}
          >
            <IconPlay width={13} height={13} />
            Start 5m Focus Now
          </button>
        </div>
      </div>
    </div>
  );
}
