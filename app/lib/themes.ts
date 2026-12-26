import type { CategoryId, ThemeId } from "./types";

export interface ThemePreset {
  id: ThemeId;
  name: string;
  accent: string;
  accentSoft: string;
  glow: string;
  ringSecondary: string;
  gradient: string;
  swatch: string;
}

export const THEMES: Record<ThemeId, ThemePreset> = {
  aurora: {
    id: "aurora",
    name: "Aurora",
    accent: "#2dd4bf",
    accentSoft: "rgba(45, 212, 191, 0.14)",
    glow: "rgba(45, 212, 191, 0.28)",
    ringSecondary: "#38bdf8",
    gradient: "linear-gradient(135deg, #2dd4bf 0%, #38bdf8 100%)",
    swatch: "#2dd4bf",
  },
  solar: {
    id: "solar",
    name: "Solar",
    accent: "#f59e0b",
    accentSoft: "rgba(245, 158, 11, 0.15)",
    glow: "rgba(245, 158, 11, 0.28)",
    ringSecondary: "#fb7185",
    gradient: "linear-gradient(135deg, #fbbf24 0%, #f97316 100%)",
    swatch: "#f59e0b",
  },
  violet: {
    id: "violet",
    name: "Violet",
    accent: "#a78bfa",
    accentSoft: "rgba(167, 139, 250, 0.15)",
    glow: "rgba(167, 139, 250, 0.30)",
    ringSecondary: "#e879f9",
    gradient: "linear-gradient(135deg, #a78bfa 0%, #e879f9 100%)",
    swatch: "#a78bfa",
  },
  crimson: {
    id: "crimson",
    name: "Crimson",
    accent: "#fb7185",
    accentSoft: "rgba(251, 113, 133, 0.14)",
    glow: "rgba(251, 113, 133, 0.28)",
    ringSecondary: "#f97316",
    gradient: "linear-gradient(135deg, #fb7185 0%, #ef4444 100%)",
    swatch: "#fb7185",
  },
  emerald: {
    id: "emerald",
    name: "Emerald",
    accent: "#34d399",
    accentSoft: "rgba(52, 211, 153, 0.14)",
    glow: "rgba(52, 211, 153, 0.26)",
    ringSecondary: "#a3e635",
    gradient: "linear-gradient(135deg, #34d399 0%, #10b981 100%)",
    swatch: "#34d399",
  },
  rose: {
    id: "rose",
    name: "Champagne",
    accent: "#f4a896",
    accentSoft: "rgba(244, 168, 150, 0.15)",
    glow: "rgba(244, 168, 150, 0.26)",
    ringSecondary: "#fcd34d",
    gradient: "linear-gradient(135deg, #f4a896 0%, #fcd34d 100%)",
    swatch: "#f4a896",
  },
  mono: {
    id: "mono",
    name: "Monochrome",
    accent: "#e4e4e7",
    accentSoft: "rgba(228, 228, 231, 0.12)",
    glow: "rgba(228, 228, 231, 0.18)",
    ringSecondary: "#a1a1aa",
    gradient: "linear-gradient(135deg, #f4f4f5 0%, #71717a 100%)",
    swatch: "#a1a1aa",
  },
};

export const THEME_LIST: ThemePreset[] = Object.values(THEMES);

export interface CategoryMeta {
  id: CategoryId;
  label: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: "event", label: "Event" },
  { id: "launch", label: "Launch" },
  { id: "travel", label: "Travel" },
  { id: "milestone", label: "Milestone" },
  { id: "personal", label: "Personal" },
  { id: "focus", label: "Focus" },
  { id: "other", label: "Other" },
];

export const CATEGORY_LABELS: Record<CategoryId, string> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item.label;
    return acc;
  },
  {} as Record<CategoryId, string>
);

export const TIMEZONE_OPTIONS = [
  { value: "", label: "Local Time" },
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "New York (EST/EDT)" },
  { value: "America/Los_Angeles", label: "Los Angeles (PST/PDT)" },
  { value: "Europe/London", label: "London (GMT/BST)" },
  { value: "Europe/Paris", label: "Paris (CET/CEST)" },
  { value: "Asia/Dubai", label: "Dubai (GST)" },
  { value: "Asia/Dhaka", label: "Dhaka (BST)" },
  { value: "Asia/Tokyo", label: "Tokyo (JST)" },
  { value: "Australia/Sydney", label: "Sydney (AEST/AEDT)" },
];
