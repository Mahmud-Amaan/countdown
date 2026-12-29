import type { CountdownEvent, Recurrence, TimeBreakdown } from "./types";

const MS_SECOND = 1000;
const MS_MINUTE = 60 * MS_SECOND;
const MS_HOUR = 60 * MS_MINUTE;
const MS_DAY = 24 * MS_HOUR;

export function pad2(value: number): string {
  return String(Math.floor(Math.max(0, value))).padStart(2, "0");
}

export function padDays(value: number): string {
  const n = Math.floor(Math.max(0, value));
  return n < 100 ? String(n).padStart(2, "0") : String(n);
}

export const DEFAULT_WORK_DAYS = [0, 1, 2, 3, 4]; // Sun–Thu (Fri–Sat weekend)
export const DEFAULT_WORK_HOURS_PER_DAY = 8;

const SHORT_DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Human-friendly label for a selected set of working days */
export function formatWorkDaysLabel(days: number[]): string {
  const unique = Array.from(new Set(days)).sort((a, b) => a - b);
  if (unique.length === 0) return "None";
  if (unique.length === 7) return "Every day";
  const key = unique.join(",");
  if (key === "0,1,2,3,4") return "Sun–Thu";
  if (key === "1,2,3,4,5") return "Mon–Fri";
  if (key === "5,6") return "Fri–Sat";
  if (key === "0,6") return "Sat–Sun";
  return unique.map((d) => SHORT_DAY_NAMES[d] ?? "").filter(Boolean).join(", ");
}

/** Count working days between two timestamps using the provided weekday set (0=Sun..6=Sat) */
export function computeWorkdays(
  startMs: number,
  endMs: number,
  workDays: number[] = DEFAULT_WORK_DAYS
): number {
  const from = Math.min(startMs, endMs);
  const to = Math.max(startMs, endMs);
  if (to - from < MS_DAY) return 0;

  const allowed = new Set(workDays);
  if (allowed.size === 0) return 0;

  const start = new Date(from);
  const end = new Date(to);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  let count = 0;
  const cursor = new Date(start);
  while (cursor < end) {
    if (allowed.has(cursor.getDay())) count++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

export function computeBreakdown(
  targetIso: string,
  createdAtIso: string,
  nowMs: number,
  workDays: number[] = DEFAULT_WORK_DAYS,
  workHoursPerDay: number = DEFAULT_WORK_HOURS_PER_DAY
): TimeBreakdown {
  const targetMs = new Date(targetIso).getTime();
  const createdMs = new Date(createdAtIso).getTime();
  const totalMs = targetMs - nowMs;
  const isPast = totalMs <= 0;
  const absMs = Math.abs(totalMs);

  const days = Math.floor(absMs / MS_DAY);
  const hours = Math.floor((absMs % MS_DAY) / MS_HOUR);
  const minutes = Math.floor((absMs % MS_HOUR) / MS_MINUTE);
  const seconds = Math.floor((absMs % MS_MINUTE) / MS_SECOND);
  const centiseconds = Math.floor((absMs % MS_SECOND) / 10);

  const span = targetMs - createdMs;
  let progress = 0;
  if (isPast) {
    progress = 100;
  } else if (span > 0) {
    progress = Math.min(100, Math.max(0, ((nowMs - createdMs) / span) * 100));
  }

  const normalizedDays =
    Array.isArray(workDays) && workDays.length > 0 ? workDays : DEFAULT_WORK_DAYS;
  const normalizedHours =
    Number.isFinite(workHoursPerDay) && workHoursPerDay > 0
      ? workHoursPerDay
      : DEFAULT_WORK_HOURS_PER_DAY;
  const workdays = Math.round(computeWorkdays(nowMs, targetMs, normalizedDays));

  return {
    isPast,
    totalMs,
    absMs,
    days,
    hours,
    minutes,
    seconds,
    centiseconds,
    progress,
    totalHours: Math.floor(absMs / MS_HOUR),
    totalMinutes: Math.floor(absMs / MS_MINUTE),
    totalSeconds: Math.floor(absMs / MS_SECOND),
    workdays,
    workHours: Math.round(workdays * normalizedHours),
    workHoursPerDay: normalizedHours,
    workDays: normalizedDays,
  };
}

/** Advance a recurring target date to the next future occurrence */
export function advanceRecurrence(
  targetIso: string,
  recurrence: Recurrence,
  nowMs: number
): string | null {
  if (recurrence === "none") return null;
  const date = new Date(targetIso);
  if (Number.isNaN(date.getTime())) return null;
  if (date.getTime() > nowMs) return null;

  let guard = 0;
  while (date.getTime() <= nowMs && guard < 1000) {
    guard++;
    switch (recurrence) {
      case "daily":
        date.setDate(date.getDate() + 1);
        break;
      case "weekly":
        date.setDate(date.getDate() + 7);
        break;
      case "monthly":
        date.setMonth(date.getMonth() + 1);
        break;
      case "yearly":
        date.setFullYear(date.getFullYear() + 1);
        break;
    }
  }
  return date.toISOString();
}

export function formatTargetDate(iso: string, timezone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: timezone || undefined,
      timeZoneName: timezone ? "short" : undefined,
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  const hour = pad2(d.getHours());
  const minute = pad2(d.getMinutes());
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

export function fromLocalDateTimeInput(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return new Date().toISOString();
  return d.toISOString();
}

export function formatCompactRemaining(breakdown: TimeBreakdown): string {
  const prefix = breakdown.isPast ? "+" : "";
  if (breakdown.days > 0) {
    return `${prefix}${breakdown.days}d ${pad2(breakdown.hours)}h ${pad2(
      breakdown.minutes
    )}m ${pad2(breakdown.seconds)}s`;
  }
  if (breakdown.hours > 0) {
    return `${prefix}${pad2(breakdown.hours)}h ${pad2(breakdown.minutes)}m ${pad2(
      breakdown.seconds
    )}s`;
  }
  return `${prefix}${pad2(breakdown.minutes)}m ${pad2(breakdown.seconds)}s`;
}

export function formatTimerMs(ms: number): string {
  const clamped = Math.max(0, ms);
  const hours = Math.floor(clamped / MS_HOUR);
  const minutes = Math.floor((clamped % MS_HOUR) / MS_MINUTE);
  const seconds = Math.floor((clamped % MS_MINUTE) / MS_SECOND);
  if (hours > 0) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

/** Format timer without seconds for cleaner display */
export function formatTimerMsNoSeconds(ms: number): string {
  const clamped = Math.max(0, ms);
  const hours = Math.floor(clamped / MS_HOUR);
  const minutes = Math.floor((clamped % MS_HOUR) / MS_MINUTE);
  if (hours > 0) {
    return `${pad2(hours)}h ${pad2(minutes)}m`;
  }
  return `${pad2(minutes)}m`;
}

/** Generate a valid .ics calendar file string for downloading */
export function generateIcs(event: CountdownEvent): string {
  const target = new Date(event.targetIso);
  const end = new Date(target.getTime() + MS_HOUR);

  const fmtIcs = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");

  const escape = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, "\\$&");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Epoch Countdown//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}@epoch-countdown`,
    `DTSTAMP:${fmtIcs(new Date())}`,
    `DTSTART:${fmtIcs(target)}`,
    `DTEND:${fmtIcs(end)}`,
    `SUMMARY:${escape(event.title)}`,
    event.subtitle ? `DESCRIPTION:${escape(event.subtitle)}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);

  return lines.join("\r\n");
}

export function downloadIcs(event: CountdownEvent): void {
  const content = generateIcs(event);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const slug = event.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  link.download = `${slug || "countdown"}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Encode a countdown into a shareable URL query parameter */
export function buildShareUrl(event: CountdownEvent): string {
  const payload = {
    t: event.title,
    s: event.subtitle || "",
    d: event.targetIso,
    c: event.createdAtIso,
    k: event.category,
    m: event.theme,
    r: event.recurrence,
    u: event.countUpAfterComplete ? 1 : 0,
    z: event.timezone || "",
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const encoded = btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?e=${encoded}`;
}

export function parseSharedEvent(param: string): CountdownEvent | null {
  try {
    const base64 = param.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json) as {
      t?: string;
      s?: string;
      d?: string;
      c?: string;
      k?: CountdownEvent["category"];
      m?: CountdownEvent["theme"];
      r?: CountdownEvent["recurrence"];
      u?: number;
      z?: string;
    };
    if (!data.t || !data.d || Number.isNaN(new Date(data.d).getTime())) {
      return null;
    }
    return {
      id: `shared-${crypto.randomUUID().slice(0, 8)}`,
      title: data.t,
      subtitle: data.s || undefined,
      targetIso: data.d,
      createdAtIso: data.c || new Date().toISOString(),
      category: data.k || "event",
      theme: data.m || "aurora",
      recurrence: data.r || "none",
      countUpAfterComplete: data.u === 1,
      timezone: data.z || undefined,
      pinned: true,
    };
  } catch {
    return null;
  }
}

/** Format live wall-clock time for the precision status bar */
export function formatClockTime(nowMs: number, timezone?: string): string {
  const d = new Date(nowMs);
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone: timezone || undefined,
    }).format(d);
  } catch {
    return d.toLocaleTimeString();
  }
}

export interface MilestoneInfo {
  label: string;
  detail: string;
  percent: number;
}

/** Compute the most meaningful upcoming or achieved milestone */
export function getMilestoneInfo(breakdown: TimeBreakdown): MilestoneInfo {
  if (breakdown.isPast) {
    return {
      label: "Target Arrived",
      detail: "Counting elapsed time since target",
      percent: 100,
    };
  }
  if (breakdown.totalSeconds <= 60) {
    return {
      label: "Final Minute",
      detail: "High-precision countdown active",
      percent: breakdown.progress,
    };
  }
  if (breakdown.totalHours < 24) {
    return {
      label: "Final 24 Hours",
      detail: `${breakdown.totalHours}h ${pad2(breakdown.minutes)}m remaining`,
      percent: breakdown.progress,
    };
  }
  const checkpoints = [25, 50, 75, 90, 95];
  const nextPct = checkpoints.find((c) => breakdown.progress < c);
  if (nextPct !== undefined) {
    const remainingToNext = (nextPct - breakdown.progress).toFixed(1);
    return {
      label: `Next: ${nextPct}% Mark`,
      detail: `${remainingToNext}% away from milestone`,
      percent: nextPct,
    };
  }
  return {
    label: "Final Stretch",
    detail: `${(100 - breakdown.progress).toFixed(1)}% remaining`,
    percent: 100,
  };
}

/** Export all events as a clean JSON backup file */
export function downloadBackupJson(events: CountdownEvent[]): void {
  const content = JSON.stringify(
    { version: 1, exportedAt: new Date().toISOString(), events },
    null,
    2
  );
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `epoch-countdowns-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Validate and parse imported JSON backup */
export function parseBackupJson(raw: string): CountdownEvent[] | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    const list = Array.isArray(parsed)
      ? parsed
      : parsed &&
        typeof parsed === "object" &&
        "events" in parsed &&
        Array.isArray((parsed as { events: unknown }).events)
      ? (parsed as { events: unknown[] }).events
      : null;
    if (!list || list.length === 0) return null;

    const valid: CountdownEvent[] = [];
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const ev = item as Partial<CountdownEvent>;
      if (!ev.title || !ev.targetIso) continue;
      if (Number.isNaN(new Date(ev.targetIso).getTime())) continue;
      valid.push({
        id:
          typeof ev.id === "string" && ev.id
            ? ev.id
            : `imp-${crypto.randomUUID().slice(0, 8)}`,
        title: String(ev.title).slice(0, 60),
        subtitle: ev.subtitle ? String(ev.subtitle).slice(0, 90) : undefined,
        targetIso: ev.targetIso,
        createdAtIso: ev.createdAtIso || new Date().toISOString(),
        category: ev.category || "event",
        theme: ev.theme || "aurora",
        recurrence: ev.recurrence || "none",
        countUpAfterComplete: Boolean(ev.countUpAfterComplete),
        pinned: Boolean(ev.pinned),
        timezone: ev.timezone || undefined,
      });
    }
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Default seed event: SSC Exam on the next upcoming March 14th */
export function createSeedEvents(nowMs: number = Date.now()): CountdownEvent[] {
  const now = new Date(nowMs);
  let targetYear = now.getFullYear();
  let target = new Date(targetYear, 2, 14, 0, 0, 0, 0); // March is month 2 (0-indexed)
  if (target.getTime() <= nowMs) {
    targetYear += 1;
    target = new Date(targetYear, 2, 14, 0, 0, 0, 0);
  }
  const start = new Date(targetYear - 1, 2, 14, 0, 0, 0, 0);

  return [
    {
      id: "seed-ssc-exam",
      title: "SSC Exam",
      subtitle: "Stay focused, stay consistent",
      targetIso: target.toISOString(),
      createdAtIso: start.toISOString(),
      category: "milestone",
      theme: "aurora",
      recurrence: "none",
      countUpAfterComplete: true,
      pinned: true,
      workDays: [...DEFAULT_WORK_DAYS],
      workHoursPerDay: 8,
    },
  ];
}
