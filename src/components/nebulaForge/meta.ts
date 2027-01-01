import { BookOpen, Briefcase, Moon, HeartPulse, Feather, Target, Compass, Flame, type LucideIcon } from "lucide-react";
import type { EnergyTag, ForgeColor, ForgeIcon, ForgeKind, FrictionKind, RootCause, StepStatus, ThenMatch } from "@/types/nebulaForge";

export const KIND_META: Record<ForgeKind, { label: string; icon: ForgeIcon }> = {
  study: { label: "Study", icon: "book" },
  business: { label: "Business", icon: "briefcase" },
  deen: { label: "Deen", icon: "moon" },
  health: { label: "Health", icon: "heart" },
  custom: { label: "Your own", icon: "feather" },
};
export const KINDS: ForgeKind[] = ["study", "business", "deen", "health", "custom"];

export const ICONS: Record<ForgeIcon, LucideIcon> = {
  book: BookOpen,
  briefcase: Briefcase,
  moon: Moon,
  heart: HeartPulse,
  feather: Feather,
  target: Target,
  compass: Compass,
  flame: Flame,
};
export const ICON_KEYS = Object.keys(ICONS) as ForgeIcon[];

/** class names are written out in full so Tailwind keeps them */
export const COLOR_META: Record<
  ForgeColor,
  { label: string; hex: string; text: string; soft: string; border: string; dot: string }
> = {
  amber: { label: "Forge gold", hex: "#f5b544", text: "text-amber-200", soft: "bg-amber-400/10", border: "border-amber-300/30", dot: "bg-amber-300" },
  rose: { label: "Ember rose", hex: "#f08fa4", text: "text-rose-200", soft: "bg-rose-400/10", border: "border-rose-300/30", dot: "bg-rose-300" },
  violet: { label: "Nebula violet", hex: "#b59cf5", text: "text-violet-200", soft: "bg-violet-400/10", border: "border-violet-300/30", dot: "bg-violet-300" },
  sky: { label: "Dawn blue", hex: "#7cc4f0", text: "text-sky-200", soft: "bg-sky-400/10", border: "border-sky-300/30", dot: "bg-sky-300" },
  emerald: { label: "Oasis green", hex: "#6fd3a8", text: "text-emerald-200", soft: "bg-emerald-400/10", border: "border-emerald-300/30", dot: "bg-emerald-300" },
  slate: { label: "Moon silver", hex: "#c3cad6", text: "text-slate-200", soft: "bg-slate-300/10", border: "border-slate-300/30", dot: "bg-slate-300" },
};
export const COLOR_KEYS = Object.keys(COLOR_META) as ForgeColor[];

export const STATUS_META: Record<StepStatus, { label: string }> = {
  todo: { label: "To do" },
  doing: { label: "In progress" },
  done: { label: "Done" },
};

export const ENERGY_META: Record<EnergyTag, { label: string; hint: string; cls: string }> = {
  deep: { label: "Deep", hint: "Needs full focus", cls: "text-indigo-200 border-indigo-300/30 bg-indigo-400/10" },
  light: { label: "Light", hint: "Easy to fit in", cls: "text-teal-200 border-teal-300/30 bg-teal-400/10" },
  review: { label: "Review", hint: "Going over what's done", cls: "text-amber-200 border-amber-300/30 bg-amber-400/10" },
};
export const ENERGY_KEYS: EnergyTag[] = ["deep", "light", "review"];

export const SECTORS = [
  { key: "what", label: "What", hint: "What exactly will be made or reached" },
  { key: "why", label: "Why", hint: "Why this matters to you" },
  { key: "how", label: "How", hint: "The way you will go about it" },
  { key: "then", label: "Then?", hint: "What will be different once it's done" },
] as const;

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];


export const FRICTION_META: Record<FrictionKind, { label: string }> = {
  time: { label: "Short of time" },
  focus: { label: "Short of focus" },
  resource: { label: "Short of resources" },
};
export const FRICTION_KEYS: FrictionKind[] = ["time", "focus", "resource"];

export const ROOT_META: Record<RootCause, { label: string; hint: string }> = {
  time_drift: { label: "Time Drift", hint: "The days slipped by" },
  scope_creep: { label: "Scope Creep", hint: "The goal kept growing" },
  energy_dip: { label: "Energy Dip", hint: "Strength or will ran low" },
  external_delay: { label: "External Delay", hint: "Held up by something outside" },
};
export const ROOT_KEYS: RootCause[] = ["time_drift", "scope_creep", "energy_dip", "external_delay"];

export const THEN_META: Record<ThenMatch, { label: string }> = {
  fully: { label: "Fully" },
  mostly: { label: "Mostly" },
  partly: { label: "Partly" },
  not_yet: { label: "Not yet" },
};
export const THEN_KEYS: ThenMatch[] = ["fully", "mostly", "partly", "not_yet"];
