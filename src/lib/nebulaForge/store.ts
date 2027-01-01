// Nebula Forge data: one localStorage key, read and written through safeStorage
// (unreadable data is set aside, never overwritten; the key is part of Backup / Restore
// because it starts with "be_talha_"). No sample data is ever added.

import { readJSON, writeJSON, announceDataChange, isObject } from "@/lib/safeStorage";
import type {
  EnergyTag,
  ForgeColor,
  ForgeGoal,
  ForgeIcon,
  ForgeKind,
  ForgeStep,
  ForgeStore,
  ForgeSubStep,
  StepStatus,
} from "@/types/nebulaForge";

export const FORGE_KEY = "be_talha_nebula_forge_v1";

export function newForgeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/* ---------------- dates (local calendar days, never UTC) ---------------- */

export function parseDay(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(key: string, n: number): string {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

/** whole days from a to b (b - a) */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86400000);
}

export const isDayKey = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "3 Jan 2027" (the language switch turns this into Bengali) */
export function formatDay(key: string, withYear = true): string {
  const d = parseDay(key);
  return withYear ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "Sun, 3 Jan" */
export function formatDayShort(key: string): string {
  const d = parseDay(key);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/* ---------------- minutes ---------------- */

/** 90 → "1 hr 30 min", 45 → "45 min", 120 → "2 hr" */
export function formatMinutes(total: number): string {
  const m = Math.max(0, Math.round(total));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h && r) return `${h} hr ${r} min`;
  if (h) return `${h} hr`;
  return `${r} min`;
}

/* ---------------- read / write ---------------- */

const KINDS: ForgeKind[] = ["study", "business", "deen", "health", "custom"];
const COLORS: ForgeColor[] = ["amber", "rose", "violet", "sky", "emerald", "slate"];
const ICONS: ForgeIcon[] = ["book", "briefcase", "moon", "heart", "feather", "target", "compass", "flame"];
const STATUSES: StepStatus[] = ["todo", "doing", "done"];
const ENERGIES: EnergyTag[] = ["deep", "light", "review"];

const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const posNum = (v: unknown) => (typeof v === "number" && isFinite(v) && v > 0 ? Math.round(v) : null);

function cleanSub(v: unknown): ForgeSubStep | null {
  if (!isObject(v)) return null;
  const o = v as Record<string, unknown>;
  const title = str(o.title).trim();
  if (!title) return null;
  return { id: str(o.id) || newForgeId("sub"), title, done: o.done === true };
}

function cleanStep(v: unknown): ForgeStep | null {
  if (!isObject(v)) return null;
  const o = v as Record<string, unknown>;
  const title = str(o.title).trim();
  if (!title) return null;
  return {
    id: str(o.id) || newForgeId("step"),
    title,
    note: str(o.note),
    date: isDayKey(o.date) ? o.date : null,
    status: STATUSES.includes(o.status as StepStatus) ? (o.status as StepStatus) : "todo",
    minutes: posNum(o.minutes),
    energy: ENERGIES.includes(o.energy as EnergyTag) ? (o.energy as EnergyTag) : null,
    subSteps: Array.isArray(o.subSteps) ? (o.subSteps.map(cleanSub).filter(Boolean) as ForgeSubStep[]) : [],
    ...(typeof o.doneAt === "string" ? { doneAt: o.doneAt } : {}),
  };
}

function cleanGoal(v: unknown): ForgeGoal | null {
  if (!isObject(v)) return null;
  const o = v as Record<string, unknown>;
  const name = str(o.name).trim();
  if (!name || !isDayKey(o.startDate) || !isDayKey(o.endDate)) return null;
  const now = new Date().toISOString();
  return {
    id: str(o.id) || newForgeId("goal"),
    name,
    kind: KINDS.includes(o.kind as ForgeKind) ? (o.kind as ForgeKind) : "custom",
    customKind: str(o.customKind),
    color: COLORS.includes(o.color as ForgeColor) ? (o.color as ForgeColor) : "amber",
    icon: ICONS.includes(o.icon as ForgeIcon) ? (o.icon as ForgeIcon) : "target",
    what: str(o.what),
    why: str(o.why),
    how: str(o.how),
    then: str(o.then),
    startDate: o.startDate,
    endDate: o.endDate,
    dailyMinutes: posNum(o.dailyMinutes),
    // a goal can only stay active while the Ignition Gate holds
    status: o.status === "active" && str(o.why).trim() && str(o.how).trim() ? "active" : "draft",
    ...(typeof o.ignitedAt === "string" ? { ignitedAt: o.ignitedAt } : {}),
    steps: Array.isArray(o.steps) ? (o.steps.map(cleanStep).filter(Boolean) as ForgeStep[]) : [],
    createdAt: str(o.createdAt, now),
    updatedAt: str(o.updatedAt, now),
  };
}

const validStore = (v: unknown) => isObject(v) && Array.isArray((v as Record<string, unknown>).goals);

export interface LoadResult {
  store: ForgeStore;
  status: "ok" | "missing" | "corrupt";
}

export function loadForge(): LoadResult {
  const { value, status } = readJSON<unknown>(FORGE_KEY, null, validStore);
  if (status !== "ok") return { store: { version: 1, goals: [] }, status };
  const goals = ((value as { goals: unknown[] }).goals.map(cleanGoal).filter(Boolean) as ForgeGoal[]);
  return { store: { version: 1, goals }, status };
}

export function saveForge(store: ForgeStore): boolean {
  const ok = writeJSON(FORGE_KEY, store);
  if (ok) announceDataChange(FORGE_KEY);
  return ok;
}

/* ---------------- Ignition Gate ---------------- */

export function gateOpen(g: Pick<ForgeGoal, "why" | "how">): boolean {
  return g.why.trim().length > 0 && g.how.trim().length > 0;
}

/* ---------------- progress ---------------- */

/** how much of one step is done, 0..1 (sub-steps count when the step itself isn't ticked) */
export function stepFraction(s: ForgeStep): number {
  if (s.status === "done") return 1;
  if (s.subSteps.length) return s.subSteps.filter((x) => x.done).length / s.subSteps.length;
  return 0;
}

/**
 * Goal progress in percent. When every step has its own time, longer steps weigh more;
 * otherwise every step counts the same.
 */
export function goalProgress(g: ForgeGoal): number {
  if (!g.steps.length) return 0;
  const timed = g.steps.every((s) => s.minutes);
  let sum = 0;
  let total = 0;
  for (const s of g.steps) {
    const w = timed ? (s.minutes as number) : 1;
    sum += stepFraction(s) * w;
    total += w;
  }
  return total ? Math.round((sum / total) * 100) : 0;
}

export function doneCount(g: ForgeGoal): number {
  return g.steps.filter((s) => s.status === "done").length;
}

/* ---------------- time compared with the timeline ---------------- */

export interface TimeBudget {
  totalMinutes: number;
  /** steps with no time set */
  untimed: number;
  timelineDays: number;
  /** minutes the timeline holds, when a daily time is set */
  capacityMinutes: number | null;
  /** minutes beyond the capacity (0 when within) */
  overMinutes: number;
  /** average per day across the timeline when no daily time is set */
  perDayMinutes: number;
  /** dated steps whose day is outside the timeline */
  outside: number;
  /** days where the steps of that day need more than the daily time */
  heavyDays: string[];
}

export function timeBudget(g: ForgeGoal): TimeBudget {
  const timelineDays = Math.max(1, daysBetween(g.startDate, g.endDate) + 1);
  const totalMinutes = g.steps.reduce((a, s) => a + (s.minutes ?? 0), 0);
  const untimed = g.steps.filter((s) => !s.minutes).length;
  const capacityMinutes = g.dailyMinutes ? g.dailyMinutes * timelineDays : null;
  const outside = g.steps.filter((s) => s.date && (s.date < g.startDate || s.date > g.endDate)).length;
  const perDay: Record<string, number> = {};
  for (const s of g.steps) if (s.date && s.minutes) perDay[s.date] = (perDay[s.date] ?? 0) + s.minutes;
  const heavyDays = g.dailyMinutes
    ? Object.keys(perDay).filter((d) => perDay[d] > (g.dailyMinutes as number)).sort()
    : [];
  return {
    totalMinutes,
    untimed,
    timelineDays,
    capacityMinutes,
    overMinutes: capacityMinutes !== null ? Math.max(0, totalMinutes - capacityMinutes) : 0,
    perDayMinutes: totalMinutes / timelineDays,
    outside,
    heavyDays,
  };
}

/* ---------------- dates for many steps at once ---------------- */

export type ScheduleMode = { type: "none" } | { type: "daily" } | { type: "weekdays"; days: number[] };

/** `count` dates from `from` (inclusive), one step per working day */
export function scheduleDates(from: string, count: number, mode: ScheduleMode): (string | null)[] {
  if (mode.type === "none") return Array.from({ length: count }, () => null);
  const out: string[] = [];
  let cur = from;
  const days = mode.type === "weekdays" && mode.days.length ? mode.days : [0, 1, 2, 3, 4, 5, 6];
  let guard = 0;
  while (out.length < count && guard < 5000) {
    if (days.includes(parseDay(cur).getDay())) out.push(cur);
    cur = addDays(cur, 1);
    guard++;
  }
  return out;
}

/** where a new batch of dated steps should start: the day after the last dated step, or the goal's first day */
export function nextFreeDay(g: ForgeGoal): string {
  const dated = g.steps.map((s) => s.date).filter(Boolean) as string[];
  if (!dated.length) return g.startDate;
  const last = dated.sort()[dated.length - 1];
  const next = addDays(last, 1);
  return next < g.startDate ? g.startDate : next;
}

/** one line of text → a step (extra spaces and list marks like "-", "1." are removed) */
export function linesToTitles(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim())
    .filter(Boolean);
}

export function blankStep(title: string, date: string | null = null): ForgeStep {
  return { id: newForgeId("step"), title, note: "", date, status: "todo", minutes: null, energy: null, subSteps: [] };
}

/* ---------------- today, across goals ---------------- */

export interface TodayItem {
  goal: ForgeGoal;
  step: ForgeStep;
}

/** steps planned for `day` in active goals, in each goal's own step order */
export function stepsForDay(goals: ForgeGoal[], day: string): TodayItem[] {
  const out: TodayItem[] = [];
  for (const g of goals) {
    if (g.status !== "active") continue;
    for (const s of g.steps) if (s.date === day) out.push({ goal: g, step: s });
  }
  return out;
}
