"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { playChime, playPhaseTone, playTick, startSoundscape, stopSoundscape } from "../lib/sound";
import { CATEGORY_LABELS, THEMES } from "../lib/themes";
import {
  advanceRecurrence,
  buildShareUrl,
  computeBreakdown,
  createSeedEvents,
  formatClockTime,
  formatCompactRemaining,
  formatTargetDate,
  getTodayKey,
  parseSharedEvent,
} from "../lib/time";
import type {
  AppMode,
  ChimeStyle,
  CountdownEvent,
  DailyNote,
  DisplayStyle,
  DistractionEntry,
  DistractionTrigger,
  PomodoroPhase,
  QuickTimerState,
  ReflectionRating,
  SessionReflection,
  SoundscapeId,
  StudyModel,
  ThemeId,
  TimerHistoryEntry,
  UnitMode,
} from "../lib/types";
import { ClockDisplay } from "./ClockDisplay";
import { Confetti } from "./Confetti";
import { EventList } from "./EventList";
import { EventModal } from "./EventModal";
import {
  IconBell,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconEdit,
  IconMaximize,
  IconMinimize,
  IconPip,
  IconPlus,
  IconRepeat,
  IconSettings,
  IconShare,
  IconTimer,
} from "./Icons";
import { MiniPlayer } from "./MiniPlayer";
import { QuickTimer } from "./QuickTimer";
import { SettingsModal } from "./SettingsModal";
import { SosModal } from "./SosModal";
import { StudyToolkitModal } from "./StudyToolkitModal";
import { DailyNotesModal } from "./DailyNotesModal";
import { HistoryModal } from "./HistoryModal";
import { ResumeTimerModal } from "./ResumeTimerModal";

const STORAGE_KEYS = {
  events: "epoch.events.v1",
  activeId: "epoch.activeId.v1",
  displayStyle: "epoch.displayStyle.v1",
  colorMode: "epoch.colorMode.v1",
  chime: "epoch.chime.v1",
  tick: "epoch.tick.v1",
  timer: "epoch.quickTimer.v1",
  distractions: "epoch.distractions.v1",
  motivations: "epoch.motivations.v1",
  customModels: "epoch.customModels.v1",
  reflections: "epoch.reflections.v1",
  dailyNotes: "epoch.dailyNotes.v1",
  timerHistory: "epoch.timerHistory.v1",
};

const DISPLAY_STYLES: { id: DisplayStyle; label: string; key: string }[] = [
  { id: "flip", label: "Flip", key: "1" },
  { id: "minimal", label: "Minimal", key: "2" },
  { id: "radial", label: "Radial", key: "3" },
  { id: "orbit", label: "Orbit", key: "4" },
];

const UNIT_VIEWS: { id: UnitMode; label: string }[] = [
  { id: "standard", label: "Standard" },
  { id: "weeks", label: "Weeks" },
  { id: "hours", label: "Hours" },
  { id: "workdays", label: "Working Days" },
  { id: "workhours", label: "Working Hours" },
];

const PHASE_DURATIONS: Record<PomodoroPhase, { minutes: number; label: string }> = {
  focus: { minutes: 25, label: "Pomodoro Focus" },
  shortBreak: { minutes: 5, label: "Short Break" },
  longBreak: { minutes: 15, label: "Long Break" },
};

const DEFAULT_TIMER: QuickTimerState = {
  label: "Pomodoro Focus",
  durationMs: 25 * 60 * 1000,
  remainingMs: 25 * 60 * 1000,
  endTimeMs: null,
  status: "idle",
  theme: "aurora",
  pomodoroEnabled: true,
  pomodoroPhase: "focus",
  pomodoroRound: 1,
  completedSessions: 0,
  totalFocusMinutes: 0,
  statsDate: "",
  laps: [],
};

const isFocusTimerPhase = (timerState: QuickTimerState): boolean => {
  if (timerState.status !== "running" && timerState.status !== "paused") {
    return false;
  }
  const seqPhase =
    timerState.phases && timerState.phases.length > 0
      ? timerState.phases[timerState.activePhaseIndex ?? 0]
      : null;
  return seqPhase
    ? seqPhase.kind !== "break"
    : !timerState.pomodoroEnabled ||
        (timerState.pomodoroPhase ?? "focus") === "focus";
};

const focusElapsedMinutes = (
  timerState: QuickTimerState,
  nowMs = Date.now()
): number => {
  if (!isFocusTimerPhase(timerState)) return 0;
  const remainingMs =
    timerState.status === "running" && timerState.endTimeMs !== null
      ? Math.max(0, timerState.endTimeMs - nowMs)
      : timerState.remainingMs;
  return Math.max(0, timerState.durationMs - remainingMs) / 60_000;
};

const withCommittedFocus = (
  timerState: QuickTimerState,
  nowMs = Date.now()
): QuickTimerState => {
  const elapsedMinutes = focusElapsedMinutes(timerState, nowMs);
  if (elapsedMinutes <= 0) return timerState;
  return {
    ...timerState,
    totalFocusMinutes: (timerState.totalFocusMinutes ?? 0) + elapsedMinutes,
    statsDate: getTodayKey(),
  };
};

export function CountdownApp() {
  const [mounted, setMounted] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  const [mode, setMode] = useState<AppMode>("countdowns");
  const [events, setEvents] = useState<CountdownEvent[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [displayStyle, setDisplayStyle] = useState<DisplayStyle>("flip");
  const [unitMode, setUnitMode] = useState<UnitMode>("standard");
  const [tickEnabled, setTickEnabled] = useState(false);
  const [colorMode, setColorMode] = useState<"dark" | "light">("dark");
  const [chimeStyle, setChimeStyle] = useState<ChimeStyle>("chime");
  const [zenMode, setZenMode] = useState(false);

  const [timer, setTimer] = useState<QuickTimerState>(DEFAULT_TIMER);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CountdownEvent | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [toolkitOpen, setToolkitOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pendingResumeTimer, setPendingResumeTimer] = useState<QuickTimerState | null>(null);
  const [toolkitTab, setToolkitTab] = useState<"models" | "distractions" | "motivations">("models");
  const [customModels, setCustomModels] = useState<StudyModel[]>([]);
  const [distractions, setDistractions] = useState<DistractionEntry[]>([]);
  const [customMotivations, setCustomMotivations] = useState<string[]>([]);
  const [soundscape, setSoundscape] = useState<SoundscapeId>("none");
  const [reflections, setReflections] = useState<SessionReflection[]>([]);
  const [dailyNotes, setDailyNotes] = useState<DailyNote[]>([]);
  const [timerHistory, setTimerHistory] = useState<TimerHistoryEntry[]>([]);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [celebrationReason, setCelebrationReason] = useState<string | null>(null);

  // Reset celebration reason after confetti animation (5.2s)
  useEffect(() => {
    if (celebrationReason) {
      const timeout = setTimeout(() => setCelebrationReason(null), 5200);
      return () => clearTimeout(timeout);
    }
  }, [celebrationReason]);
  const [toast, setToast] = useState<string | null>(null);
  const [miniPlayerOpen, setMiniPlayerOpen] = useState(false);
  const [pipContainer, setPipContainer] = useState<HTMLElement | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const lastTickSecondRef = useRef<number>(-1);
  const pipWindowRef = useRef<Window | null>(null);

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
      const todayKey = getTodayKey();
      setNowMs(initialNow);

      const LEGACY_SEED_IDS = new Set([
        "seed-new-year",
        "seed-launch",
        "seed-weekend",
        "seed-today",
      ]);

      let loadedEvents: CountdownEvent[] = [];
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.events);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            loadedEvents = (parsed as CountdownEvent[]).filter(
              (ev) => !LEGACY_SEED_IDS.has(ev.id)
            );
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
        ["flip", "minimal", "radial", "orbit"].includes(savedStyle)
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

      const savedTick = localStorage.getItem(STORAGE_KEYS.tick);
      if (savedTick === "true") {
        setTickEnabled(true);
      }

      try {
        const rawTimer = localStorage.getItem(STORAGE_KEYS.timer);
        if (rawTimer) {
          const parsedTimer = JSON.parse(rawTimer) as QuickTimerState;
          if (parsedTimer && typeof parsedTimer.durationMs === "number") {
            const rollover = parsedTimer.statsDate !== todayKey;
            const parsedPhases = Array.isArray(parsedTimer.phases)
              ? parsedTimer.phases
              : undefined;
            const keepPhases =
              parsedTimer.status !== "completed" &&
              !!parsedPhases &&
              parsedPhases.length > 0;
            const activePhaseIndex = keepPhases
              ? Math.min(
                  Math.max(0, parsedTimer.activePhaseIndex ?? 0),
                  (parsedPhases?.length ?? 1) - 1
                )
              : undefined;
            const prevGoal = parsedTimer.dailyGoalMinutes ?? 480;
            const prevCompleted = Math.round(parsedTimer.totalFocusMinutes ?? 0);
            const prevSessions = parsedTimer.completedSessions ?? 0;
            let seededHistory = Array.isArray(parsedTimer.dailyHistory)
              ? [...parsedTimer.dailyHistory]
              : [];
            if (rollover && parsedTimer.statsDate && prevCompleted > 0) {
              const already = seededHistory.some((r) => r.date === parsedTimer.statsDate);
              if (!already) {
                seededHistory = [
                  {
                    date: parsedTimer.statsDate,
                    targetMinutes: prevGoal,
                    completedMinutes: prevCompleted,
                    sessions: prevSessions,
                  },
                  ...seededHistory,
                ].slice(0, 60);
              }
            }
            const processedTimer = {
              ...DEFAULT_TIMER,
              ...parsedTimer,
              completedSessions: rollover ? 0 : prevSessions,
              totalFocusMinutes: rollover ? 0 : prevCompleted,
              dailyGoalMinutes: prevGoal,
              dailyHistory: seededHistory,
              statsDate: todayKey,
              laps: Array.isArray(parsedTimer.laps) ? parsedTimer.laps : [],
              phases: keepPhases ? parsedPhases : undefined,
              activePhaseIndex,
            };
            // Check if timer was running when closed - offer to resume
            if (processedTimer.status === "running" && processedTimer.endTimeMs !== null) {
              setPendingResumeTimer(processedTimer);
            }
            setTimer(processedTimer);
          }
        } else {
          setTimer({ ...DEFAULT_TIMER, statsDate: todayKey });
        }
      } catch {
        setTimer({ ...DEFAULT_TIMER, statsDate: todayKey });
      }

      try {
        const rawDist = localStorage.getItem(STORAGE_KEYS.distractions);
        if (rawDist) {
          const parsedDist = JSON.parse(rawDist);
          if (Array.isArray(parsedDist)) setDistractions(parsedDist);
        }
      } catch {
        // ignore
      }

      try {
        const rawMot = localStorage.getItem(STORAGE_KEYS.motivations);
        if (rawMot) {
          const parsedMot = JSON.parse(rawMot);
          if (Array.isArray(parsedMot)) setCustomMotivations(parsedMot);
        }
      } catch {
        // ignore
      }

      try {
        const rawCustomModels = localStorage.getItem(STORAGE_KEYS.customModels);
        if (rawCustomModels) {
          const parsedModels = JSON.parse(rawCustomModels);
          if (Array.isArray(parsedModels)) setCustomModels(parsedModels);
        }
      } catch {
        // ignore
      }

      try {
        const rawRefl = localStorage.getItem(STORAGE_KEYS.reflections);
        if (rawRefl) {
          const parsedRefl = JSON.parse(rawRefl);
          if (Array.isArray(parsedRefl)) setReflections(parsedRefl);
        }
      } catch {
        // ignore
      }

      try {
        const rawNotes = localStorage.getItem(STORAGE_KEYS.dailyNotes);
        if (rawNotes) {
          const parsedNotes = JSON.parse(rawNotes);
          if (Array.isArray(parsedNotes)) setDailyNotes(parsedNotes);
        }
      } catch {
        // ignore
      }

      try {
        const rawHistory = localStorage.getItem(STORAGE_KEYS.timerHistory);
        if (rawHistory) {
          const parsedHistory = JSON.parse(rawHistory);
          if (Array.isArray(parsedHistory)) setTimerHistory(parsedHistory);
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
    localStorage.setItem(STORAGE_KEYS.tick, String(tickEnabled));
  }, [tickEnabled, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.timer, JSON.stringify(timer));
  }, [timer, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.distractions, JSON.stringify(distractions));
  }, [distractions, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.motivations, JSON.stringify(customMotivations));
  }, [customMotivations, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.customModels, JSON.stringify(customModels));
  }, [customModels, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.reflections, JSON.stringify(reflections));
  }, [reflections, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.dailyNotes, JSON.stringify(dailyNotes));
  }, [dailyNotes, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.timerHistory, JSON.stringify(timerHistory));
  }, [timerHistory, mounted]);

  useEffect(() => {
    return () => stopSoundscape();
  }, []);

  // Keep refs of latest state for the interval ticker
  const eventsRef = useRef(events);
  const timerRef = useRef(timer);
  const chimeRef = useRef(chimeStyle);
  const tickRef = useRef(tickEnabled);
  const modeRef = useRef(mode);
  const activeIdRef = useRef(activeId);
  useEffect(() => {
    eventsRef.current = events;
    timerRef.current = timer;
    chimeRef.current = chimeStyle;
    tickRef.current = tickEnabled;
    modeRef.current = mode;
    activeIdRef.current = activeId;
  });

  // High-precision wall-clock ticker
  useEffect(() => {
    if (!mounted) return;
    const intervalMs = mode === "timer" && timer.status === "running" ? 45 : 200;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      const currentSec = Math.floor(now / 1000);
      if (currentSec !== lastTickSecondRef.current) {
        lastTickSecondRef.current = currentSec;

        if (tickRef.current) {
          if (modeRef.current === "timer" && timerRef.current.status === "running") {
            const rem = timerRef.current.endTimeMs
              ? timerRef.current.endTimeMs - now
              : timerRef.current.remainingMs;
            playTick(rem > 0 && rem <= 10_000);
          } else if (modeRef.current === "countdowns") {
            const activeEv = eventsRef.current.find((e) => e.id === activeIdRef.current);
            if (activeEv) {
              const diff = new Date(activeEv.targetIso).getTime() - now;
              if (diff > 0) {
                playTick(diff <= 60_000);
              }
            }
          }
        }
      }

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
          setCelebrationReason(`countdown_arrival:${celebrateTitle}`);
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

      // Check quick timer completion (with Pomodoro auto-transition)
      const currentTimer = timerRef.current;
      if (
        currentTimer.status === "running" &&
        currentTimer.endTimeMs !== null &&
        now >= currentTimer.endTimeMs
      ) {
        const todayKey = getTodayKey();
        const isSameDay = currentTimer.statsDate === todayKey;
        let completedSessions = isSameDay ? currentTimer.completedSessions ?? 0 : 0;
        let totalFocusMinutes = isSameDay ? currentTimer.totalFocusMinutes ?? 0 : 0;
        const currentPhase = currentTimer.pomodoroPhase ?? "focus";
        const currentRound = currentTimer.pomodoroRound ?? 1;

        const activeSeqPhase =
          currentTimer.phases && currentTimer.phases.length > 0
            ? currentTimer.phases[currentTimer.activePhaseIndex ?? 0]
            : null;
        const shouldCountAsFocus = activeSeqPhase
          ? activeSeqPhase.kind !== "break"
          : currentPhase === "focus" || !currentTimer.pomodoroEnabled;

        if (shouldCountAsFocus) {
          completedSessions += 1;
          totalFocusMinutes = Math.round(
            totalFocusMinutes + currentTimer.durationMs / 60_000
          );
        }

        const goalMins = currentTimer.dailyGoalMinutes ?? 480;
        const existingHist = currentTimer.dailyHistory ?? [];
        const todayRec = {
          date: todayKey,
          targetMinutes: goalMins,
          completedMinutes: Math.round(totalFocusMinutes),
          sessions: completedSessions,
        };
        const histIdx = existingHist.findIndex((r) => r.date === todayKey);
        const nextDailyHistory =
          histIdx >= 0
            ? existingHist.map((r, i) => (i === histIdx ? todayRec : r))
            : [todayRec, ...existingHist].slice(0, 60);

        if (currentTimer.phases && currentTimer.phases.length > 0) {
          const currentIdx = currentTimer.activePhaseIndex ?? 0;
          const nextIdx = currentIdx + 1;
          if (nextIdx < currentTimer.phases.length) {
            const nextPhaseObj = currentTimer.phases[nextIdx];
            const nextMs = nextPhaseObj.minutes * 60 * 1000;
            const transitioned: QuickTimerState = {
              ...currentTimer,
              label: nextPhaseObj.label,
              durationMs: nextMs,
              remainingMs: nextMs,
              endTimeMs: now + nextMs,
              status: "running",
              activePhaseIndex: nextIdx,
              completedSessions,
              totalFocusMinutes,
              dailyHistory: nextDailyHistory,
              statsDate: todayKey,
              laps: [],
            };
            timerRef.current = transitioned;
            setTimer(transitioned);
            playPhaseTone();
            showToast(`Next phase: ${nextPhaseObj.label} (${nextPhaseObj.minutes}m)`);
          } else {
            const finished: QuickTimerState = {
              ...currentTimer,
              remainingMs: 0,
              endTimeMs: null,
              status: "completed",
              completedSessions,
              totalFocusMinutes,
              dailyHistory: nextDailyHistory,
              statsDate: todayKey,
              phases: undefined,
              activePhaseIndex: undefined,
            };
            timerRef.current = finished;
            setTimer(finished);
            setCelebrationReason("sequence_complete");
            setConfettiTrigger((c) => c + 1);
            playChime(chimeRef.current);
            showToast("Session sequence complete! Evaluate & reward yourself.");
          }
        } else if (currentTimer.pomodoroEnabled) {
          const nextPhase: PomodoroPhase =
            currentPhase === "focus"
              ? completedSessions % 4 === 0
                ? "longBreak"
                : "shortBreak"
              : "focus";
          const nextRound = currentPhase === "focus" ? currentRound : currentRound + 1;
          const nextCfg = PHASE_DURATIONS[nextPhase];
          const nextMs = nextCfg.minutes * 60 * 1000;

          const transitioned: QuickTimerState = {
            ...currentTimer,
            label: nextCfg.label,
            durationMs: nextMs,
            remainingMs: nextMs,
            endTimeMs: null,
            status: "idle",
            pomodoroPhase: nextPhase,
            pomodoroRound: nextRound,
            completedSessions,
            totalFocusMinutes,
            statsDate: todayKey,
            laps: [],
          };
          timerRef.current = transitioned;
          setTimer(transitioned);
          setCelebrationReason("pomodoro_transition");
          setConfettiTrigger((c) => c + 1);
          if (currentPhase === "focus") {
            playChime(chimeRef.current);
          } else {
            playPhaseTone();
          }
          showToast(
            currentPhase === "focus"
              ? `Focus complete! Next: ${nextCfg.label} (${nextCfg.minutes}m)`
              : `Break finished! Ready for focus round ${nextRound}.`
          );
        } else {
          const finished: QuickTimerState = {
            ...currentTimer,
            remainingMs: 0,
            endTimeMs: null,
            status: "completed",
            completedSessions,
            totalFocusMinutes,
            statsDate: todayKey,
          };
          timerRef.current = finished;
          setTimer(finished);
          setCelebrationReason("timer_complete");
          setConfettiTrigger((c) => c + 1);
          playChime(chimeRef.current);
          showToast(`${currentTimer.label} complete!`);

          // Auto-checkpoint at timer end
          const autoCheckpoint = {
            id: `cp-${crypto.randomUUID().slice(0, 8)}`,
            name: "Timer End",
            timestamp: Date.now(),
            elapsedMs: currentTimer.durationMs,
            remainingMs: 0,
            timeSinceLastCheckpoint: currentTimer.laps && currentTimer.laps.length > 0
              ? Date.now() - currentTimer.laps[0].timestamp
              : currentTimer.durationMs,
          };
          const updatedLaps = [autoCheckpoint, ...(currentTimer.laps ?? [])];
          const finishedWithCheckpoint = {
            ...finished,
            laps: updatedLaps,
          };
          timerRef.current = finishedWithCheckpoint;
          setTimer(finishedWithCheckpoint);

          // Record to history
          const historyEntry: TimerHistoryEntry = {
            id: `hist-${crypto.randomUUID().slice(0, 8)}`,
            date: todayKey,
            label: currentTimer.label,
            durationMs: currentTimer.durationMs,
            completedSessions,
            totalFocusMinutes,
            timestamp: Date.now(),
          };
          setTimerHistory((prev) => [historyEntry, ...prev].slice(0, 365));
        }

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
  }, [mounted, mode, timer.status, showToast]);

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
    return computeBreakdown(
      activeEvent.targetIso,
      activeEvent.createdAtIso,
      nowMs,
      activeEvent.workDays,
      activeEvent.workHoursPerDay
    );
  }, [activeEvent, nowMs]);

  const isFinalMinute = Boolean(
    activeBreakdown && !activeBreakdown.isPast && activeBreakdown.totalSeconds <= 60
  );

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
    } else if (activeEvent && activeBreakdown) {
      document.title = `${formatCompactRemaining(activeBreakdown)} — ${activeEvent.title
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
      const baseMs =
        prev.status === "completed" || prev.remainingMs <= 0
          ? prev.durationMs
          : prev.remainingMs;
      return {
        ...prev,
        remainingMs: baseMs,
        endTimeMs: Date.now() + baseMs,
        status: "running",
      };
    });
  }, []);

  const handleTimerReset = useCallback(() => {
    setTimer((prev) => {
      const committed = withCommittedFocus(prev);
      return {
        ...committed,
        remainingMs: committed.durationMs,
        endTimeMs: null,
        status: "idle",
        laps: [],
      };
    });
  }, []);

  const handleResumeTimer = useCallback(() => {
    setPendingResumeTimer(null);
    // Timer is already set to running state, just close the modal
  }, []);

  const handleStartNewTimer = useCallback(() => {
    setPendingResumeTimer(null);
    // Reset timer to default state
    setTimer({ ...DEFAULT_TIMER, statsDate: getTodayKey() });
  }, []);

  const handleTimerPreset = useCallback((minutes: number, label: string) => {
    const ms = minutes * 60 * 1000;
    setTimer((prev) => {
      const committed = withCommittedFocus(prev);
      return {
        ...committed,
        label,
        durationMs: ms,
        remainingMs: ms,
        endTimeMs: null,
        status: "idle",
        pomodoroEnabled: false,
        phases: undefined,
        activePhaseIndex: undefined,
        laps: [],
      };
    });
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
      if (prev.status === "completed") {
        return { ...prev, durationMs: ms, remainingMs: ms, status: "paused" };
      }
      const nextRemaining = prev.remainingMs + ms;
      return {
        ...prev,
        durationMs: prev.durationMs + ms,
        remainingMs: nextRemaining,
        status: prev.status,
      };
    });
  }, []);

  const handleTimerCustom = useCallback(
    (h: number, m: number, s: number, label: string) => {
      const ms = (h * 3600 + m * 60 + s) * 1000;
      setTimer((prev) => {
        const committed = withCommittedFocus(prev);
        return {
          ...committed,
          label,
          durationMs: ms,
          remainingMs: ms,
          endTimeMs: null,
          status: "idle",
          pomodoroEnabled: false,
          phases: undefined,
          activePhaseIndex: undefined,
          laps: [],
        };
      });
    },
    []
  );

  const handleTogglePomodoro = useCallback(() => {
    setTimer((prev) => {
      const nextEnabled = !prev.pomodoroEnabled;
      if (nextEnabled) {
        const cfg = PHASE_DURATIONS.focus;
        const ms = cfg.minutes * 60 * 1000;
        const committed = withCommittedFocus(prev);
        return {
          ...committed,
          pomodoroEnabled: true,
          pomodoroPhase: "focus",
          label: cfg.label,
          durationMs: ms,
          remainingMs: ms,
          endTimeMs: null,
          status: "idle",
          phases: undefined,
          activePhaseIndex: undefined,
          laps: [],
        };
      }
      return { ...prev, pomodoroEnabled: false };
    });
  }, []);

  const handleSelectPhase = useCallback((phase: PomodoroPhase) => {
    const cfg = PHASE_DURATIONS[phase];
    const ms = cfg.minutes * 60 * 1000;
    setTimer((prev) => {
      const committed = withCommittedFocus(prev);
      return {
        ...committed,
        pomodoroPhase: phase,
        label: cfg.label,
        durationMs: ms,
        remainingMs: ms,
        endTimeMs: null,
        status: "idle",
        phases: undefined,
        activePhaseIndex: undefined,
        laps: [],
      };
    });
  }, []);

  const handleTimerThemeChange = useCallback((theme: ThemeId) => {
    setTimer((prev) => ({ ...prev, theme }));
  }, []);

  const handleRecordLap = useCallback((name?: string) => {
    setTimer((prev) => {
      if (prev.status !== "running" || prev.endTimeMs === null) return prev;
      const now = Date.now();
      const rem = Math.max(0, prev.endTimeMs - now);
      const elapsed = Math.max(0, prev.durationMs - rem);
      const lastLap = prev.laps && prev.laps.length > 0 ? prev.laps[0] : null;
      const timeSinceLast = lastLap ? now - lastLap.timestamp : elapsed;
      const nextLap = {
        id: `lap-${crypto.randomUUID().slice(0, 8)}`,
        name: name || undefined,
        remainingMs: rem,
        elapsedMs: elapsed,
        timestamp: now,
        timeSinceLastCheckpoint: timeSinceLast,
      };
      return { ...prev, laps: [nextLap, ...(prev.laps ?? [])].slice(0, 20) };
    });
  }, []);

  const handleRenameLap = useCallback((id: string, name: string) => {
    setTimer((prev) => ({
      ...prev,
      laps: (prev.laps ?? []).map((lap) =>
        lap.id === id ? { ...lap, name: name || undefined } : lap
      ),
    }));
  }, []);

  const handleDeleteLap = useCallback((id: string) => {
    setTimer((prev) => ({
      ...prev,
      laps: (prev.laps ?? []).filter((lap) => lap.id !== id),
    }));
  }, []);

  const handleToggleCountUp = useCallback(() => {
    setTimer((prev) => {
      const next = !prev.countUp;
      showToast(next ? "Reverse timer: Count Up (00:00 → target)" : "Timer: Countdown mode");
      return { ...prev, countUp: next };
    });
  }, [showToast]);

  const handleToggleHideSeconds = useCallback((hide: boolean) => {
    setTimer((prev) => ({ ...prev, hideCheckpointSeconds: hide }));
  }, []);

  const handleStartMicroTimer = useCallback(
    (minutes: number, label: string) => {
      const ms = minutes * 60 * 1000;
      setTimer((prev) => {
        const committed = withCommittedFocus(prev);
        return {
          ...committed,
          label,
          durationMs: ms,
          remainingMs: ms,
          endTimeMs: Date.now() + ms,
          status: "running",
          pomodoroEnabled: false,
          phases: undefined,
          activePhaseIndex: undefined,
          laps: [],
        };
      });
      setMode("timer");
      showToast(`Started ${label}`);
    },
    [showToast]
  );

  const handleStartModelTimer = useCallback(
    (model: StudyModel) => {
      if (model.phases && model.phases.length > 0) {
        const first = model.phases[0];
        const ms = first.minutes * 60 * 1000;
        setTimer((prev) => {
          const committed = withCommittedFocus(prev);
          return {
            ...committed,
            label: first.label,
            durationMs: ms,
            remainingMs: ms,
            endTimeMs: Date.now() + ms,
            status: "running",
            pomodoroEnabled: false,
            phases: model.phases,
            activePhaseIndex: 0,
            laps: [],
          };
        });
        setMode("timer");
        showToast(`Started ${model.name} — Phase 1: ${first.label}`);
        return;
      }
      const ms = model.focusMinutes * 60 * 1000;
      setTimer((prev) => {
        const committed = withCommittedFocus(prev);
        return {
          ...committed,
          label: `${model.name} (${model.focusMinutes}m)`,
          durationMs: ms,
          remainingMs: ms,
          endTimeMs: Date.now() + ms,
          status: "running",
          pomodoroEnabled: false,
          phases: undefined,
          activePhaseIndex: undefined,
          laps: [],
        };
      });
      setMode("timer");
      showToast(`Started ${model.name} timer`);
    },
    [showToast]
  );

  const handleSaveCustomModel = useCallback(
    (model: StudyModel) => {
      setCustomModels((prev) => [model, ...prev]);
      showToast(`Saved "${model.name}"`);
    },
    [showToast]
  );

  const handleDeleteCustomModel = useCallback(
    (id: string) => {
      setCustomModels((prev) => prev.filter((m) => m.id !== id));
      showToast("Custom model removed");
    },
    [showToast]
  );

  const handleUpdateObjective = useCallback((objective: string) => {
    setTimer((prev) => ({ ...prev, objective }));
  }, []);

  const handleNextSequencePhase = useCallback(() => {
    setTimer((prev) => {
      if (!prev.phases || prev.phases.length === 0) return prev;
      const nextIdx = (prev.activePhaseIndex ?? 0) + 1;
      if (nextIdx >= prev.phases.length) return prev;
      const nextPhaseObj = prev.phases[nextIdx];
      const nextMs = nextPhaseObj.minutes * 60 * 1000;
      const committed = withCommittedFocus(prev);
      return {
        ...committed,
        label: nextPhaseObj.label,
        durationMs: nextMs,
        remainingMs: nextMs,
        endTimeMs: prev.status === "running" ? Date.now() + nextMs : null,
        activePhaseIndex: nextIdx,
        laps: [],
      };
    });
  }, []);

  const handleChangeSoundscape = useCallback((id: SoundscapeId) => {
    setSoundscape(id);
    startSoundscape(id);
  }, []);

  const upsertTodayHistory = useCallback(
    (
      prev: QuickTimerState,
      dateKey: string,
      completedMinutes: number,
      targetMinutes: number,
      sessions: number
    ) => {
      const existing = prev.dailyHistory ?? [];
      const roundedCompleted = Math.max(0, Math.round(completedMinutes));
      const record = {
        date: dateKey,
        targetMinutes,
        completedMinutes: roundedCompleted,
        sessions,
      };
      const idx = existing.findIndex((r) => r.date === dateKey);
      if (idx >= 0) {
        const copy = [...existing];
        copy[idx] = record;
        return copy;
      }
      return [record, ...existing].slice(0, 60);
    },
    []
  );

  const handleSetDailyGoal = useCallback(
    (minutes: number) => {
      const clamped = Math.max(15, Math.min(1440, minutes));
      const todayKey = getTodayKey();
      setTimer((prev) => {
        const completed = Math.round(prev.totalFocusMinutes ?? 0);
        const sessions = prev.completedSessions ?? 0;
        return {
          ...prev,
          dailyGoalMinutes: clamped,
          dailyHistory: upsertTodayHistory(prev, todayKey, completed, clamped, sessions),
        };
      });
      const h = Math.floor(clamped / 60);
      const m = clamped % 60;
      const label = h === 0 ? `${m}m` : m === 0 ? `${h}h` : `${h}h ${m}m`;
      showToast(`Daily study target: ${label}`);
    },
    [showToast, upsertTodayHistory]
  );

  const handleAdjustFocusMinutes = useCallback(
    (deltaMinutes: number) => {
      const todayKey = getTodayKey();
      setTimer((prev) => {
        const nextMinutes = Math.max(
          0,
          Math.round((prev.totalFocusMinutes ?? 0) + deltaMinutes)
        );
        const goal = prev.dailyGoalMinutes ?? 480;
        const sessions = prev.completedSessions ?? 0;
        return {
          ...prev,
          totalFocusMinutes: nextMinutes,
          statsDate: todayKey,
          dailyHistory: upsertTodayHistory(prev, todayKey, nextMinutes, goal, sessions),
        };
      });
    },
    [upsertTodayHistory]
  );

  const handleSaveReflection = useCallback(
    (rating: ReflectionRating, note: string) => {
      const todayKey = getTodayKey();
      const entry: SessionReflection = {
        id: `refl-${crypto.randomUUID().slice(0, 8)}`,
        label: timer.label,
        minutes: Math.max(1, Math.round(timer.durationMs / 60_000)),
        rating,
        note: note || undefined,
        timestamp: Date.now(),
      };
      setReflections((prev) => [entry, ...prev].slice(0, 50));
      setTimer((prev) => {
        const isNewDay = prev.lastStreakDate !== todayKey;
        return {
          ...prev,
          streakDays: isNewDay ? (prev.streakDays ?? 0) + 1 : Math.max(1, prev.streakDays ?? 1),
          lastStreakDate: todayKey,
        };
      });
      showToast("Reflection saved! Streak updated.");
    },
    [timer.label, timer.durationMs, showToast]
  );

  const handleAddDistraction = useCallback(
    (note: string, trigger: DistractionTrigger) => {
      const entry: DistractionEntry = {
        id: `dist-${crypto.randomUUID().slice(0, 8)}`,
        note,
        trigger,
        timestamp: Date.now(),
      };
      setDistractions((prev) => [entry, ...prev].slice(0, 100));
      showToast("Distraction logged — back to focus");
    },
    [showToast]
  );

  const handleDeleteDistraction = useCallback((id: string) => {
    setDistractions((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const handleClearDistractions = useCallback(() => {
    setDistractions([]);
    showToast("Distraction register cleared");
  }, [showToast]);

  const handleAddMotivation = useCallback(
    (quote: string) => {
      setCustomMotivations((prev) => [quote, ...prev].slice(0, 30));
      showToast("Motivation saved");
    },
    [showToast]
  );

  const handleSaveDailyNote = useCallback(
    (todayNote: string, yesterdayNote: string) => {
      const todayKey = getTodayKey();
      const entry: DailyNote = {
        id: `note-${crypto.randomUUID().slice(0, 8)}`,
        date: todayKey,
        todayNote: todayNote.trim(),
        yesterdayNote: yesterdayNote.trim(),
        timestamp: Date.now(),
      };
      setDailyNotes((prev) => {
        const filtered = prev.filter((n) => n.date !== todayKey);
        return [entry, ...filtered].slice(0, 365);
      });
      showToast("Daily notes saved");
    },
    [showToast]
  );

  const handleRenameHistoryEntry = useCallback((id: string, newLabel: string) => {
    setTimerHistory((prev) =>
      prev.map((entry) => (entry.id === id ? { ...entry, label: newLabel } : entry))
    );
  }, []);

  const handleChangeTheme = useCallback(
    (themeId: ThemeId) => {
      if (mode === "timer") {
        setTimer((prev) => ({ ...prev, theme: themeId }));
      } else if (activeEvent) {
        setEvents((prev) =>
          prev.map((e) => (e.id === activeEvent.id ? { ...e, theme: themeId } : e))
        );
      }
    },
    [mode, activeEvent]
  );

  // Event CRUD handlers
  const handleSaveEvent = useCallback(
    (event: CountdownEvent) => {
      const existed = eventsRef.current.some((e) => e.id === event.id);
      setEvents((prev) => {
        if (prev.some((e) => e.id === event.id)) {
          return prev.map((e) => (e.id === event.id ? event : e));
        }
        return [event, ...prev];
      });
      setActiveId(event.id);
      setMode("countdowns");
      showToast(existed ? `Updated "${event.title}"` : `Created "${event.title}"`);
    },
    [showToast]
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

  const handleCycleSoundscape = useCallback(() => {
    const order: SoundscapeId[] = ["none", "brown", "rain", "binaural", "forest", "ocean", "fireplace", "cafe"];
    const next = order[(order.indexOf(soundscape) + 1) % order.length];
    handleChangeSoundscape(next);
  }, [soundscape, handleChangeSoundscape]);

  const toggleMiniPlayer = useCallback(async () => {
    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      pipWindowRef.current.close();
      pipWindowRef.current = null;
      setPipContainer(null);
      return;
    }

    const pipApi = (
      window as unknown as {
        documentPictureInPicture?: {
          requestWindow: (opts?: { width?: number; height?: number }) => Promise<Window>;
        };
      }
    ).documentPictureInPicture;

    if (pipApi) {
      try {
        const pipWin = await pipApi.requestWindow({ width: 300, height: 320 });
        pipWindowRef.current = pipWin;
        const doc = pipWin.document;

        // Copy active theme attribute & stylesheets so Tailwind styles match the main app
        doc.documentElement.dataset.theme = colorMode;
        document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
          doc.head.appendChild(node.cloneNode(true));
        });
        doc.body.style.margin = "0";
        doc.body.style.overflow = "hidden";

        const container = doc.createElement("div");
        doc.body.appendChild(container);
        setPipContainer(container);

        pipWin.addEventListener("pagehide", () => {
          pipWindowRef.current = null;
          setPipContainer(null);
        });
        showToast("Mini player opened");
        return;
      } catch {
        // Fall through to in-page mini player
      }
    }

    setMiniPlayerOpen((v) => !v);
  }, [colorMode, showToast]);

  const toggleFullscreen = useCallback(() => {
    setZenMode((prev) => {
      const next = !prev;
      if (next && document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => { });
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => { });
      }
      return next;
    });
  }, []);

  const cycleChime = useCallback(() => {
    const order: ChimeStyle[] = ["chime", "bell", "pulse", "none"];
    const next = order[(order.indexOf(chimeStyle) + 1) % order.length];
    setChimeStyle(next);
    if (next !== "none") playChime(next);
    showToast(
      `Sound: ${next === "none" ? "Muted" : next[0].toUpperCase() + next.slice(1)}`
    );
  }, [chimeStyle, showToast]);

  const toggleTick = useCallback(() => {
    setTickEnabled((prev) => {
      const next = !prev;
      if (next) playTick(false);
      showToast(next ? "Mechanical tick sound enabled" : "Tick sound muted");
      return next;
    });
  }, [showToast]);

  const currentUnitIndex = useMemo(() => {
    const idx = UNIT_VIEWS.findIndex((u) => u.id === unitMode);
    return idx >= 0 ? idx : 0;
  }, [unitMode]);

  const stepUnitView = useCallback(
    (delta: number) => {
      const nextIndex = (currentUnitIndex + delta + UNIT_VIEWS.length) % UNIT_VIEWS.length;
      setUnitMode(UNIT_VIEWS[nextIndex].id);
    },
    [currentUnitIndex]
  );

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
        setSettingsOpen(false);
        setSosOpen(false);
        setToolkitOpen(false);
        if (zenMode) {
          setZenMode(false);
          if (document.fullscreenElement && document.exitFullscreen) {
            void document.exitFullscreen().catch(() => { });
          }
        }
        return;
      }

      if (isTyping || modalOpen || settingsOpen || sosOpen || toolkitOpen) return;

      const lower = e.key.toLowerCase();
      if (lower === "n") {
        e.preventDefault();
        setEditingEvent(null);
        setModalOpen(true);
      } else if (lower === "f") {
        e.preventDefault();
        toggleFullscreen();
      } else if (lower === "t") {
        e.preventDefault();
        toggleTick();
      } else if (e.key === "ArrowLeft" && mode === "countdowns") {
        e.preventDefault();
        stepUnitView(-1);
      } else if (e.key === "ArrowRight" && mode === "countdowns") {
        e.preventDefault();
        stepUnitView(1);
      } else if (e.key === "1") {
        setDisplayStyle("flip");
        setUnitMode("standard");
      } else if (e.key === "2") {
        setDisplayStyle("minimal");
        setUnitMode("standard");
      } else if (e.key === "3") {
        setDisplayStyle("radial");
        setUnitMode("standard");
      } else if (e.key === "4") {
        setDisplayStyle("orbit");
        setUnitMode("standard");
      } else if (e.key === " " && mode === "timer") {
        e.preventDefault();
        handleTimerStartPause();
      } else if (e.key === "?") {
        setSettingsOpen((v) => !v);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, settingsOpen, sosOpen, toolkitOpen, zenMode, mode, toggleFullscreen, toggleTick, handleTimerStartPause, stepUnitView]);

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
      {/* Subtle architectural dot-grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-dot-grid opacity-55"
      />

      {/* Ambient radial background glow (intensifies in final minute) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-all duration-700"
        style={{
          background: isFinalMinute
            ? `radial-gradient(65% 50% at 50% 22%, ${activeTheme.glow} 0%, transparent 72%)`
            : `radial-gradient(58% 44% at 50% 16%, ${activeTheme.glow} 0%, transparent 72%)`,
          opacity: isFinalMinute ? 1 : 0.85,
        }}
      />

      {/* Confetti overlay - only for specific celebrations */}
      {celebrationReason && (
        <Confetti trigger={confettiTrigger} accentColor={activeTheme.accent} />
      )}

      <div
        className={`relative z-10 mx-auto w-full transition-all duration-300 ${zenMode
          ? "flex min-h-screen flex-col items-center justify-center px-6 py-10 max-w-6xl"
          : "max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-20"
          }`}
      >
        {/* Top bar */}
        {!zenMode && (
          <header className="flex flex-wrap items-center justify-between gap-3 mb-10 sm:mb-12">
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl shadow-lg"
                style={{ background: activeTheme.gradient }}
              >
                <IconClock width={19} height={19} className="text-zinc-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight leading-none">
                    Epoch
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-mono tabular-nums text-[var(--fg-subtle)]">
                    <span
                      className="h-1.5 w-1.5 rounded-full animate-precision-pulse"
                      style={{ background: activeTheme.accent }}
                    />
                    {formatClockTime(nowMs, activeEvent?.timezone)}
                  </span>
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
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${mode === "countdowns"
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
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${mode === "timer"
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
                onClick={() => setSettingsOpen(true)}
                title="Settings (Watch style, colors, theme, sound)"
                aria-label="Open Settings"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
              >
                <IconSettings width={15} height={15} />
              </button>
              <button
                type="button"
                onClick={toggleMiniPlayer}
                title="Mini Player Mode"
                aria-label="Toggle Mini Player Mode"
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition cursor-pointer ${
                  miniPlayerOpen
                    ? "border-[var(--accent)] bg-[var(--surface-elevated)] text-[var(--accent)]"
                    : "border-[var(--card-border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                <IconPip width={15} height={15} />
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
                className={`${zenMode
                  ? "text-center"
                  : "rounded-[2rem] border border-[var(--card-border)] bg-[var(--surface)] backdrop-blur-xl p-6 sm:p-10 shadow-[0_32px_90px_-42px_rgba(0,0,0,0.68)] text-center"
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
                  className={`font-semibold tracking-tight text-[var(--fg)] ${zenMode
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

                {/* Live clock centerpiece with < > unit view controls */}
                <div className="relative my-5 sm:my-7 flex items-center justify-center gap-2 sm:gap-5">
                  <button
                    type="button"
                    onClick={() => stepUnitView(-1)}
                    aria-label="Previous unit view"
                    title="Previous unit view (←)"
                    className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)]/80 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                  >
                    <IconChevronLeft width={18} height={18} />
                  </button>

                  <div className="flex-1 min-w-0">
                    <ClockDisplay
                      breakdown={activeBreakdown}
                      displayStyle={displayStyle}
                      theme={activeTheme}
                      unitMode={unitMode}
                      zen={zenMode}
                      isFinalMinute={isFinalMinute}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => stepUnitView(1)}
                    aria-label="Next unit view"
                    title="Next unit view (→)"
                    className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)]/80 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--accent)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                  >
                    <IconChevronRight width={18} height={18} />
                  </button>
                </div>

                {/* Style pills + Share / Edit */}
                {!zenMode && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 border-t border-[var(--card-border)]">
                    {/* Clock style pills (Flip, Minimal, Radial, Orbit) */}
                    <div className="flex flex-wrap items-center justify-center gap-1 rounded-full border border-[var(--card-border)] bg-[var(--surface-elevated)] p-1">
                      {DISPLAY_STYLES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setDisplayStyle(s.id);
                            setUnitMode("standard");
                          }}
                          className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${displayStyle === s.id && unitMode === "standard"
                            ? "bg-[var(--fg)] text-[var(--bg)] shadow-sm"
                            : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                            }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      {unitMode !== "standard" && (
                        <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--fg-subtle)] mr-1">
                          {UNIT_VIEWS[currentUnitIndex].label}
                        </span>
                      )}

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
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingEvent(null);
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-zinc-950 cursor-pointer"
                  style={{ background: activeTheme.gradient }}
                >
                  <IconPlus width={15} height={15} />
                  Create Countdown
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const seeded = createSeedEvents(Date.now());
                    setEvents(seeded);
                    setActiveId(seeded[0].id);
                    showToast("Loaded SSC Exam countdown");
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--card-border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  Load SSC Exam
                </button>
              </div>
            </div>
          )
        ) : (
          <main className="w-full">
            <div
              className={`${zenMode
                ? ""
                : "rounded-[2rem] border border-[var(--card-border)] bg-[var(--surface)] backdrop-blur-xl p-6 sm:p-10 shadow-[0_32px_90px_-42px_rgba(0,0,0,0.68)]"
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
                onTogglePomodoro={handleTogglePomodoro}
                onSelectPhase={handleSelectPhase}
                onRecordLap={handleRecordLap}
                onRenameLap={handleRenameLap}
                onDeleteLap={handleDeleteLap}
                onToggleHideSeconds={handleToggleHideSeconds}
                onToggleCountUp={handleToggleCountUp}
                onUpdateObjective={handleUpdateObjective}
                onNextSequencePhase={handleNextSequencePhase}
                onOpenModels={() => {
                  setToolkitTab("models");
                  setToolkitOpen(true);
                }}
                onOpenSos={() => setSosOpen(true)}
                onOpenNotes={() => setNotesOpen(true)}
                onOpenHistory={() => setHistoryOpen(true)}
                soundscape={soundscape}
                onChangeSoundscape={handleChangeSoundscape}
                onSetDailyGoal={handleSetDailyGoal}
                onAdjustFocusMinutes={handleAdjustFocusMinutes}
                onSaveReflection={handleSaveReflection}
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
                  Press{" "}
                  <kbd className="rounded border border-[var(--card-border)] px-1.5 py-0.5 text-[10px]">
                    Space
                  </kbd>{" "}
                  to start/pause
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
              Saved locally · Zero sign-up · Press{" "}
              <kbd className="rounded border border-[var(--card-border)] px-1.5 py-0.5">
                ?
              </kbd>{" "}
              for shortcuts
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

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        colorMode={colorMode}
        onToggleColorMode={() => setColorMode((m) => (m === "dark" ? "light" : "dark"))}
        displayStyle={displayStyle}
        onChangeDisplayStyle={(style) => {
          setDisplayStyle(style);
          setUnitMode("standard");
        }}
        activeThemeId={activeTheme.id}
        onChangeTheme={handleChangeTheme}
        chimeStyle={chimeStyle}
        onChangeChime={(style) => {
          setChimeStyle(style);
          if (style !== "none") playChime(style);
        }}
        tickEnabled={tickEnabled}
        onToggleTick={toggleTick}
      />

      {/* Psychological SOS Modal */}
      <SosModal
        open={sosOpen}
        onClose={() => setSosOpen(false)}
        accentColor={activeTheme.accent}
        gradient={activeTheme.gradient}
        onStartMicroTimer={handleStartMicroTimer}
        onOpenDistractionList={() => {
          setToolkitTab("distractions");
          setToolkitOpen(true);
        }}
      />

      {/* Study Toolkit Modal (Models, Distractions, Motivations) */}
      <StudyToolkitModal
        key={toolkitTab}
        open={toolkitOpen}
        initialTab={toolkitTab}
        onClose={() => setToolkitOpen(false)}
        accentColor={activeTheme.accent}
        gradient={activeTheme.gradient}
        onStartModelTimer={handleStartModelTimer}
        customModels={customModels}
        onSaveCustomModel={handleSaveCustomModel}
        onDeleteCustomModel={handleDeleteCustomModel}
        distractions={distractions}
        onAddDistraction={handleAddDistraction}
        onDeleteDistraction={handleDeleteDistraction}
        onClearDistractions={handleClearDistractions}
        customMotivations={customMotivations}
        onAddMotivation={handleAddMotivation}
      />

      {/* Daily Notes Modal */}
      <DailyNotesModal
        open={notesOpen}
        onClose={() => setNotesOpen(false)}
        dailyNotes={dailyNotes}
        onSave={handleSaveDailyNote}
        accentColor={activeTheme.accent}
        gradient={activeTheme.gradient}
      />

      {/* Timer History Modal */}
      <HistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        timerHistory={timerHistory}
        onRename={handleRenameHistoryEntry}
        accentColor={activeTheme.accent}
        gradient={activeTheme.gradient}
      />

      {/* Resume Timer Modal */}
      <ResumeTimerModal
        open={!!pendingResumeTimer}
        timer={pendingResumeTimer}
        onResume={handleResumeTimer}
        onStartNew={handleStartNewTimer}
        onClose={() => setPendingResumeTimer(null)}
        accentColor={activeTheme.accent}
        gradient={activeTheme.gradient}
      />

      {/* Reactive Mini Player (Document PiP portal when open) */}
      {pipContainer &&
        createPortal(
          <MiniPlayer
            isPip
            mode={mode}
            timer={timer}
            remainingMs={liveTimerRemainingMs}
            countdownTitle={activeEvent?.title ?? "Epoch"}
            countdownBreakdown={activeBreakdown}
            theme={activeTheme}
            soundscape={soundscape}
            onClose={() => {
              pipWindowRef.current?.close();
              pipWindowRef.current = null;
              setPipContainer(null);
            }}
            onStartPause={handleTimerStartPause}
            onReset={handleTimerReset}
            onAddTime={handleTimerAddTime}
            onRecordLap={handleRecordLap}
            onNextPhase={handleNextSequencePhase}
            onCycleSoundscape={handleCycleSoundscape}
          />,
          pipContainer
        )}

      {/* In-page Mini Player fallback */}
      {miniPlayerOpen && !pipContainer && (
        <MiniPlayer
          mode={mode}
          timer={timer}
          remainingMs={liveTimerRemainingMs}
          countdownTitle={activeEvent?.title ?? "Epoch"}
          countdownBreakdown={activeBreakdown}
          theme={activeTheme}
          soundscape={soundscape}
          onClose={() => setMiniPlayerOpen(false)}
          onStartPause={handleTimerStartPause}
          onReset={handleTimerReset}
          onAddTime={handleTimerAddTime}
          onRecordLap={handleRecordLap}
          onNextPhase={handleNextSequencePhase}
          onCycleSoundscape={handleCycleSoundscape}
        />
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
