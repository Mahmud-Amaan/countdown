"use client";

import { useEffect, useRef, useState } from "react";
import { pad2, padDays } from "../lib/time";
import type { ThemePreset } from "../lib/themes";
import type { DisplayStyle, TimeBreakdown, UnitMode } from "../lib/types";

interface ClockDisplayProps {
  breakdown: TimeBreakdown;
  displayStyle: DisplayStyle;
  theme: ThemePreset;
  showCentiseconds: boolean;
  unitMode: UnitMode;
  zen?: boolean;
}

/** Single split-flap digit card with CSS flip transition when value changes */
function FlipCard({
  value,
  label,
  accent,
  zen,
}: {
  value: string;
  label: string;
  accent: string;
  zen?: boolean;
}) {
  const prevRef = useRef(value);
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    if (prevRef.current !== value) {
      prevRef.current = value;
      setFlipping(true);
      const t = window.setTimeout(() => setFlipping(false), 380);
      return () => window.clearTimeout(t);
    }
  }, [value]);

  const cardWidth = zen
    ? "w-[88px] sm:w-[138px] md:w-[172px] lg:w-[196px]"
    : "w-[74px] sm:w-[116px] md:w-[144px]";
  const cardHeight = zen
    ? "h-[104px] sm:h-[156px] md:h-[192px] lg:h-[214px]"
    : "h-[88px] sm:h-[132px] md:h-[164px]";
  const textSize = zen
    ? "text-4xl sm:text-7xl md:text-8xl lg:text-[7.2rem]"
    : "text-3xl sm:text-6xl md:text-7xl";

  return (
    <div className="flex flex-col items-center gap-2.5 sm:gap-3.5">
      <div
        className={`relative ${cardWidth} ${cardHeight} rounded-2xl border border-[var(--card-border)] bg-[var(--flip-bg)] shadow-[0_18px_48px_-20px_rgba(0,0,0,0.55)] overflow-hidden select-none`}
        style={{ perspective: "900px" }}
      >
        {/* Subtle top sheen */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.06] to-transparent"
          aria-hidden="true"
        />
        {/* Digit */}
        <div
          className={`flex h-full w-full items-center justify-center font-mono font-semibold tracking-tight tabular-nums text-[var(--fg)] ${textSize} ${
            flipping ? "animate-flip-tick" : ""
          }`}
        >
          {value}
        </div>
        {/* Center mechanical seam */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-px bg-black/35 dark:bg-black/60"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/10"
          aria-hidden="true"
        />
        {/* Side hinge notches */}
        <div
          className="pointer-events-none absolute left-0 top-1/2 h-3 w-1.5 -translate-y-1/2 rounded-r bg-black/30"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-0 top-1/2 h-3 w-1.5 -translate-y-1/2 rounded-l bg-black/30"
          aria-hidden="true"
        />
      </div>
      <span
        className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.22em]"
        style={{ color: label === "Seconds" ? accent : "var(--fg-muted)" }}
      >
        {label}
      </span>
    </div>
  );
}

/** Circular SVG progress ring unit */
function RadialUnit({
  value,
  label,
  fraction,
  accent,
  secondary,
  zen,
}: {
  value: string;
  label: string;
  fraction: number;
  accent: string;
  secondary: string;
  zen?: boolean;
}) {
  const size = zen ? 168 : 138;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, fraction));
  const dashOffset = circumference * (1 - clamped);
  const gradId = `grad-${label.toLowerCase()}`;

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className={`relative flex items-center justify-center ${
          zen
            ? "h-[116px] w-[116px] sm:h-[168px] sm:w-[168px]"
            : "h-[98px] w-[98px] sm:h-[138px] sm:w-[138px]"
        }`}
      >
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={accent} />
              <stop offset="100%" stopColor={secondary} />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--ring-track)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-300 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`font-mono font-semibold tabular-nums tracking-tight text-[var(--fg)] ${
              zen ? "text-2xl sm:text-5xl" : "text-xl sm:text-4xl"
            }`}
          >
            {value}
          </span>
        </div>
      </div>
      <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--fg-muted)]">
        {label}
      </span>
    </div>
  );
}

export function ClockDisplay({
  breakdown,
  displayStyle,
  theme,
  showCentiseconds,
  unitMode,
  zen,
}: ClockDisplayProps) {
  // Alternative single-unit readout mode
  if (unitMode !== "standard") {
    const unitConfig: Record<
      Exclude<UnitMode, "standard">,
      { value: string; label: string; sub: string }
    > = {
      hours: {
        value: breakdown.totalHours.toLocaleString(),
        label: "Total Hours",
        sub: `${pad2(breakdown.minutes)}m ${pad2(breakdown.seconds)}s extra`,
      },
      minutes: {
        value: breakdown.totalMinutes.toLocaleString(),
        label: "Total Minutes",
        sub: `${pad2(breakdown.seconds)}s extra`,
      },
      seconds: {
        value: breakdown.totalSeconds.toLocaleString(),
        label: "Total Seconds",
        sub: showCentiseconds ? `.${pad2(breakdown.centiseconds)}s` : "wall-clock precision",
      },
      workdays: {
        value: breakdown.workdays.toLocaleString(),
        label: "Weekdays (Mon–Fri)",
        sub: `${breakdown.days.toLocaleString()} calendar days total`,
      },
    };
    const active = unitConfig[unitMode];
    return (
      <div className="flex flex-col items-center justify-center py-8 sm:py-12 text-center">
        <div
          className={`font-mono font-semibold tracking-tighter tabular-nums leading-none ${
            zen ? "text-6xl sm:text-8xl md:text-9xl" : "text-5xl sm:text-7xl md:text-8xl"
          }`}
          style={{
            backgroundImage: theme.gradient,
            WebkitBackgroundClip: "text",
            color: "transparent",
          }}
        >
          {breakdown.isPast ? "+" : ""}
          {active.value}
        </div>
        <div className="mt-4 text-sm sm:text-base font-medium uppercase tracking-[0.26em] text-[var(--fg-muted)]">
          {active.label}
        </div>
        <div className="mt-1.5 text-xs font-mono text-[var(--fg-subtle)]">
          {active.sub}
        </div>
      </div>
    );
  }

  const daysStr = padDays(breakdown.days);
  const hoursStr = pad2(breakdown.hours);
  const minutesStr = pad2(breakdown.minutes);
  const secondsStr = pad2(breakdown.seconds);
  const csStr = pad2(breakdown.centiseconds);

  if (displayStyle === "flip") {
    return (
      <div className="flex flex-col items-center gap-4 py-4 sm:py-6">
        <div className="flex flex-wrap items-start justify-center gap-2.5 sm:gap-4 md:gap-5">
          <FlipCard value={daysStr} label="Days" accent={theme.accent} zen={zen} />
          <FlipCard value={hoursStr} label="Hours" accent={theme.accent} zen={zen} />
          <FlipCard
            value={minutesStr}
            label="Minutes"
            accent={theme.accent}
            zen={zen}
          />
          <FlipCard
            value={secondsStr}
            label="Seconds"
            accent={theme.accent}
            zen={zen}
          />
        </div>
        {showCentiseconds && (
          <div
            className="font-mono text-lg sm:text-2xl font-medium tabular-nums tracking-widest"
            style={{ color: theme.accent }}
          >
            .{csStr}
          </div>
        )}
      </div>
    );
  }

  if (displayStyle === "minimal") {
    const items = [
      { value: daysStr, label: "Days" },
      { value: hoursStr, label: "Hours" },
      { value: minutesStr, label: "Min" },
      { value: secondsStr, label: "Sec" },
    ];
    return (
      <div className="flex flex-col items-center py-6 sm:py-10">
        <div className="flex flex-wrap items-baseline justify-center gap-3 sm:gap-6 md:gap-8">
          {items.map((item, idx) => (
            <div key={item.label} className="flex items-baseline gap-3 sm:gap-6 md:gap-8">
              <div className="flex flex-col items-center">
                <span
                  className={`font-mono font-light tracking-tighter tabular-nums leading-none text-[var(--fg)] ${
                    zen
                      ? "text-5xl sm:text-8xl md:text-9xl"
                      : "text-4xl sm:text-7xl md:text-[5.5rem]"
                  }`}
                  style={idx === 3 ? { color: theme.accent } : undefined}
                >
                  {item.value}
                </span>
                <span className="mt-2 text-[11px] font-medium uppercase tracking-[0.25em] text-[var(--fg-muted)]">
                  {item.label}
                </span>
              </div>
              {idx < items.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`font-mono font-extralight text-[var(--fg-subtle)] -translate-y-4 sm:-translate-y-6 select-none ${
                    zen ? "text-3xl sm:text-6xl" : "text-2xl sm:text-5xl"
                  }`}
                >
                  :
                </span>
              )}
            </div>
          ))}
        </div>
        {showCentiseconds && (
          <div
            className="mt-4 font-mono text-xl sm:text-2xl tabular-nums tracking-[0.2em]"
            style={{ color: theme.accent }}
          >
            .{csStr}
          </div>
        )}
      </div>
    );
  }

  if (displayStyle === "radial") {
    return (
      <div className="flex flex-col items-center gap-4 py-4 sm:py-8">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-7">
          <RadialUnit
            value={daysStr}
            label="Days"
            fraction={breakdown.days % 365 === 0 && breakdown.days > 0 ? 1 : (breakdown.days % 365) / 365}
            accent={theme.accent}
            secondary={theme.ringSecondary}
            zen={zen}
          />
          <RadialUnit
            value={hoursStr}
            label="Hours"
            fraction={breakdown.hours / 24}
            accent={theme.accent}
            secondary={theme.ringSecondary}
            zen={zen}
          />
          <RadialUnit
            value={minutesStr}
            label="Minutes"
            fraction={breakdown.minutes / 60}
            accent={theme.accent}
            secondary={theme.ringSecondary}
            zen={zen}
          />
          <RadialUnit
            value={secondsStr}
            label="Seconds"
            fraction={(breakdown.seconds + breakdown.centiseconds / 100) / 60}
            accent={theme.accent}
            secondary={theme.ringSecondary}
            zen={zen}
          />
        </div>
      </div>
    );
  }

  // Progress horizon view
  return (
    <div className="mx-auto w-full max-w-2xl py-6 sm:py-10 px-2">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div className="font-mono text-3xl sm:text-5xl md:text-6xl font-semibold tracking-tight tabular-nums text-[var(--fg)]">
          {breakdown.isPast ? "+" : ""}
          {daysStr}
          <span className="text-lg sm:text-2xl font-normal text-[var(--fg-muted)] mr-2.5">
            d
          </span>
          {hoursStr}
          <span className="text-lg sm:text-2xl font-normal text-[var(--fg-muted)] mr-2.5">
            h
          </span>
          {minutesStr}
          <span className="text-lg sm:text-2xl font-normal text-[var(--fg-muted)] mr-2.5">
            m
          </span>
          <span style={{ color: theme.accent }}>{secondsStr}</span>
          <span className="text-lg sm:text-2xl font-normal text-[var(--fg-muted)]">
            s
          </span>
          {showCentiseconds && (
            <span className="text-base sm:text-xl text-[var(--fg-subtle)] ml-1">
              .{csStr}
            </span>
          )}
        </div>
        <div className="text-right">
          <div
            className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums"
            style={{ color: theme.accent }}
          >
            {breakdown.progress.toFixed(1)}%
          </div>
          <div className="text-[11px] uppercase tracking-[0.2em] text-[var(--fg-muted)]">
            {breakdown.isPast ? "Completed" : "Elapsed"}
          </div>
        </div>
      </div>

      {/* Thick horizon bar */}
      <div className="relative h-4 sm:h-5 w-full overflow-hidden rounded-full bg-[var(--ring-track)] border border-[var(--card-border)]">
        <div
          className="h-full rounded-full transition-[width] duration-300 ease-out"
          style={{
            width: `${Math.max(2, breakdown.progress)}%`,
            backgroundImage: theme.gradient,
            boxShadow: `0 0 24px ${theme.glow}`,
          }}
        />
      </div>

      {/* Quarter markers */}
      <div className="mt-2.5 flex justify-between font-mono text-[11px] text-[var(--fg-subtle)]">
        <span>0%</span>
        <span>25%</span>
        <span>50%</span>
        <span>75%</span>
        <span>100%</span>
      </div>
    </div>
  );
}
