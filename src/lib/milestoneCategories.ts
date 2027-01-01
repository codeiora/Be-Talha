// Milestone categories the user can rename, recolour, add and remove.
// Saved in one localStorage key (part of Backup / Restore). Until the user changes anything,
// the built-in six are used as before. Removing a category never touches saved tasks or goals:
// items that use it keep its name and colour, it just stops being offered for new items.

import { useEffect, useState } from "react";
import { readJSON, writeJSON, announceDataChange, peekJSON, isObject, DATA_CHANGED_EVENT } from "@/lib/safeStorage";
import type { BuiltInCategory, CategoryMeta, GoalCategory } from "@/types/milestones";

export const CATEGORIES_KEY = "be_talha_milestone_categories_v1";

export type CategoryColor =
  | "amber" | "cyan" | "emerald" | "rose" | "orange" | "violet"
  | "sky" | "lime" | "fuchsia" | "teal" | "indigo" | "slate";

/** Full class names are written out so Tailwind keeps them. light/hex/dark/ring are used by the planets and stars. */
export const CATEGORY_COLORS: Record<
  CategoryColor,
  { label: string; text: string; bg: string; border: string; dot: string; hex: string; light: string; dark: string; ring: string }
> = {
  amber: { label: "Amber", text: "text-amber-300", bg: "bg-amber-500/15", border: "border-amber-400/30", dot: "bg-amber-400", hex: "#f59e0b", light: "#fde68a", dark: "#78350f", ring: "#fbbf24" },
  cyan: { label: "Cyan", text: "text-cyan-300", bg: "bg-cyan-500/15", border: "border-cyan-400/30", dot: "bg-cyan-400", hex: "#22d3ee", light: "#a5f3fc", dark: "#164e63", ring: "#38bdf8" },
  emerald: { label: "Emerald", text: "text-emerald-300", bg: "bg-emerald-500/15", border: "border-emerald-400/30", dot: "bg-emerald-400", hex: "#34d399", light: "#a7f3d0", dark: "#064e3b", ring: "#34d399" },
  rose: { label: "Rose", text: "text-rose-300", bg: "bg-rose-500/15", border: "border-rose-400/30", dot: "bg-rose-400", hex: "#fb7185", light: "#fecdd3", dark: "#881337", ring: "#fb7185" },
  orange: { label: "Orange", text: "text-orange-300", bg: "bg-orange-500/15", border: "border-orange-400/30", dot: "bg-orange-400", hex: "#fb923c", light: "#fed7aa", dark: "#7c2d12", ring: "#fdba74" },
  violet: { label: "Violet", text: "text-violet-300", bg: "bg-violet-500/15", border: "border-violet-400/30", dot: "bg-violet-400", hex: "#a78bfa", light: "#ddd6fe", dark: "#4c1d95", ring: "#a78bfa" },
  sky: { label: "Sky", text: "text-sky-300", bg: "bg-sky-500/15", border: "border-sky-400/30", dot: "bg-sky-400", hex: "#38bdf8", light: "#bae6fd", dark: "#0c4a6e", ring: "#7dd3fc" },
  lime: { label: "Lime", text: "text-lime-300", bg: "bg-lime-500/15", border: "border-lime-400/30", dot: "bg-lime-400", hex: "#a3e635", light: "#d9f99d", dark: "#365314", ring: "#bef264" },
  fuchsia: { label: "Fuchsia", text: "text-fuchsia-300", bg: "bg-fuchsia-500/15", border: "border-fuchsia-400/30", dot: "bg-fuchsia-400", hex: "#e879f9", light: "#f5d0fe", dark: "#701a75", ring: "#f0abfc" },
  teal: { label: "Teal", text: "text-teal-300", bg: "bg-teal-500/15", border: "border-teal-400/30", dot: "bg-teal-400", hex: "#2dd4bf", light: "#99f6e4", dark: "#134e4a", ring: "#5eead4" },
  indigo: { label: "Indigo", text: "text-indigo-300", bg: "bg-indigo-500/15", border: "border-indigo-400/30", dot: "bg-indigo-400", hex: "#818cf8", light: "#c7d2fe", dark: "#312e81", ring: "#a5b4fc" },
  slate: { label: "Silver", text: "text-slate-300", bg: "bg-slate-400/15", border: "border-slate-300/30", dot: "bg-slate-300", hex: "#cbd5e1", light: "#e2e8f0", dark: "#334155", ring: "#e2e8f0" },
};
export const CATEGORY_COLOR_KEYS = Object.keys(CATEGORY_COLORS) as CategoryColor[];

export interface StoredCategory {
  id: GoalCategory;
  label: string;
  color: CategoryColor;
  /** removed from the pick lists; kept so old items still show its name and colour */
  deleted?: boolean;
}

interface CategoryStore {
  version: 1;
  items: StoredCategory[];
}

/** The built-in six, in pick-list order. Crucible used to repeat "Tazkiyah & Soul"; it now has its own name and colour. */
export const DEFAULT_CATEGORIES: StoredCategory[] = [
  { id: "deen", label: "Deen & Hifz", color: "amber" },
  { id: "intellect", label: "Intellect & Craft", color: "cyan" },
  { id: "body", label: "Body & Armor", color: "emerald" },
  { id: "tazkiyah", label: "Tazkiyah & Soul", color: "rose" },
  { id: "crucible", label: "Crucible & Self-Reckoning", color: "orange" },
  { id: "other", label: "Personal & Life", color: "violet" },
];
const BUILT_IN_IDS = DEFAULT_CATEGORIES.map((c) => c.id) as BuiltInCategory[];
export const isBuiltInCategory = (id: string): id is BuiltInCategory => (BUILT_IN_IDS as string[]).includes(id);

function clean(v: unknown): StoredCategory[] | null {
  if (!isObject(v) || !Array.isArray((v as { items?: unknown }).items)) return null;
  const out: StoredCategory[] = [];
  const seen = new Set<string>();
  for (const it of (v as { items: unknown[] }).items) {
    if (!isObject(it)) continue;
    const o = it as Record<string, unknown>;
    const id = typeof o.id === "string" ? o.id.trim() : "";
    const label = typeof o.label === "string" ? o.label.trim() : "";
    if (!id || !label || seen.has(id)) continue;
    seen.add(id);
    const color = (CATEGORY_COLOR_KEYS as string[]).includes(o.color as string) ? (o.color as CategoryColor) : "slate";
    out.push({ id, label, color, ...(o.deleted === true ? { deleted: true } : {}) });
  }
  // a built-in the file doesn't mention (older saves) is added back with its default look
  for (const d of DEFAULT_CATEGORIES) if (!seen.has(d.id)) out.push({ ...d });
  return out;
}

let cache: StoredCategory[] | null = null;

function load(): StoredCategory[] {
  if (typeof window === "undefined") return DEFAULT_CATEGORIES;
  const { value, status } = readJSON<unknown>(CATEGORIES_KEY, null, (v) => clean(v) !== null);
  cache = status === "ok" ? clean(value) ?? [...DEFAULT_CATEGORIES] : DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  return cache;
}

export function getCategories(): StoredCategory[] {
  return cache ?? load();
}

export function saveCategories(items: StoredCategory[]): boolean {
  cache = items.map((c) => ({ ...c }));
  const ok = writeJSON(CATEGORIES_KEY, { version: 1, items: cache } satisfies CategoryStore);
  announceDataChange(CATEGORIES_KEY);
  return ok;
}

function toMeta(c: StoredCategory): CategoryMeta {
  const col = CATEGORY_COLORS[c.color] ?? CATEGORY_COLORS.slate;
  return {
    id: c.id,
    label: c.label,
    bengaliLabel: c.label,
    color: col.text,
    bgLight: col.bg,
    borderColor: col.border,
    dotColor: col.dot,
    hex: col.hex,
    light: col.light,
    dark: col.dark,
    ring: col.ring,
    deleted: !!c.deleted,
  };
}

const UNKNOWN: StoredCategory = { id: "__unknown", label: "Uncategorised", color: "slate" };

/** Name and colours for any category id, including removed ones. */
export function categoryMeta(id: GoalCategory | undefined | null, items: StoredCategory[] = getCategories()): CategoryMeta {
  const found = items.find((c) => c.id === id);
  if (found) return toMeta(found);
  const def = DEFAULT_CATEGORIES.find((c) => c.id === id);
  return toMeta(def ?? { ...UNKNOWN, id: id || UNKNOWN.id });
}

/** Categories offered when adding or editing an item. */
export function activeCategories(items: StoredCategory[] = getCategories()): CategoryMeta[] {
  return items.filter((c) => !c.deleted).map(toMeta);
}

export function newCategoryId(): string {
  return `cat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/* ---------------- how many saved items use a category ---------------- */

const USAGE_KEYS = [
  "be_talha_milestones_today_v1",
  "be_talha_milestones_weekly_v1",
  "be_talha_milestones_monthly_v1",
  "be_talha_milestones_yearly_v1",
  "be_talha_milestones_blueprint_v1",
];

/** Counts saved sparks, sprints, orbits, pillars and routine habits that use `id`. Reads only. */
export function categoryUsage(id: GoalCategory): number {
  let n = 0;
  const walk = (v: unknown, depth: number) => {
    if (depth > 6 || !v || typeof v !== "object") return;
    if (Array.isArray(v)) {
      v.forEach((x) => walk(x, depth + 1));
      return;
    }
    const o = v as Record<string, unknown>;
    if (o.category === id && typeof o.title === "string") n++;
    Object.values(o).forEach((x) => walk(x, depth + 1));
  };
  for (const k of USAGE_KEYS) walk(peekJSON<unknown>(k), 0);
  return n;
}

/* ---------------- React ---------------- */

/** Current categories; re-renders when they are changed anywhere in the app. */
export function useMilestoneCategories() {
  const [items, setItems] = useState<StoredCategory[]>(() => (typeof window === "undefined" ? DEFAULT_CATEGORIES : getCategories()));
  useEffect(() => {
    setItems(getCategories());
    const onData = (e: Event) => {
      if ((e as CustomEvent).detail?.key === CATEGORIES_KEY) setItems([...getCategories()]);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === CATEGORIES_KEY) setItems([...load()]);
    };
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, onData);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return {
    items,
    active: activeCategories(items),
    meta: (id: GoalCategory | undefined | null) => categoryMeta(id, items),
  };
}
