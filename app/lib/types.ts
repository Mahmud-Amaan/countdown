export type DisplayStyle = "flip" | "minimal" | "radial" | "orbit";

export type AppMode = "countdowns" | "timer";

export type SortMode = "soonest" | "progress" | "title";

export type PomodoroPhase = "focus" | "shortBreak" | "longBreak";

export type ThemeId =
  | "aurora"
  | "solar"
  | "violet"
  | "crimson"
  | "emerald"
  | "rose"
  | "mono";

export type CategoryId =
  | "event"
  | "launch"
  | "travel"
  | "milestone"
  | "personal"
  | "focus"
  | "other";

export type Recurrence = "none" | "daily" | "weekly" | "monthly" | "yearly";

export type ChimeStyle = "chime" | "bell" | "pulse" | "none";

export type UnitMode = "standard" | "weeks" | "hours" | "workdays" | "workhours";

export interface CountdownEvent {
  id: string;
  title: string;
  subtitle?: string;
  /** ISO 8601 target datetime string */
  targetIso: string;
  /** ISO 8601 start datetime string used for progress calculation */
  createdAtIso: string;
  category: CategoryId;
  theme: ThemeId;
  recurrence: Recurrence;
  /** Continue counting up after hitting zero */
  countUpAfterComplete: boolean;
  /** Pin to top and prioritize as active */
  pinned?: boolean;
  /** Optional display timezone (IANA name, e.g. "UTC", "America/New_York") */
  timezone?: string;
  /** Working days of the week (0=Sun .. 6=Sat). Defaults to Sun–Thu [0,1,2,3,4] */
  workDays?: number[];
  /** Working hours per working day. Defaults to 8 */
  workHoursPerDay?: number;
  /** Track whether completion celebration has already fired for this target */
  celebratedTargetIso?: string;
}

export interface TimerLap {
  id: string;
  name?: string;
  remainingMs: number;
  elapsedMs: number;
  timestamp: number;
  /** Time since previous lap/checkpoint */
  timeSinceLastCheckpoint?: number;
}

export type DistractionTrigger = "phone" | "thoughts" | "environment" | "fatigue" | "social" | "other";

export interface DistractionEntry {
  id: string;
  note: string;
  trigger: DistractionTrigger;
  timestamp: number;
}

export interface TimerPhase {
  id: string;
  label: string;
  minutes: number;
  kind: "setup" | "focus" | "break" | "eval";
}

export interface StudyModel {
  id: string;
  name: string;
  tagline: string;
  focusMinutes: number;
  breakMinutes: number;
  description: string;
  bestFor: string;
  steps: string[];
  /** Optional multi-phase sequence (e.g. 1-Hour Session Architecture) */
  phases?: TimerPhase[];
  isCustom?: boolean;
}

export type SoundscapeId = "none" | "brown" | "rain" | "binaural" | "forest" | "ocean" | "fireplace" | "cafe";

export type ReflectionRating = "flow" | "focused" | "distracted";

export interface SessionReflection {
  id: string;
  label: string;
  minutes: number;
  rating: ReflectionRating;
  note?: string;
  timestamp: number;
}

export interface DailyNote {
  id: string;
  date: string; // YYYY-MM-DD
  todayNote: string;
  yesterdayNote: string;
  timestamp: number;
}

export interface TimerHistoryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  label: string;
  durationMs: number;
  completedSessions: number;
  totalFocusMinutes: number;
  timestamp: number;
}

export interface DailyStudyRecord {
  date: string; // YYYY-MM-DD
  targetMinutes: number;
  completedMinutes: number;
  sessions: number;
}

export interface QuickTimerState {
  label: string;
  objective?: string;
  durationMs: number;
  remainingMs: number;
  /** Wall-clock ms when timer will finish while running */
  endTimeMs: number | null;
  status: "idle" | "running" | "paused" | "completed";
  theme: ThemeId;
  /** Multi-phase sequence support */
  phases?: TimerPhase[];
  activePhaseIndex?: number;
  /** Multi-phase Pomodoro auto-cycle support */
  pomodoroEnabled?: boolean;
  pomodoroPhase?: PomodoroPhase;
  pomodoroRound?: number;
  completedSessions?: number;
  totalFocusMinutes?: number;
  dailyGoalMinutes?: number;
  dailyHistory?: DailyStudyRecord[];
  streakDays?: number;
  lastStreakDate?: string;
  /** Last date (YYYY-MM-DD) for daily stats rollover */
  statsDate?: string;
  laps?: TimerLap[];
  /** Checkpoint intervals - time between checkpoints */
  checkpoints?: Checkpoint[];
  /** Hide seconds in checkpoint display */
  hideCheckpointSeconds?: boolean;
  /** Reverse timer: count up from 00:00 to durationMs */
  countUp?: boolean;
}

export interface Checkpoint {
  id: string;
  name?: string;
  timestamp: number;
  elapsedMs: number;
  remainingMs: number;
  /** Time since previous checkpoint */
  timeSinceLastCheckpoint?: number;
}

export interface TimeBreakdown {
  isPast: boolean;
  totalMs: number;
  absMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  centiseconds: number;
  /** 0..100 progress percentage from start to target */
  progress: number;
  totalHours: number;
  totalMinutes: number;
  totalSeconds: number;
  workdays: number;
  workHours: number;
  workHoursPerDay: number;
  workDays: number[];
}
