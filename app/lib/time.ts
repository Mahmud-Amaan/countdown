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

/** Count weekdays (Mon–Fri) between two timestamps */
export function computeWorkdays(startMs: number, endMs: number): number {
  const from = Math.min(startMs, endMs);
  const to = Math.max(startMs, endMs);
  if (to - from < MS_DAY) return (to - from) / MS_DAY;

  const start = new Date(from);
  const end = new Date(to);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  let count = 0;
  const cursor = new Date(start);
  while (cursor < end) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) count++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

export function computeBreakdown(
  targetIso: string,
  createdAtIso: string,
  nowMs: number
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
    workdays: Math.round(computeWorkdays(nowMs, targetMs)),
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

/** Curated demo events anchored relative to the user's current time */
export function createSeedEvents(nowMs: number = Date.now()): CountdownEvent[] {
  const now = new Date(nowMs);
  const nextYear = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
  const yearStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);

  // Upcoming Saturday at 10:00 AM
  const nextWeekend = new Date(now);
  const daysUntilSat = (6 - now.getDay() + 7) % 7 || 7;
  nextWeekend.setDate(now.getDate() + daysUntilSat);
  nextWeekend.setHours(10, 0, 0, 0);

  // 30-day sprint target
  const sprintTarget = new Date(nowMs + 30 * MS_DAY);
  const sprintStart = new Date(nowMs - 4 * MS_DAY);

  // 90-minute focus session later today
  const laterToday = new Date(nowMs + 4 * MS_HOUR + 22 * MS_MINUTE);

  return [
    {
      id: "seed-new-year",
      title: `New Year ${nextYear.getFullYear()}`,
      subtitle: "Midnight celebration & fresh chapter",
      targetIso: nextYear.toISOString(),
      createdAtIso: yearStart.toISOString(),
      category: "milestone",
      theme: "aurora",
      recurrence: "yearly",
      countUpAfterComplete: true,
      pinned: true,
    },
    {
      id: "seed-launch",
      title: "Product v2.0 Launch",
      subtitle: "Ship the redesigned experience to the world",
      targetIso: sprintTarget.toISOString(),
      createdAtIso: sprintStart.toISOString(),
      category: "launch",
      theme: "solar",
      recurrence: "none",
      countUpAfterComplete: true,
    },
    {
      id: "seed-weekend",
      title: "Weekend Escape",
      subtitle: "Unplug, recharge, and explore",
      targetIso: nextWeekend.toISOString(),
      createdAtIso: new Date(nowMs - 2 * MS_DAY).toISOString(),
      category: "travel",
      theme: "violet",
      recurrence: "weekly",
      countUpAfterComplete: false,
    },
    {
      id: "seed-today",
      title: "Deep Work Checkpoint",
      subtitle: "Wrap up today's main milestone",
      targetIso: laterToday.toISOString(),
      createdAtIso: new Date(nowMs - 45 * MS_MINUTE).toISOString(),
      category: "focus",
      theme: "emerald",
      recurrence: "none",
      countUpAfterComplete: false,
    },
  ];
}
