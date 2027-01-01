// Nebula Forge data: one localStorage key, read and written through safeStorage
// (unreadable data is set aside, never overwritten; the key is part of Backup / Restore
// because it starts with "be_talha_"). No sample data is ever added.

import { readJSON, writeJSON, announceDataChange, isObject } from "@/lib/safeStorage";
import type {
  EnergyTag,
  ForgeDebrief,
  ForgeSeal,
  FrictionItem,
  FrictionKind,
  RootCause,
  ThenMatch,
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

const THEN_MATCHES: ThenMatch[] = ["fully", "mostly", "partly", "not_yet"];
const ROOT_CAUSES: RootCause[] = ["time_drift", "scope_creep", "energy_dip", "external_delay"];
const FRICTION_KINDS: FrictionKind[] = ["time", "focus", "resource"];

function cleanSeal(v: unknown): ForgeSeal | null {
  if (!isObject(v)) return null;
  const o = v as Record<string, unknown>;
  return { thenMatch: THEN_MATCHES.includes(o.thenMatch as ThenMatch) ? (o.thenMatch as ThenMatch) : null, changed: str(o.changed) };
}

function cleanFriction(v: unknown): FrictionItem | null {
  if (!isObject(v)) return null;
  const o = v as Record<string, unknown>;
  const text = str(o.text).trim();
  if (!text) return null;
  const t = isObject(o.tag) ? (o.tag as Record<string, unknown>) : null;
  const tag: FrictionItem["tag"] =
    t && t.type === "step" && typeof t.stepId === "string" ? { type: "step", stepId: t.stepId } : t && t.type === "checkpoint" ? { type: "checkpoint" } : null;
  return { id: str(o.id) || newForgeId("fr"), text, kind: FRICTION_KINDS.includes(o.kind as FrictionKind) ? (o.kind as FrictionKind) : "time", tag };
}

function cleanDebrief(v: unknown): ForgeDebrief | null {
  if (!isObject(v)) return null;
  const o = v as Record<string, unknown>;
  return {
    friction: Array.isArray(o.friction) ? (o.friction.map(cleanFriction).filter(Boolean) as FrictionItem[]) : [],
    rootCause: ROOT_CAUSES.includes(o.rootCause as RootCause) ? (o.rootCause as RootCause) : null,
    nextRunRule: str(o.nextRunRule),
    ...(typeof o.crucibleSentAt === "string" ? { crucibleSentAt: o.crucibleSentAt } : {}),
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
    // a goal can only stay active (or sealed) while the Ignition Gate holds
    status:
      (o.status === "active" || o.status === "completed") && str(o.why).trim() && str(o.how).trim()
        ? (o.status as "active" | "completed")
        : "draft",
    ...(typeof o.completedAt === "string" && o.status === "completed" ? { completedAt: o.completedAt } : {}),
    ...(cleanSeal(o.seal) ? { seal: cleanSeal(o.seal) as ForgeSeal } : {}),
    ...(cleanDebrief(o.debrief) ? { debrief: cleanDebrief(o.debrief) as ForgeDebrief } : {}),
    ...(typeof o.ignitedAt === "string" ? { ignitedAt: o.ignitedAt } : {}),
    ...(isObject(o.checkpointNote) && typeof (o.checkpointNote as Record<string, unknown>).text === "string"
      ? { checkpointNote: { text: str((o.checkpointNote as Record<string, unknown>).text), at: str((o.checkpointNote as Record<string, unknown>).at) } }
      : {}),
    ...(Array.isArray(o.extensions)
      ? {
          extensions: (o.extensions as unknown[])
            .filter((x): x is Record<string, unknown> => isObject(x) && isDayKey((x as Record<string, unknown>).from) && isDayKey((x as Record<string, unknown>).to))
            .map((x) => ({ from: x.from as string, to: x.to as string, at: str(x.at) })),
        }
      : {}),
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

/* ---------------- stage 2: the running screen ---------------- */

/** the timeline runs from the first day's start to the last day's end, in local time */
export function timelineBounds(g: Pick<ForgeGoal, "startDate" | "endDate">) {
  const start = parseDay(g.startDate).getTime();
  const e = parseDay(g.endDate);
  e.setDate(e.getDate() + 1);
  return { start, end: e.getTime() };
}

export interface TimelineState {
  /** ms left until the end of the last day (0 once it has passed) */
  remainingMs: number;
  /** share of the timeline already gone, 0..100 */
  elapsedPct: number;
  phase: "before" | "running" | "ended";
}

export function timelineState(g: Pick<ForgeGoal, "startDate" | "endDate">, now: number = Date.now()): TimelineState {
  const { start, end } = timelineBounds(g);
  const total = Math.max(1, end - start);
  const elapsed = Math.min(total, Math.max(0, now - start));
  return {
    remainingMs: Math.max(0, end - now),
    elapsedPct: Math.round((elapsed / total) * 100),
    phase: now < start ? "before" : now >= end ? "ended" : "running",
  };
}

export function splitMs(ms: number) {
  const s = Math.floor(ms / 1000);
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/**
 * Drift: time gone minus work done, in percentage points. A quiet note shows from DRIFT_NOTE points,
 * once at least a tenth of the timeline has passed.
 */
export const DRIFT_NOTE = 20;
export function driftGap(g: ForgeGoal, now: number = Date.now()): number | null {
  if (g.status !== "active" || !g.steps.length) return null;
  const t = timelineState(g, now);
  if (t.phase !== "running" || t.elapsedPct < 10) return null;
  return t.elapsedPct - goalProgress(g);
}

/** the Mid-Flight Note is asked for from half-way through the timeline */
export const CHECKPOINT_PCT = 50;
export function checkpointDue(g: ForgeGoal, now: number = Date.now()): boolean {
  if (g.status !== "active" || g.checkpointNote) return false;
  const t = timelineState(g, now);
  return t.elapsedPct >= CHECKPOINT_PCT;
}

/** steps of active goals whose day has passed and that aren't done */
export function overdueSteps(goals: ForgeGoal[], today: string): TodayItem[] {
  const out: TodayItem[] = [];
  for (const g of goals) {
    if (g.status !== "active") continue;
    for (const s of g.steps) if (s.date && s.date < today && s.status !== "done") out.push({ goal: g, step: s });
  }
  return out.sort((a, b) => (a.step.date as string).localeCompare(b.step.date as string));
}

/** days from the earliest unfinished past step to today (0 when nothing is behind) */
export function daysBehind(g: ForgeGoal, today: string): number {
  const late = g.steps.filter((s) => s.date && s.date < today && s.status !== "done").map((s) => s.date as string).sort();
  return late.length ? daysBetween(late[0], today) : 0;
}

/** move every unfinished dated step by `days` (done steps keep their day) */
export function shiftRemaining(g: ForgeGoal, days: number): ForgeGoal {
  if (!days) return g;
  return { ...g, steps: g.steps.map((s) => (s.date && s.status !== "done" ? { ...s, date: addDays(s.date, days) } : s)) };
}

/** the last day any unfinished step is planned for */
export function lastPlannedDay(g: ForgeGoal): string | null {
  const d = g.steps.filter((s) => s.date && s.status !== "done").map((s) => s.date as string).sort();
  return d.length ? d[d.length - 1] : null;
}

/** set a new end date, keeping a record of the change */
export function extendTimeline(g: ForgeGoal, to: string): ForgeGoal {
  if (!isDayKey(to) || to === g.endDate) return g;
  return { ...g, endDate: to, extensions: [...(g.extensions ?? []), { from: g.endDate, to, at: new Date().toISOString() }] };
}

/* ---------------- stage 3: sealing and the vault ---------------- */

/** every step is ticked (and there is at least one) */
export function allStepsDone(g: ForgeGoal): boolean {
  return g.steps.length > 0 && g.steps.every((s) => s.status === "done");
}

export interface SealStats {
  /** own time of the finished steps, in minutes */
  minutes: number;
  /** days from ignition (or the timeline's start) to the seal, counting both */
  days: number;
  /** the day the most steps were finished (ties: more minutes), or null */
  bestDay: { day: string; steps: number; minutes: number } | null;
  extended: number;
}

export function sealStats(g: ForgeGoal): SealStats {
  const done = g.steps.filter((s) => s.status === "done");
  const minutes = done.reduce((a, s) => a + (s.minutes ?? 0), 0);
  const startKey = g.ignitedAt ? dayKey(new Date(g.ignitedAt)) : g.startDate;
  const endKey = g.completedAt ? dayKey(new Date(g.completedAt)) : dayKey(new Date());
  const per: Record<string, { steps: number; minutes: number }> = {};
  for (const s of done) {
    if (!s.doneAt) continue;
    const k = dayKey(new Date(s.doneAt));
    per[k] = per[k] ?? { steps: 0, minutes: 0 };
    per[k].steps++;
    per[k].minutes += s.minutes ?? 0;
  }
  const best = Object.entries(per).sort((a, b) => b[1].steps - a[1].steps || b[1].minutes - a[1].minutes || a[0].localeCompare(b[0]))[0];
  return {
    minutes,
    days: Math.max(1, daysBetween(startKey, endKey) + 1),
    bestDay: best ? { day: best[0], ...best[1] } : null,
    extended: g.extensions?.length ?? 0,
  };
}

/** sealed goals in the order they were finished (the vault's path) */
export function vaultOrder(goals: ForgeGoal[]): ForgeGoal[] {
  return goals.filter((g) => g.status === "completed").sort((a, b) => (a.completedAt ?? "").localeCompare(b.completedAt ?? ""));
}
