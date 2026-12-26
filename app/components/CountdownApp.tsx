"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playChime } from "../lib/sound";
import { CATEGORY_LABELS, THEMES } from "../lib/themes";
import {
  advanceRecurrence,
  buildShareUrl,
  computeBreakdown,
  createSeedEvents,
  downloadIcs,
  formatCompactRemaining,
  formatTargetDate,
  parseSharedEvent,
} from "../lib/time";
import type {
  AppMode,
  ChimeStyle,
  CountdownEvent,
  DisplayStyle,
  QuickTimerState,
  UnitMode,
} from "../lib/types";
import { ClockDisplay } from "./ClockDisplay";
import { Confetti } from "./Confetti";
import { EventList } from "./EventList";
import { EventModal } from "./EventModal";
import {
  IconBell,
  IconCalendar,
  IconCheck,
  IconClock,
  IconEdit,
  IconKeyboard,
  IconMaximize,
  IconMinimize,
  IconMoon,
  IconPlus,
  IconRepeat,
  IconShare,
  IconSparkles,
  IconSun,
  IconTimer,
  IconVolume,
  IconVolumeOff,
  IconX,
} from "./Icons";
import { QuickTimer } from "./QuickTimer";

const STORAGE_KEYS = {
  events: "epoch.events.v1",
  activeId: "epoch.activeId.v1",
  displayStyle: "epoch.displayStyle.v1",
  colorMode: "epoch.colorMode.v1",
  chime: "epoch.chime.v1",
  centiseconds: "epoch.centiseconds.v1",
  timer: "epoch.quickTimer.v1",
};

const DISPLAY_STYLES: { id: DisplayStyle; label: string; key: string }[] = [
  { id: "flip", label: "Flip", key: "1" },
  { id: "minimal", label: "Minimal", key: "2" },
  { id: "radial", label: "Radial", key: "3" },
  { id: "progress", label: "Horizon", key: "4" },
];

const UNIT_MODES: { id: UnitMode; label: string }[] = [
  { id: "standard", label: "D:H:M:S" },
  { id: "hours", label: "Hours" },
  { id: "minutes", label: "Minutes" },
  { id: "seconds", label: "Seconds" },
  { id: "workdays", label: "Workdays" },
];

const DEFAULT_TIMER: QuickTimerState = {
  label: "Pomodoro Focus",
  durationMs: 25 * 60 * 1000,
  remainingMs: 25 * 60 * 1000,
  endTimeMs: null,
  status: "idle",
  theme: "aurora",
};

export function CountdownApp() {
  const [mounted, setMounted] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  const [mode, setMode] = useState<AppMode>("countdowns");
  const [events, setEvents] = useState<CountdownEvent[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [displayStyle, setDisplayStyle] = useState<DisplayStyle>("flip");
  const [unitMode, setUnitMode] = useState<UnitMode>("standard");
  const [showCentiseconds, setShowCentiseconds] = useState(false);
  const [colorMode, setColorMode] = useState<"dark" | "light">("dark");
  const [chimeStyle, setChimeStyle] = useState<ChimeStyle>("chime");
  const [zenMode, setZenMode] = useState(false);

  const [timer, setTimer] = useState<QuickTimerState>(DEFAULT_TIMER);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CountdownEvent | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Hydrate persisted state and URL shared event on client mount
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      const initialNow = Date.now();
      setNowMs(initialNow);

      let loadedEvents: CountdownEvent[] = [];
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.events);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            loadedEvents = parsed as CountdownEvent[];
          }
        }
      } catch {
        // ignore corrupted storage
      }

      if (loadedEvents.length === 0) {
        loadedEvents = createSeedEvents(initialNow);
      }

      // Check URL for a shared countdown link (?e=...)
      let sharedActiveId: string | null = null;
      try {
        const params = new URLSearchParams(window.location.search);
        const sharedParam = params.get("e");
        if (sharedParam) {
          const shared = parseSharedEvent(sharedParam);
          if (shared) {
            loadedEvents = [shared, ...loadedEvents];
            sharedActiveId = shared.id;
            showToast(`Imported "${shared.title}"`);
            // Clean URL without reload
            window.history.replaceState({}, "", window.location.pathname);
          }
        }
      } catch {
        // ignore invalid url
      }

      setEvents(loadedEvents);

      const savedActive = localStorage.getItem(STORAGE_KEYS.activeId);
      if (sharedActiveId) {
        setActiveId(sharedActiveId);
      } else if (savedActive && loadedEvents.some((e) => e.id === savedActive)) {
        setActiveId(savedActive);
      } else {
        setActiveId(loadedEvents[0].id);
      }

      const savedStyle = localStorage.getItem(
        STORAGE_KEYS.displayStyle
      ) as DisplayStyle | null;
      if (
        savedStyle &&
        ["flip", "minimal", "radial", "progress"].includes(savedStyle)
      ) {
        setDisplayStyle(savedStyle);
      }

      const savedMode = localStorage.getItem(STORAGE_KEYS.colorMode);
      if (savedMode === "light" || savedMode === "dark") {
        setColorMode(savedMode);
      }

      const savedChime = localStorage.getItem(
        STORAGE_KEYS.chime
      ) as ChimeStyle | null;
      if (savedChime && ["chime", "bell", "pulse", "none"].includes(savedChime)) {
        setChimeStyle(savedChime);
      }

      const savedCs = localStorage.getItem(STORAGE_KEYS.centiseconds);
      if (savedCs === "true") {
        setShowCentiseconds(true);
      }

      try {
        const rawTimer = localStorage.getItem(STORAGE_KEYS.timer);
        if (rawTimer) {
          const parsedTimer = JSON.parse(rawTimer) as QuickTimerState;
          if (parsedTimer && typeof parsedTimer.durationMs === "number") {
            setTimer(parsedTimer);
          }
        }
      } catch {
        // ignore
      }

      setMounted(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [showToast]);

  // Apply light/dark theme attribute on <html>
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.dataset.theme = colorMode;
    localStorage.setItem(STORAGE_KEYS.colorMode, colorMode);
  }, [colorMode, mounted]);

  // Persist state slices
  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
  }, [events, mounted]);

  useEffect(() => {
    if (!mounted || !activeId) return;
    localStorage.setItem(STORAGE_KEYS.activeId, activeId);
  }, [activeId, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.displayStyle, displayStyle);
  }, [displayStyle, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.chime, chimeStyle);
  }, [chimeStyle, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.centiseconds, String(showCentiseconds));
  }, [showCentiseconds, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.timer, JSON.stringify(timer));
  }, [timer, mounted]);

  // Keep refs of latest state for the interval ticker so recurring rollovers
  // and completion celebrations run inside the timer callback (no effect loops).
  const eventsRef = useRef(events);
  const timerRef = useRef(timer);
  const chimeRef = useRef(chimeStyle);
  useEffect(() => {
    eventsRef.current = events;
    timerRef.current = timer;
    chimeRef.current = chimeStyle;
  });

  // High-precision wall-clock ticker (faster when centiseconds or running timer)
  useEffect(() => {
    if (!mounted) return;
    const intervalMs =
      showCentiseconds || (mode === "timer" && timer.status === "running")
        ? 45
        : 200;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      // Check countdown rollovers & completion celebrations
      const currentEvents = eventsRef.current;
      let changed = false;
      let celebrateTitle: string | null = null;
      const updated = currentEvents.map((ev) => {
        const targetMs = new Date(ev.targetIso).getTime();
        if (Number.isNaN(targetMs) || targetMs > now) return ev;

        const nextIso = advanceRecurrence(ev.targetIso, ev.recurrence, now);
        if (nextIso) {
          changed = true;
          return {
            ...ev,
            createdAtIso: ev.targetIso,
            targetIso: nextIso,
            celebratedTargetIso: undefined,
          };
        }

        if (
          ev.celebratedTargetIso !== ev.targetIso &&
          now - targetMs < 60_000
        ) {
          changed = true;
          celebrateTitle = ev.title;
          return { ...ev, celebratedTargetIso: ev.targetIso };
        }

        return ev;
      });

      if (changed) {
        eventsRef.current = updated;
        setEvents(updated);
        if (celebrateTitle) {
          setConfettiTrigger((c) => c + 1);
          playChime(chimeRef.current);
          showToast(`"${celebrateTitle}" has arrived!`);
          if (
            typeof Notification !== "undefined" &&
            Notification.permission === "granted"
          ) {
            new Notification("Epoch Countdown", {
              body: `"${celebrateTitle}" has arrived!`,
            });
          }
        }
      }

      // Check quick timer completion
      const currentTimer = timerRef.current;
      if (
        currentTimer.status === "running" &&
        currentTimer.endTimeMs !== null &&
        now >= currentTimer.endTimeMs
      ) {
        const finished: QuickTimerState = {
          ...currentTimer,
          remainingMs: 0,
          endTimeMs: null,
          status: "completed",
        };
        timerRef.current = finished;
        setTimer(finished);
        setConfettiTrigger((c) => c + 1);
        playChime(chimeRef.current);
        showToast(`${currentTimer.label} complete!`);
        if (
          typeof Notification !== "undefined" &&
          Notification.permission === "granted"
        ) {
          new Notification("Epoch Timer Complete", {
            body: `${currentTimer.label} is finished!`,
          });
        }
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [mounted, showCentiseconds, mode, timer.status, showToast]);

  const liveTimerRemainingMs = useMemo(() => {
    if (timer.status === "running" && timer.endTimeMs !== null) {
      return Math.max(0, timer.endTimeMs - nowMs);
    }
    return timer.remainingMs;
  }, [timer, nowMs]);

  const activeEvent = useMemo(() => {
    return events.find((e) => e.id === activeId) || events[0] || null;
  }, [events, activeId]);

  const activeTheme = useMemo(() => {
    if (mode === "timer") return THEMES[timer.theme];
    return THEMES[activeEvent?.theme || "aurora"];
  }, [mode, timer.theme, activeEvent?.theme]);

  const activeBreakdown = useMemo(() => {
    if (!activeEvent) return null;
    return computeBreakdown(activeEvent.targetIso, activeEvent.createdAtIso, nowMs);
  }, [activeEvent, nowMs]);

  // Update document title with live countdown
  useEffect(() => {
    if (!mounted) return;
    if (mode === "timer" && timer.status === "running") {
      const secs = Math.ceil(liveTimerRemainingMs / 1000);
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      document.title = `${String(m).padStart(2, "0")}:${String(s).padStart(
        2,
        "0"
      )} — ${timer.label} | Epoch`;
      return;
    }
    if (activeEvent && activeBreakdown) {
      document.title = `${formatCompactRemaining(activeBreakdown)} — ${
        activeEvent.title
      } | Epoch`;
    } else {
      document.title = "Epoch — Precision Countdown";
    }
  }, [mounted, mode, timer.status, timer.label, liveTimerRemainingMs, activeEvent, activeBreakdown]);

  // Timer actions
  const handleTimerStartPause = useCallback(() => {
    setTimer((prev) => {
      if (prev.status === "running") {
        const rem = prev.endTimeMs ? Math.max(0, prev.endTimeMs - Date.now()) : prev.remainingMs;
        return { ...prev, remainingMs: rem, endTimeMs: null, status: "paused" };
      }
      const baseMs = prev.status === "completed" || prev.remainingMs <= 0 ? prev.durationMs : prev.remainingMs;
      return {
        ...prev,
        remainingMs: baseMs,
        endTimeMs: Date.now() + baseMs,
        status: "running",
      };
    });
  }, []);

  const handleTimerReset = useCallback(() => {
    setTimer((prev) => ({
      ...prev,
      remainingMs: prev.durationMs,
      endTimeMs: null,
      status: "idle",
    }));
  }, []);

  const handleTimerPreset = useCallback((minutes: number, label: string) => {
    const ms = minutes * 60 * 1000;
    setTimer((prev) => ({
      ...prev,
      label,
      durationMs: ms,
      remainingMs: ms,
      endTimeMs: null,
      status: "idle",
    }));
  }, []);

  const handleTimerAddTime = useCallback((ms: number) => {
    setTimer((prev) => {
      if (prev.status === "running" && prev.endTimeMs !== null) {
        return {
          ...prev,
          durationMs: prev.durationMs + ms,
          endTimeMs: prev.endTimeMs + ms,
        };
      }
      const nextRemaining = prev.remainingMs + ms;
      return {
        ...prev,
        durationMs: Math.max(prev.durationMs, nextRemaining),
        remainingMs: nextRemaining,
        status: prev.status === "completed" ? "paused" : prev.status,
      };
    });
  }, []);

  const handleTimerCustom = useCallback(
    (h: number, m: number, s: number, label: string) => {
      const ms = (h * 3600 + m * 60 + s) * 1000;
      setTimer((prev) => ({
        ...prev,
        label,
        durationMs: ms,
        remainingMs: ms,
        endTimeMs: null,
        status: "idle",
      }));
    },
    []
  );

  // Event CRUD handlers
  const handleSaveEvent = useCallback(
    (event: CountdownEvent) => {
      setEvents((prev) => {
        const exists = prev.some((e) => e.id === event.id);
        if (exists) {
          return prev.map((e) => (e.id === event.id ? event : e));
        }
        return [event, ...prev];
      });
      setActiveId(event.id);
      setMode("countdowns");
      showToast(
        events.some((e) => e.id === event.id)
          ? `Updated "${event.title}"`
          : `Created "${event.title}"`
      );
    },
    [events, showToast]
  );

  const handleDeleteEvent = useCallback(
    (id: string) => {
      setEvents((prev) => {
        const next = prev.filter((e) => e.id !== id);
        if (id === activeId && next.length > 0) {
          setActiveId(next[0].id);
        }
        return next;
      });
      showToast("Countdown removed");
    },
    [activeId, showToast]
  );

  const handleDuplicateEvent = useCallback(
    (event: CountdownEvent) => {
      const copy: CountdownEvent = {
        ...event,
        id: `evt-${crypto.randomUUID().slice(0, 8)}`,
        title: `${event.title} (Copy)`,
        pinned: false,
        celebratedTargetIso: undefined,
      };
      setEvents((prev) => [copy, ...prev]);
      setActiveId(copy.id);
      showToast("Countdown duplicated");
    },
    [showToast]
  );

  const handleTogglePin = useCallback((id: string) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, pinned: !e.pinned } : e))
    );
  }, []);

  const handleShare = useCallback(
    async (event: CountdownEvent) => {
      const url = buildShareUrl(event);
      try {
        await navigator.clipboard.writeText(url);
        showToast("Share link copied to clipboard");
      } catch {
        showToast("Link ready in address bar");
      }
    },
    [showToast]
  );

  const handleExportIcs = useCallback(
    (event: CountdownEvent) => {
      downloadIcs(event);
      showToast(`Exported "${event.title}.ics"`);
    },
    [showToast]
  );

  const handleTestCelebration = useCallback(() => {
    setConfettiTrigger((c) => c + 1);
    playChime(chimeStyle === "none" ? "chime" : chimeStyle);
    showToast("Celebration preview!");
  }, [chimeStyle, showToast]);

  const handleRequestNotifications = useCallback(async () => {
    if (typeof Notification === "undefined") {
      showToast("Notifications not supported in this browser");
      return;
    }
    if (Notification.permission === "granted") {
      showToast("Browser notifications already enabled");
      return;
    }
    const perm = await Notification.requestPermission();
    showToast(
      perm === "granted"
        ? "Notifications enabled for completed timers"
        : "Notification permission declined"
    );
  }, [showToast]);

  const toggleFullscreen = useCallback(() => {
    setZenMode((prev) => {
      const next = !prev;
      if (next && document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {});
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
      return next;
    });
  }, []);

  const cycleChime = useCallback(() => {
    const order: ChimeStyle[] = ["chime", "bell", "pulse", "none"];
    const next = order[(order.indexOf(chimeStyle) + 1) % order.length];
    setChimeStyle(next);
    if (next !== "none") playChime(next);
    showToast(`Sound: ${next === "none" ? "Muted" : next[0].toUpperCase() + next.slice(1)}`);
  }, [chimeStyle, showToast]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        setModalOpen(false);
        setShowShortcuts(false);
        if (zenMode) {
          setZenMode(false);
          if (document.fullscreenElement && document.exitFullscreen) {
            void document.exitFullscreen().catch(() => {});
          }
        }
        return;
      }

      if (isTyping || modalOpen) return;

      const lower = e.key.toLowerCase();
      if (lower === "n") {
        e.preventDefault();
        setEditingEvent(null);
        setModalOpen(true);
      } else if (lower === "f") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "1") {
        setDisplayStyle("flip");
      } else if (e.key === "2") {
        setDisplayStyle("minimal");
      } else if (e.key === "3") {
        setDisplayStyle("radial");
      } else if (e.key === "4") {
        setDisplayStyle("progress");
      } else if (e.key === " " && mode === "timer") {
        e.preventDefault();
        handleTimerStartPause();
      } else if (e.key === "?") {
        setShowShortcuts((v) => !v);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, zenMode, mode, toggleFullscreen, handleTimerStartPause]);

  // Avoid SSR/hydration mismatch with wall-clock time
  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--fg-muted)]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-[var(--card-border)] border-t-teal-400 animate-spin" />
          <span className="text-xs font-mono uppercase tracking-[0.25em]">
            Loading Epoch
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative min-h-screen overflow-x-clip bg-[var(--bg)] text-[var(--fg)] transition-colors duration-300"
      style={{ ["--accent" as string]: activeTheme.accent }}
    >
      {/* Ambient radial background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-0 transition-all duration-700"
        style={{
          background: `radial-gradient(60% 45% at 50% 18%, ${activeTheme.glow} 0%, transparent 72%)`,
        }}
      />

      {/* Confetti overlay */}
      <Confetti trigger={confettiTrigger} accentColor={activeTheme.accent} />

      <div
        className={`relative z-10 mx-auto w-full transition-all duration-300 ${
          zenMode
            ? "flex min-h-screen flex-col items-center justify-center px-6 py-10 max-w-6xl"
            : "max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-20"
        }`}
      >
        {/* Top bar */}
        {!zenMode && (
          <header className="flex flex-wrap items-center justify-between gap-3 mb-10 sm:mb-14">
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl shadow-lg"
                style={{ background: activeTheme.gradient }}
              >
                <IconClock width={19} height={19} className="text-zinc-950" />
              </div>
              <div>
                <div className="text-base font-bold tracking-tight leading-none">
                  Epoch
                </div>
                <div className="text-[10px] font-mono uppercase tracking-[0.24em] text-[var(--fg-subtle)] mt-0.5">
                  Precision Time
                </div>
              </div>
            </div>

            {/* Mode switcher pill */}
            <nav
              aria-label="Mode"
              className="flex items-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] p-1 backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => setMode("countdowns")}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  mode === "countdowns"
                    ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <IconClock width={13} height={13} />
                Countdowns
              </button>
              <button
                type="button"
                onClick={() => setMode("timer")}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  mode === "timer"
                    ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <IconTimer width={13} height={13} />
                Timer
              </button>
            </nav>

            {/* Right utilities */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={cycleChime}
                title={`Sound: ${chimeStyle} (click to cycle)`}
                aria-label="Toggle sound chime"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
              >
                {chimeStyle === "none" ? (
                  <IconVolumeOff width={16} height={16} />
                ) : (
                  <IconVolume width={16} height={16} />
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  setColorMode((m) => (m === "dark" ? "light" : "dark"))
                }
                title={`Switch to ${colorMode === "dark" ? "light" : "dark"} mode`}
                aria-label="Toggle light or dark theme"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
              >
                {colorMode === "dark" ? (
                  <IconSun width={16} height={16} />
                ) : (
                  <IconMoon width={16} height={16} />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowShortcuts(true)}
                title="Keyboard shortcuts (?)"
                aria-label="Show keyboard shortcuts"
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
              >
                <IconKeyboard width={16} height={16} />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                title="Zen focus mode (F)"
                aria-label="Enter Zen focus mode"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
              >
                <IconMaximize width={15} height={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingEvent(null);
                  setModalOpen(true);
                }}
                className="ml-1 flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-zinc-950 shadow-lg transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                style={{ background: activeTheme.gradient }}
              >
                <IconPlus width={14} height={14} />
                <span className="hidden sm:inline">New</span>
              </button>
            </div>
          </header>
        )}

        {/* Floating exit Zen button */}
        {zenMode && (
          <div className="fixed top-5 right-5 z-40 flex items-center gap-2 opacity-60 hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={toggleFullscreen}
              className="flex items-center gap-1.5 rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] backdrop-blur-md cursor-pointer"
            >
              <IconMinimize width={14} height={14} />
              Exit Zen
            </button>
          </div>
        )}

        {/* Main stage */}
        {mode === "countdowns" ? (
          activeEvent && activeBreakdown ? (
            <main className="w-full">
              {/* Hero countdown card */}
              <div
                className={`${
                  zenMode
                    ? "text-center"
                    : "rounded-[2rem] border border-[var(--card-border)] bg-[var(--surface)]/80 backdrop-blur-xl p-6 sm:p-10 shadow-[0_32px_90px_-42px_rgba(0,0,0,0.65)] text-center"
                }`}
              >
                {/* Badge row */}
                <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em]"
                    style={{
                      background: activeTheme.accentSoft,
                      color: activeTheme.accent,
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: activeTheme.accent }}
                    />
                    {CATEGORY_LABELS[activeEvent.category]}
                  </span>
                  {activeEvent.recurrence !== "none" && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--card-border)] px-2.5 py-1 text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                      <IconRepeat width={11} height={11} />
                      {activeEvent.recurrence}
                    </span>
                  )}
                  {activeBreakdown.isPast && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-400 px-3 py-1 text-[11px] font-medium uppercase tracking-wider">
                      <IconCheck width={12} height={12} />
                      {activeEvent.countUpAfterComplete ? "Time Since" : "Reached"}
                    </span>
                  )}
                </div>

                {/* Title & subtitle */}
                <h1
                  className={`font-semibold tracking-tight text-[var(--fg)] ${
                    zenMode
                      ? "text-3xl sm:text-5xl md:text-6xl"
                      : "text-2xl sm:text-4xl md:text-5xl"
                  }`}
                >
                  {activeEvent.title}
                </h1>
                {activeEvent.subtitle && (
                  <p className="mt-2 text-sm sm:text-base text-[var(--fg-muted)] max-w-xl mx-auto">
                    {activeEvent.subtitle}
                  </p>
                )}
                <p className="mt-2.5 text-xs font-mono text-[var(--fg-subtle)]">
                  {formatTargetDate(activeEvent.targetIso, activeEvent.timezone)}
                </p>

                {/* Live clock centerpiece */}
                <div className="my-5 sm:my-7">
                  <ClockDisplay
                    breakdown={activeBreakdown}
                    displayStyle={displayStyle}
                    theme={activeTheme}
                    showCentiseconds={showCentiseconds}
                    unitMode={unitMode}
                    zen={zenMode}
                  />
                </div>

                {/* Thin progress strip (when not in progress style & not Zen) */}
                {!zenMode && displayStyle !== "progress" && unitMode === "standard" && (
                  <div className="mx-auto max-w-md mb-6">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[var(--fg-subtle)] mb-1.5">
                      <span>{activeBreakdown.progress.toFixed(1)}% elapsed</span>
                      <span>
                        {activeBreakdown.isPast
                          ? "Target reached"
                          : `${activeBreakdown.workdays.toLocaleString()} workdays left`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ring-track)]">
                      <div
                        className="h-full rounded-full transition-[width] duration-300 ease-out"
                        style={{
                          width: `${Math.max(2, activeBreakdown.progress)}%`,
                          background: activeTheme.gradient,
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Style switcher + controls */}
                {!zenMode && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 border-t border-[var(--card-border)]">
                    {/* Clock style pills */}
                    <div className="flex flex-wrap items-center justify-center gap-1 rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)] p-1">
                      {DISPLAY_STYLES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setDisplayStyle(s.id);
                            setUnitMode("standard");
                          }}
                          className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                            displayStyle === s.id && unitMode === "standard"
                              ? "bg-[var(--fg)] text-[var(--bg)]"
                              : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>

                    {/* Unit mode + quick actions */}
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <select
                        value={unitMode}
                        onChange={(e) => setUnitMode(e.target.value as UnitMode)}
                        aria-label="Time display unit"
                        className="rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs text-[var(--fg-muted)] outline-none focus:border-[var(--accent)] cursor-pointer"
                      >
                        {UNIT_MODES.map((u) => (
                          <option key={u.id} value={u.id}>
                            View: {u.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setShowCentiseconds((v) => !v)}
                        title="Toggle centiseconds precision"
                        className={`rounded-full border px-3 py-1.5 text-xs font-mono transition cursor-pointer ${
                          showCentiseconds
                            ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--surface-elevated)]"
                            : "border-[var(--card-border)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                        }`}
                      >
                        .ms
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShare(activeEvent)}
                        title="Copy share link"
                        aria-label="Copy share link"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--card-border)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                      >
                        <IconShare width={14} height={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleExportIcs(activeEvent)}
                        title="Download .ics calendar event"
                        aria-label="Download calendar file"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--card-border)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                      >
                        <IconCalendar width={14} height={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(activeEvent);
                          setModalOpen(true);
                        }}
                        title="Edit countdown"
                        aria-label="Edit active countdown"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--card-border)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                      >
                        <IconEdit width={14} height={14} />
                      </button>

                      <button
                        type="button"
                        onClick={handleTestCelebration}
                        title="Preview completion celebration"
                        aria-label="Preview celebration"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--card-border)] text-[var(--fg-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                      >
                        <IconSparkles width={14} height={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* List of all saved countdowns */}
              {!zenMode && (
                <EventList
                  events={events}
                  activeId={activeEvent.id}
                  nowMs={nowMs}
                  onSelect={(id) => {
                    setActiveId(id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  onEdit={(ev) => {
                    setEditingEvent(ev);
                    setModalOpen(true);
                  }}
                  onDuplicate={handleDuplicateEvent}
                  onDelete={handleDeleteEvent}
                  onTogglePin={handleTogglePin}
                  onShare={handleShare}
                  onExportIcs={handleExportIcs}
                />
              )}
            </main>
          ) : (
            <div className="rounded-[2rem] border border-dashed border-[var(--card-border)] py-24 text-center">
              <p className="text-lg font-medium text-[var(--fg)]">
                No countdowns yet
              </p>
              <p className="mt-1 text-sm text-[var(--fg-muted)]">
                Create your first moment to start tracking time with precision.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingEvent(null);
                  setModalOpen(true);
                }}
                className="mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-zinc-950 cursor-pointer"
                style={{ background: activeTheme.gradient }}
              >
                <IconPlus width={15} height={15} />
                Create Countdown
              </button>
            </div>
          )
        ) : (
          <main className="w-full">
            <div
              className={`${
                zenMode
                  ? ""
                  : "rounded-[2rem] border border-[var(--card-border)] bg-[var(--surface)]/80 backdrop-blur-xl p-6 sm:p-10 shadow-[0_32px_90px_-42px_rgba(0,0,0,0.65)]"
              }`}
            >
              <QuickTimer
                timer={timer}
                remainingMs={liveTimerRemainingMs}
                onStartPause={handleTimerStartPause}
                onReset={handleTimerReset}
                onSelectPreset={handleTimerPreset}
                onAddTime={handleTimerAddTime}
                onSetCustom={handleTimerCustom}
              />
            </div>

            {!zenMode && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs text-[var(--fg-subtle)]">
                <button
                  type="button"
                  onClick={handleRequestNotifications}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-3.5 py-1.5 hover:text-[var(--fg)] transition cursor-pointer"
                >
                  <IconBell width={13} height={13} />
                  Enable desktop alerts
                </button>
                <span className="font-mono">
                  Press <kbd className="rounded border border-[var(--card-border)] px-1.5 py-0.5 text-[10px]">Space</kbd> to start/pause
                </span>
              </div>
            )}
          </main>
        )}

        {/* Footer */}
        {!zenMode && (
          <footer className="mt-16 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[var(--fg-subtle)] border-t border-[var(--card-border)] pt-6">
            <span>Epoch — Wall-clock precision countdowns &amp; focus timer</span>
            <span className="font-mono">
              Saved locally · Zero sign-up · Press <kbd className="rounded border border-[var(--card-border)] px-1.5 py-0.5">?</kbd> for shortcuts
            </span>
          </footer>
        )}
      </div>

      {/* Create/Edit Event Modal */}
      <EventModal
        open={modalOpen}
        initialEvent={editingEvent}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveEvent}
      />

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowShortcuts(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[var(--card-border)] bg-[var(--surface-elevated)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[var(--fg)]">
                Keyboard Shortcuts
              </h3>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--card-border)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                aria-label="Close shortcuts"
              >
                <IconX width={14} height={14} />
              </button>
            </div>
            <ul className="space-y-2.5 text-sm">
              {[
                { key: "N", desc: "New countdown" },
                { key: "F", desc: "Toggle Zen fullscreen" },
                { key: "1–4", desc: "Switch clock style" },
                { key: "Space", desc: "Start / pause quick timer" },
                { key: "?", desc: "Toggle shortcuts help" },
                { key: "Esc", desc: "Close modal / exit Zen" },
              ].map((item) => (
                <li
                  key={item.key}
                  className="flex items-center justify-between text-[var(--fg-muted)]"
                >
                  <span>{item.desc}</span>
                  <kbd className="rounded-lg border border-[var(--card-border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-xs text-[var(--fg)]">
                    {item.key}
                  </kbd>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--fg)] shadow-2xl backdrop-blur-md animate-toast-in"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
