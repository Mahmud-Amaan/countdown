"use client";

import { THEME_LIST } from "../lib/themes";
import type { ChimeStyle, DisplayStyle, ThemeId } from "../lib/types";
import {
  IconActivity,
  IconMoon,
  IconSun,
  IconVolume,
  IconVolumeOff,
  IconX,
} from "./Icons";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  colorMode: "dark" | "light";
  onToggleColorMode: () => void;
  displayStyle: DisplayStyle;
  onChangeDisplayStyle: (style: DisplayStyle) => void;
  activeThemeId: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  chimeStyle: ChimeStyle;
  onChangeChime: (style: ChimeStyle) => void;
  tickEnabled: boolean;
  onToggleTick: () => void;
}

const STYLES: { id: DisplayStyle; label: string; key: string }[] = [
  { id: "flip", label: "Flip", key: "1" },
  { id: "minimal", label: "Minimal", key: "2" },
  { id: "radial", label: "Radial", key: "3" },
  { id: "orbit", label: "Orbit", key: "4" },
];

const CHIMES: { id: ChimeStyle; label: string }[] = [
  { id: "chime", label: "Chime" },
  { id: "bell", label: "Bell" },
  { id: "pulse", label: "Pulse" },
  { id: "none", label: "Muted" },
];

export function SettingsModal({
  open,
  onClose,
  colorMode,
  onToggleColorMode,
  displayStyle,
  onChangeDisplayStyle,
  activeThemeId,
  onChangeTheme,
  chimeStyle,
  onChangeChime,
  tickEnabled,
  onToggleTick,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div
        className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-3xl border border-[var(--card-border)] bg-[var(--surface-elevated)] p-6 shadow-2xl animate-panel-in space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="settings-title"
              className="text-lg font-semibold tracking-tight text-[var(--fg)]"
            >
              Appearance &amp; Sound
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Customize clock style, accent color, and audio feedback.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--card-border)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            aria-label="Close settings"
          >
            <IconX width={15} height={15} />
          </button>
        </div>

        {/* Watch Style */}
        <div>
          <label className="block text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-2">
            Countdown Watch Style
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STYLES.map((s) => {
              const active = displayStyle === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onChangeDisplayStyle(s.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                      : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <span>{s.label}</span>
                  <span className="opacity-50 font-mono text-[10px]">{s.key}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Color */}
        <div>
          <label className="block text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-2">
            Accent Color
          </label>
          <div className="flex flex-wrap gap-2">
            {THEME_LIST.map((t) => {
              const active = activeThemeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTheme(t.id)}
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

        {/* Theme Mode & Tick */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onToggleColorMode}
            className="flex items-center justify-between rounded-2xl border border-[var(--card-border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
          >
            <span>{colorMode === "dark" ? "Dark Mode" : "Light Mode"}</span>
            {colorMode === "dark" ? (
              <IconMoon width={15} height={15} />
            ) : (
              <IconSun width={15} height={15} />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTick}
            className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-medium transition cursor-pointer ${
              tickEnabled
                ? "border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)]"
                : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            <span>Tick Sound</span>
            <IconActivity width={15} height={15} />
          </button>
        </div>

        {/* Completion Chime */}
        <div>
          <label className="block text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-2">
            Completion Chime
          </label>
          <div className="grid grid-cols-4 gap-2">
            {CHIMES.map((c) => {
              const active = chimeStyle === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChangeChime(c.id)}
                  className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                      : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {c.id === "none" ? (
                    <IconVolumeOff width={12} height={12} />
                  ) : (
                    <IconVolume width={12} height={12} />
                  )}
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Keyboard shortcuts */}
        <div className="border-t border-[var(--card-border)] pt-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)] mb-2.5">
            Keyboard Shortcuts
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-[var(--fg-muted)]">
            {[
              ["N", "New countdown"],
              ["F", "Zen fullscreen"],
              ["← / →", "Switch unit view"],
              ["1–4", "Switch watch style"],
              ["T", "Toggle tick"],
              ["Space", "Start / pause timer"],
            ].map(([k, desc]) => (
              <div key={k} className="flex items-center justify-between">
                <span>{desc}</span>
                <kbd className="rounded border border-[var(--card-border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg)]">
                  {k}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
