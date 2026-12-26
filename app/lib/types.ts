export type DisplayStyle = "flip" | "minimal" | "radial" | "progress";

export type AppMode = "countdowns" | "timer";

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

export type UnitMode = "standard" | "hours" | "minutes" | "seconds" | "workdays";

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
  /** Track whether completion celebration has already fired for this target */
  celebratedTargetIso?: string;
}

export interface QuickTimerState {
  label: string;
  durationMs: number;
  remainingMs: number;
  /** Wall-clock ms when timer will finish while running */
  endTimeMs: number | null;
  status: "idle" | "running" | "paused" | "completed";
  theme: ThemeId;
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
}
