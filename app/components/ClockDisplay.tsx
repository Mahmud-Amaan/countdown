"use client";

import { useState } from "react";
import { formatWorkDaysLabel, pad2, padDays } from "../lib/time";
import type { ThemePreset } from "../lib/themes";
import type { DisplayStyle, TimeBreakdown, UnitMode } from "../lib/types";

interface ClockDisplayProps {
  breakdown: TimeBreakdown;
  displayStyle: DisplayStyle;
  theme: ThemePreset;
  unitMode: UnitMode;
  zen?: boolean;
  isFinalMinute?: boolean;
}

/** Authentic 3D split-flap mechanical digit card (zero-flash synchronous state) */
function FlipCard({
  value,
  label,
  accent,
  zen,
  isFinalMinute,
}: {
  value: string;
  label: string;
  accent: string;
  zen?: boolean;
  isFinalMinute?: boolean;
}) {
  const [flap, setFlap] = useState({ current: value, prev: value, key: 0 });

  // Synchronously capture previous value during render when prop changes
  // so frame 0 of the flip never flashes the new digit before animating.
  if (flap.current !== value) {
    setFlap({ current: value, prev: flap.current, key: flap.key + 1 });
  }

  const cardWidth = zen
    ? "w-[88px] sm:w-[140px] md:w-[178px] lg:w-[206px]"
    : "w-[74px] sm:w-[118px] md:w-[148px]";
  const cardHeight = zen
    ? "h-[104px] sm:h-[160px] md:h-[198px] lg:h-[222px]"
    : "h-[88px] sm:h-[136px] md:h-[168px]";
  const textSize = zen
    ? "text-4xl sm:text-7xl md:text-8xl lg:text-[7.5rem]"
    : "text-3xl sm:text-6xl md:text-7xl";

  const digitClass = `font-mono font-semibold tracking-tight tabular-nums text-[var(--fg)] leading-none ${textSize}`;
  const isUrgent = isFinalMinute && label === "Seconds";
  const hasChanged = flap.key > 0;

  return (
    <div className="flex flex-col items-center gap-2.5 sm:gap-3.5">
      <div
        className={`relative ${cardWidth} ${cardHeight} rounded-2xl border border-[var(--card-border)] shadow-[0_22px_50px_-20px_rgba(0,0,0,0.62)] select-none overflow-hidden`}
        style={{
          borderColor: isUrgent ? accent : undefined,
          boxShadow: isUrgent ? `0 0 36px -6px ${accent}` : undefined,
        }}
      >
        {/* Static UPPER half — always shows NEW value underneath the folding top flap */}
        <div className="flip-face-top absolute inset-x-0 top-0 h-1/2 overflow-hidden">
          <div
            className={`absolute inset-x-0 top-0 flex h-[200%] items-center justify-center ${digitClass}`}
          >
            {flap.current}
          </div>
        </div>

        {/* Static LOWER half — shows PREVIOUS value while the new bottom flap unfolds */}
        <div className="flip-face-bottom absolute inset-x-0 bottom-0 h-1/2 overflow-hidden">
          <div
            className={`absolute inset-x-0 bottom-0 flex h-[200%] items-center justify-center ${digitClass}`}
          >
            {hasChanged ? flap.prev : flap.current}
          </div>
        </div>

        {/* Animated TOP flap — folds down from 0deg to -90deg showing OLD upper half */}
        {hasChanged && (
          <div
            key={`top-${flap.key}`}
            className="flip-face-top animate-flap-top absolute inset-x-0 top-0 z-10 h-1/2 overflow-hidden"
            aria-hidden="true"
          >
            <div
              className={`absolute inset-x-0 top-0 flex h-[200%] items-center justify-center ${digitClass}`}
            >
              {flap.prev}
            </div>
          </div>
        )}

        {/* Animated BOTTOM flap — unfolds from 90deg to 0deg showing NEW lower half */}
        {hasChanged && (
          <div
            key={`bot-${flap.key}`}
            className="flip-face-bottom animate-flap-bottom absolute inset-x-0 bottom-0 z-20 h-1/2 overflow-hidden"
            aria-hidden="true"
          >
            <div
              className={`absolute inset-x-0 bottom-0 flex h-[200%] items-center justify-center ${digitClass}`}
            >
              {flap.current}
            </div>
          </div>
        )}

        {/* Mechanical center seam & subtle specular highlight */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 z-30 h-[2px] -translate-y-1/2 bg-black/50"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 z-30 h-px translate-y-px bg-white/10"
          aria-hidden="true"
        />

        {/* Side hinge pins */}
        <div
          className="pointer-events-none absolute left-0 top-1/2 z-30 h-3.5 w-1.5 -translate-y-1/2 rounded-r bg-black/45"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-0 top-1/2 z-30 h-3.5 w-1.5 -translate-y-1/2 rounded-l bg-black/45"
          aria-hidden="true"
        />
      </div>

      <span
        className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.22em] transition-colors"
        style={{
          color: label === "Seconds" ? accent : "var(--fg-muted)",
        }}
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
  const size = zen ? 172 : 140;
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
            ? "h-[120px] w-[120px] sm:h-[172px] sm:w-[172px]"
            : "h-[100px] w-[100px] sm:h-[140px] sm:w-[140px]"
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
            style={{ filter: `drop-shadow(0 0 8px ${accent}55)` }}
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

/** Solar Orbital Chronometer — concentric rings with live orbiting markers */
function OrbitDisplay({
  breakdown,
  theme,
  zen,
}: {
  breakdown: TimeBreakdown;
  theme: ThemePreset;
  zen?: boolean;
}) {
  const size = 340;
  const center = size / 2;

  const rings = [
    {
      label: "S",
      r: 152,
      fraction: (breakdown.seconds + breakdown.centiseconds / 100) / 60,
      color: theme.accent,
      stroke: 3,
      dot: 6,
    },
    {
      label: "M",
      r: 128,
      fraction: (breakdown.minutes + breakdown.seconds / 60) / 60,
      color: theme.ringSecondary,
      stroke: 2.5,
      dot: 5,
    },
    {
      label: "H",
      r: 104,
      fraction: (breakdown.hours + breakdown.minutes / 60) / 24,
      color: "var(--fg-muted)",
      stroke: 2,
      dot: 4.5,
    },
  ];

  const daysStr = padDays(breakdown.days);
  const hoursStr = pad2(breakdown.hours);
  const minutesStr = pad2(breakdown.minutes);
  const secondsStr = pad2(breakdown.seconds);

  return (
    <div className="flex flex-col items-center justify-center py-4 sm:py-6">
      <div
        className={`relative flex items-center justify-center ${
          zen
            ? "h-[280px] w-[280px] sm:h-[390px] sm:w-[390px]"
            : "h-[260px] w-[260px] sm:h-[340px] sm:w-[340px]"
        }`}
      >
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full">
          <defs>
            <radialGradient id="orbit-core-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={theme.accent} stopOpacity="0.22" />
              <stop offset="100%" stopColor={theme.accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={center} cy={center} r={96} fill="url(#orbit-core-glow)" />

          {rings.map((ring) => {
            const circumference = 2 * Math.PI * ring.r;
            const dashOffset = circumference * (1 - Math.min(1, Math.max(0, ring.fraction)));
            const angle = ring.fraction * Math.PI * 2 - Math.PI / 2;
            const dx = center + Math.cos(angle) * ring.r;
            const dy = center + Math.sin(angle) * ring.r;

            return (
              <g key={ring.label}>
                <circle
                  cx={center}
                  cy={center}
                  r={ring.r}
                  fill="none"
                  stroke="var(--ring-track)"
                  strokeWidth={ring.stroke}
                />
                <circle
                  cx={center}
                  cy={center}
                  r={ring.r}
                  fill="none"
                  stroke={ring.color}
                  strokeWidth={ring.stroke}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  transform={`rotate(-90 ${center} ${center})`}
                  opacity={0.75}
                />
                <circle
                  cx={dx}
                  cy={dy}
                  r={ring.dot}
                  fill={ring.color}
                  style={{ filter: `drop-shadow(0 0 8px ${ring.color})` }}
                />
              </g>
            );
          })}
        </svg>

        {/* Central numeric readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-[var(--fg-subtle)] mb-1">
            {breakdown.isPast ? "Elapsed" : "Remaining"}
          </div>
          <div className="font-mono text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums leading-none text-[var(--fg)]">
            {daysStr}
            <span className="text-base sm:text-lg font-normal text-[var(--fg-muted)] ml-1">
              d
            </span>
          </div>
          <div className="mt-2 font-mono text-lg sm:text-xl font-medium tabular-nums tracking-wider text-[var(--fg-muted)]">
            {hoursStr}:{minutesStr}:
            <span style={{ color: theme.accent }}>{secondsStr}</span>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center gap-5 text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--fg-subtle)]">
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: theme.accent }}
          />
          Seconds
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: theme.ringSecondary }}
          />
          Minutes
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--fg-muted)]" />
          Hours
        </span>
      </div>
    </div>
  );
}

export function ClockDisplay({
  breakdown,
  displayStyle,
  theme,
  unitMode,
  zen,
  isFinalMinute,
}: ClockDisplayProps) {
  // Alternative single-unit readout mode
  if (unitMode !== "standard") {
    const fullWeeks = Math.floor(breakdown.days / 7);
    const remDays = breakdown.days % 7;
    const unitConfig: Record<
      Exclude<UnitMode, "standard">,
      { value: string; label: string; sub: string }
    > = {
      weeks: {
        value: fullWeeks.toLocaleString(),
        label: "Weeks Remaining",
        sub:
          remDays > 0
            ? `${remDays} ${remDays === 1 ? "day" : "days"}, ${pad2(breakdown.hours)}h ${pad2(breakdown.minutes)}m extra`
            : `${pad2(breakdown.hours)}h ${pad2(breakdown.minutes)}m extra`,
      },
      hours: {
        value: breakdown.totalHours.toLocaleString(),
        label: "Total Hours",
        sub: `${pad2(breakdown.minutes)}m ${pad2(breakdown.seconds)}s extra`,
      },
      workdays: {
        value: breakdown.workdays.toLocaleString(),
        label: `Working Days (${formatWorkDaysLabel(breakdown.workDays)})`,
        sub: `${breakdown.days.toLocaleString()} calendar days total`,
      },
      workhours: {
        value: breakdown.workHours.toLocaleString(),
        label: "Working Hours",
        sub: `${breakdown.workdays.toLocaleString()} working days × ${breakdown.workHoursPerDay}h/day`,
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

  if (displayStyle === "flip") {
    return (
      <div className="flex flex-col items-center gap-4 py-4 sm:py-6">
        <div className="flex flex-wrap items-start justify-center gap-2.5 sm:gap-4 md:gap-5">
          <FlipCard value={daysStr} label="Days" accent={theme.accent} zen={zen} isFinalMinute={isFinalMinute} />
          <FlipCard value={hoursStr} label="Hours" accent={theme.accent} zen={zen} isFinalMinute={isFinalMinute} />
          <FlipCard value={minutesStr} label="Minutes" accent={theme.accent} zen={zen} isFinalMinute={isFinalMinute} />
          <FlipCard value={secondsStr} label="Seconds" accent={theme.accent} zen={zen} isFinalMinute={isFinalMinute} />
        </div>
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
                  } ${isFinalMinute && idx === 3 ? "animate-precision-pulse" : ""}`}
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

  return <OrbitDisplay breakdown={breakdown} theme={theme} zen={zen} />;
}
