import {
  GoalCategory,
  MonthlyOrbitGoal,
  MomentumWeight,
  OrbitLayer,
  WeeklySprintGoal,
} from "@/types/milestones";

// ---------- Layer / weight metadata ----------

export interface OrbitLayerMeta {
  id: OrbitLayer;
  label: string;
  bengali: string;
  category: GoalCategory; // kept in sync for older parts of the app
  text: string;
  chip: string;
  ring: string; // stroke colour for the progress ring accent
  glow: string;
  dot: string;
}

export const ORBIT_LAYERS: Record<OrbitLayer, OrbitLayerMeta> = {
  anchor: {
    id: "anchor",
    label: "Anchor",
    bengali: "Deen",
    category: "deen",
    text: "text-amber-300",
    chip: "bg-amber-500/10 text-amber-200 border-amber-400/30",
    ring: "#fbbf24",
    glow: "rgba(251,191,36,0.35)",
    dot: "bg-amber-400",
  },
  horizon: {
    id: "horizon",
    label: "Horizon",
    bengali: "Discipline & Study",
    category: "intellect",
    text: "text-cyan-300",
    chip: "bg-cyan-500/10 text-cyan-200 border-cyan-400/30",
    ring: "#67e8f9",
    glow: "rgba(103,232,249,0.3)",
    dot: "bg-cyan-400",
  },
  crucible: {
    id: "crucible",
    label: "Crucible",
    bengali: "Self-Purification & Skill",
    category: "tazkiyah",
    text: "text-rose-300",
    chip: "bg-rose-500/10 text-rose-200 border-rose-400/30",
    ring: "#fda4af",
    glow: "rgba(253,164,175,0.3)",
    dot: "bg-rose-400",
  },
};

export const WEIGHT_META: Record<MomentumWeight, { label: string; bengali: string; factor: number }> = {
  light: { label: "Light", bengali: "Light", factor: 1 },
  medium: { label: "Medium", bengali: "Medium", factor: 2 },
  heavy: { label: "Heavy", bengali: "Heavy", factor: 3 },
};

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const MONTH_NAMES_BN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// Orbits not touched for this long (and not finished) are flagged as stalled
export const STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

// ---------- Small helpers ----------

const BN_DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]; // UI is English now: plain digits
export function toBn(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

export function relativeTimeBn(ts?: number): string {
  if (!ts) return "Not updated yet";
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "Updated just now";
  if (min < 60) return `Updated ${toBn(min)} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `Updated ${toBn(hr)} h ago`;
  const day = Math.floor(hr / 24);
  return `Updated ${toBn(day)} days ago`;
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
}

export function monthIndex(month: number, year: number): number {
  return year * 12 + month;
}

export function daysInMonth(month: number, year: number): number {
  return new Date(year, month + 1, 0).getDate();
}

// ---------- Migration ----------

function layerFromCategory(c: GoalCategory): OrbitLayer {
  if (c === "deen") return "anchor";
  if (c === "intellect") return "horizon";
  return "crucible";
}

/** Brings any saved monthly goal (old read-only format or new) to the v2 shape. Idempotent. */
export function normalizeOrbit(g: MonthlyOrbitGoal): MonthlyOrbitGoal {
  // an unknown layer name falls back to one taken from the category, so a bad value never breaks the page
  const layer = g.layer && g.layer in ORBIT_LAYERS ? g.layer : layerFromCategory(g.category);
  let measure = g.measure;
  let target = g.target;
  let current = g.current;
  let unit = g.unit;
  if (!measure) {
    // Old goals only had a hand-set %, so keep that number as a 0-100 counter.
    measure = "count";
    target = 100;
    current = Math.max(0, Math.min(100, Math.round(g.progress || 0)));
    unit = "%";
  }
  return {
    ...g,
    layer,
    category: ORBIT_LAYERS[layer].category,
    measure,
    target: measure === "count" ? Math.max(1, target ?? 1) : target,
    current: measure === "count" ? Math.max(0, current ?? 0) : current,
    unit,
    steps: g.steps ?? [],
    weight: g.weight ?? "medium",
    updatedAt: g.updatedAt ?? g.createdAt,
  };
}

// ---------- Progress ----------

export function linkedSprintsFor(orbitId: string, sprints: WeeklySprintGoal[]): WeeklySprintGoal[] {
  return sprints.filter((s) => s.linkedMonthlyGoalId === orbitId);
}

export interface OrbitProgress {
  done: number;
  total: number;
  ratio: number; // 0..1
  percent: number; // 0..100 rounded
  linkedDone: number;
  linkedTotal: number;
}

/**
 * Progress is always computed, never typed by hand.
 * - count: (manual count + finished linked sprints) / (target + linked sprints)
 *   Each linked sprint adds one to the goal as well as to the count, so a card never shows 5/4.
 * - checklist: (ticked steps + finished linked sprints) / (steps + linked sprints)
 * - a month that has been reviewed keeps the result it had at review time
 */
export function computeOrbitProgress(g: MonthlyOrbitGoal, sprints: WeeklySprintGoal[]): OrbitProgress {
  if (g.reviewStatus && g.frozen) {
    const f = g.frozen;
    const ratio = f.total > 0 ? Math.min(1, f.done / f.total) : 0;
    return { done: f.done, total: f.total, ratio, percent: f.percent, linkedDone: f.linkedDone ?? 0, linkedTotal: f.linkedTotal ?? 0 };
  }
  const linked = linkedSprintsFor(g.id, sprints);
  const linkedDone = linked.filter((s) => s.completed).length;
  let done = 0;
  let total = 1;
  if (g.measure === "checklist") {
    const steps = g.steps ?? [];
    done = steps.filter((s) => s.done).length + linkedDone;
    total = steps.length + linked.length;
  } else {
    done = (g.current ?? 0) + linkedDone;
    total = (g.target ?? 1) + linked.length;
  }
  const ratio = total > 0 ? Math.min(1, done / total) : 0;
  return {
    done,
    total,
    ratio,
    percent: Math.round(ratio * 100),
    linkedDone,
    linkedTotal: linked.length,
  };
}

/** Snapshot of an orbit's result, stored when its month is reviewed so later sprint ticks don't change it. */
export function freezeOrbit(g: MonthlyOrbitGoal, sprints: WeeklySprintGoal[]): MonthlyOrbitGoal {
  const p = computeOrbitProgress({ ...g, reviewStatus: undefined, frozen: undefined }, sprints);
  return {
    ...g,
    frozen: { done: p.done, total: p.total, percent: p.percent, linkedDone: p.linkedDone, linkedTotal: p.linkedTotal },
    progress: p.percent,
    completed: p.ratio >= 1,
  };
}

/** Weighted (by Momentum Weight) overall progress of a set of orbits, 0..1 */
export function overallProgress(orbits: MonthlyOrbitGoal[], sprints: WeeklySprintGoal[]): number {
  let sum = 0;
  let weights = 0;
  orbits.forEach((o) => {
    const f = WEIGHT_META[o.weight ?? "medium"].factor;
    sum += computeOrbitProgress(o, sprints).ratio * f;
    weights += f;
  });
  return weights > 0 ? sum / weights : 0;
}

/** Fraction of the given month that has passed, 0..1 */
export function monthElapsed(month: number, year: number, now = new Date()): number {
  const start = new Date(year, month, 1).getTime();
  const end = new Date(year, month + 1, 1).getTime();
  return Math.max(0, Math.min(1, (now.getTime() - start) / (end - start)));
}

/** Writes the derived %/completed back onto the goal so other tabs stay accurate. */
export function withDerived(g: MonthlyOrbitGoal, sprints: WeeklySprintGoal[]): MonthlyOrbitGoal {
  const p = computeOrbitProgress(g, sprints);
  return { ...g, progress: p.percent, completed: p.ratio >= 1 };
}
