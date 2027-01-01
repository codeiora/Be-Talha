import { YearlyHorizonGoal, MonthlyOrbitGoal, GoalCategory, CATEGORY_MAP } from "@/types/milestones";
import { ConstellationMilestone, ConstellationConnection, WingSection } from "@/types/constellation";
import { readJSON, isArray } from "@/lib/safeStorage";
import {
  MILESTONES_STORAGE_KEY_YEARLY,
  MILESTONES_STORAGE_KEY_MONTHLY,
  DEFAULT_YEARLY_HORIZONS,
  DEFAULT_MONTHLY_ORBITS,
} from "@/lib/milestoneData";

// ---- Yearly progress -------------------------------------------------------
// A yearly goal's progress comes from the monthly orbits linked to it, when any are linked.
// Otherwise the manual value saved on the goal is used.

export interface YearlyProgressInfo {
  progress: number;
  completed: boolean;
  linkedCount: number;
}

const clampPct = (n: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)));

// An orbit carried to the next month lives on as its copy, so the original is not counted again (E9)
export function linkedOrbitsFor(goal: YearlyHorizonGoal, orbits: MonthlyOrbitGoal[]) {
  return orbits.filter(
    (o) => o.linkedYearlyGoalId === goal.id && o.reviewStatus !== "released" && o.reviewStatus !== "carried"
  );
}

export function yearlyProgress(goal: YearlyHorizonGoal, orbits: MonthlyOrbitGoal[]): YearlyProgressInfo {
  const linked = linkedOrbitsFor(goal, orbits);
  let progress = clampPct(goal.progress);
  if (linked.length > 0) {
    const sum = linked.reduce((acc, o) => acc + (o.completed ? 100 : clampPct(o.progress)), 0);
    progress = clampPct(sum / linked.length);
  }
  if (goal.completed) progress = 100;
  return { progress, completed: goal.completed || progress >= 100, linkedCount: linked.length };
}

export function overallYearlyPct(goals: YearlyHorizonGoal[], orbits: MonthlyOrbitGoal[]) {
  if (goals.length === 0) return 0;
  const sum = goals.reduce((acc, g) => acc + yearlyProgress(g, orbits).progress, 0);
  return clampPct(sum / goals.length);
}

// ---- Storage (read-only use on the Constellation page) ---------------------

// The old stand-alone constellation (before it was driven by Yearly Pillars) kept its own data under
// these keys. It is no longer shown, so it is moved once into one archive key, which the JSON backup
// still includes, and the old keys are removed (F4).
const LEGACY_CONSTELLATION_KEYS = ["be_talha_winged_constellation_v3_en", "be_talha_constellation_tasks_v3_en"];
const LEGACY_CONSTELLATION_ARCHIVE = "be_talha_legacy_constellation_archive_v1";

export function migrateLegacyConstellation(): void {
  if (typeof window === "undefined") return;
  try {
    const found: Record<string, string> = {};
    LEGACY_CONSTELLATION_KEYS.forEach((k) => {
      const v = localStorage.getItem(k);
      if (v !== null) found[k] = v;
    });
    if (Object.keys(found).length === 0) return;
    const prev = localStorage.getItem(LEGACY_CONSTELLATION_ARCHIVE);
    const merged = { ...(prev ? JSON.parse(prev) : {}), ...found, archivedAt: Date.now() };
    localStorage.setItem(LEGACY_CONSTELLATION_ARCHIVE, JSON.stringify(merged));
    // Old keys go only after the archive was written
    Object.keys(found).forEach((k) => localStorage.removeItem(k));
  } catch {
    /* leave the old keys in place if anything fails */
  }
}

export function loadYearlyAndOrbits(): { goals: YearlyHorizonGoal[]; orbits: MonthlyOrbitGoal[] } {
  migrateLegacyConstellation();
  // Each key is read on its own; an unreadable key is set aside (and the user told) and shows as empty,
  // so sample data never stands in for real data (A6)
  const y = readJSON<YearlyHorizonGoal[]>(MILESTONES_STORAGE_KEY_YEARLY, DEFAULT_YEARLY_HORIZONS, isArray);
  const m = readJSON<MonthlyOrbitGoal[]>(MILESTONES_STORAGE_KEY_MONTHLY, DEFAULT_MONTHLY_ORBITS, isArray);
  return {
    goals: y.status === "corrupt" ? [] : y.value,
    orbits: m.status === "corrupt" ? [] : m.value,
  };
}

// ---- Placement: yearly goals become stars of the winged constellation -----

export const APEX_STAR_ID = "star-apex";

export function wingForCategory(category: GoalCategory): WingSection {
  if (category === "deen" || category === "tazkiyah" || category === "crucible") return "anchor";
  if (category === "intellect") return "left-wing";
  return "right-wing"; // body, other / personal
}

const WING_LABELS: Record<WingSection, string> = {
  anchor: "The Root Foundation",
  "left-wing": "Left Wing: Mind & Intellect",
  "right-wing": "Right Wing: Body & Life",
  apex: "Beacon of Dawn",
};

const CATEGORY_COLORS: Record<GoalCategory, string> = {
  deen: "#fbbf24",
  tazkiyah: "#fb7185",
  crucible: "#fb7185",
  intellect: "#38bdf8",
  body: "#34d399",
  other: "#a78bfa",
};

// Path each wing grows along, from the body of the bird out to the wing tip
const LEFT_PATH = [
  { x: 36, y: 66 },
  { x: 31, y: 46 },
  { x: 20, y: 32 },
  { x: 8, y: 18 },
];
const RIGHT_PATH = LEFT_PATH.map((p) => ({ x: 100 - p.x, y: p.y }));

function pointsAlong(path: { x: number; y: number }[], n: number) {
  if (n <= 0) return [];
  const segLens = path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y));
  const total = segLens.reduce((a, b) => a + b, 0);
  const out: { x: number; y: number }[] = [];
  for (let k = 0; k < n; k++) {
    // spread evenly; one star sits in the middle of the wing
    const t = n === 1 ? 0.45 : k / (n - 1);
    let d = t * total;
    let i = 0;
    while (i < segLens.length - 1 && d > segLens[i]) {
      d -= segLens[i];
      i++;
    }
    const f = segLens[i] === 0 ? 0 : Math.min(1, d / segLens[i]);
    out.push({
      x: path[i].x + (path[i + 1].x - path[i].x) * f,
      y: path[i].y + (path[i + 1].y - path[i].y) * f,
    });
  }
  return out;
}

function anchorPoints(n: number) {
  // Spine from the roots (bottom) up toward the heart, below the apex
  const bottom = 84;
  const top = n > 3 ? 30 : 36;
  const out: { x: number; y: number }[] = [];
  for (let k = 0; k < n; k++) {
    const t = n === 1 ? 0.5 : k / (n - 1);
    const y = bottom - (bottom - top) * t;
    const x = n > 4 ? 50 + (k % 2 === 0 ? -4 : 4) : 50;
    out.push({ x, y });
  }
  return out;
}

export interface YearlyConstellation {
  stars: ConstellationMilestone[];
  connections: ConstellationConnection[];
  goalsCount: number;
  completedCount: number;
  overallPct: number;
}

export function buildYearlyConstellation(goals: YearlyHorizonGoal[], orbits: MonthlyOrbitGoal[]): YearlyConstellation {
  const sorted = [...goals].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const groups: Record<"anchor" | "left-wing" | "right-wing", YearlyHorizonGoal[]> = {
    anchor: [],
    "left-wing": [],
    "right-wing": [],
  };
  sorted.forEach((g) => {
    const w = wingForCategory(g.category);
    groups[w as "anchor" | "left-wing" | "right-wing"].push(g);
  });

  const toStar = (g: YearlyHorizonGoal, wing: WingSection, pos: { x: number; y: number }): ConstellationMilestone => {
    const info = yearlyProgress(g, orbits);
    const cat = CATEGORY_MAP[g.category] || CATEGORY_MAP.other;
    return {
      id: g.id,
      title: g.title,
      category: wing === "anchor" ? "roots" : wing === "left-wing" ? "intellect" : "armor",
      categoryLabel: cat.label,
      wingSection: wing,
      wingLabel: WING_LABELS[wing],
      description: g.vision,
      x: pos.x,
      y: pos.y,
      completed: info.completed,
      magnitude: wing === "anchor" ? 4 : 3,
      color: CATEGORY_COLORS[g.category] || "#38bdf8",
      targetHorizon: g.pillar || String(g.year),
      progress: info.progress,
      year: g.year,
      targetQuarter: g.targetQuarter,
    };
  };

  const anchors = groups.anchor.map((g, i, arr) => toStar(g, "anchor", anchorPoints(arr.length)[i]));
  const lefts = groups["left-wing"].map((g, i, arr) => toStar(g, "left-wing", pointsAlong(LEFT_PATH, arr.length)[i]));
  const rights = groups["right-wing"].map((g, i, arr) => toStar(g, "right-wing", pointsAlong(RIGHT_PATH, arr.length)[i]));

  const completedCount = [...anchors, ...lefts, ...rights].filter((s) => s.completed).length;
  const overallPct = overallYearlyPct(goals, orbits);

  const apex: ConstellationMilestone = {
    id: APEX_STAR_ID,
    title: "The Winged Morning Star: Radiating Singular Light",
    category: "beacon",
    categoryLabel: "Ultimate Emergence",
    wingSection: "apex",
    wingLabel: "Beacon of Dawn",
    description:
      "Transcending all limitations to spread your own unique radiance across the universe. “May you grow wings. Become the winged morning star!”",
    x: 50,
    y: 13,
    completed: goals.length > 0 && overallPct >= 100,
    magnitude: 5,
    color: "#f59e0b",
    targetHorizon: "Life's Zenith",
    progress: overallPct,
  };

  // Lines: the spine runs up through the roots to the apex; each wing grows from the spine
  const connections: ConstellationConnection[] = [];
  for (let i = 1; i < anchors.length; i++) connections.push({ fromId: anchors[i - 1].id, toId: anchors[i].id });
  const spineTop = anchors.length ? anchors[anchors.length - 1].id : null;
  const spineMid = anchors.length ? anchors[Math.min(anchors.length - 1, Math.floor((anchors.length - 1) / 2))].id : null;
  if (spineTop) connections.push({ fromId: spineTop, toId: APEX_STAR_ID });

  const linkWing = (wing: ConstellationMilestone[]) => {
    if (wing.length === 0) return;
    connections.push({ fromId: spineMid || APEX_STAR_ID, toId: wing[0].id });
    for (let i = 1; i < wing.length; i++) connections.push({ fromId: wing[i - 1].id, toId: wing[i].id });
    if (wing.length >= 3) connections.push({ fromId: APEX_STAR_ID, toId: wing[Math.floor(wing.length / 2)].id });
  };
  linkWing(lefts);
  linkWing(rights);

  return {
    stars: [...anchors, apex, ...lefts, ...rights],
    connections,
    goalsCount: goals.length,
    completedCount,
    overallPct,
  };
}
