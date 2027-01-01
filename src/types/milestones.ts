export type HorizonType = "today" | "weekly" | "monthly" | "yearly";

export type MilestonePanelSection =
  | "overview"
  | "daily"
  | "today_sparks"
  | "daily_notes"
  | "weekly"
  | "weekly_sprints"
  | "monthly"
  | "monthly_orbits"
  | "yearly"
  | "yearly_horizon"
  | "murakaba_review"
  | "starlight_vault"
  | "divine_constellation";

export type GoalCategory = "deen" | "intellect" | "body" | "tazkiyah" | "other" | "crucible";

export type PriorityLevel = "high" | "normal" | "low";

export interface CategoryMeta {
  id: GoalCategory;
  label: string;
  bengaliLabel: string;
  color: string;
  bgLight: string;
  borderColor: string;
  dotColor: string;
}

export const CATEGORY_MAP: Record<GoalCategory, CategoryMeta> = {
  deen: {
    id: "deen",
    label: "Deen & Hifz",
    bengaliLabel: "Deen & Hifz",
    color: "text-amber-300",
    bgLight: "bg-amber-500/15",
    borderColor: "border-amber-400/30",
    dotColor: "bg-amber-400",
  },
  intellect: {
    id: "intellect",
    label: "Intellect & Craft",
    bengaliLabel: "Intellect & Craft",
    color: "text-cyan-300",
    bgLight: "bg-cyan-500/15",
    borderColor: "border-cyan-400/30",
    dotColor: "bg-cyan-400",
  },
  body: {
    id: "body",
    label: "Body & Armor",
    bengaliLabel: "Body & Armor",
    color: "text-emerald-300",
    bgLight: "bg-emerald-500/15",
    borderColor: "border-emerald-400/30",
    dotColor: "bg-emerald-400",
  },
  tazkiyah: {
    id: "tazkiyah",
    label: "Tazkiyah & Soul",
    bengaliLabel: "Tazkiyah & Soul",
    color: "text-rose-300",
    bgLight: "bg-rose-500/15",
    borderColor: "border-rose-400/30",
    dotColor: "bg-rose-400",
  },
  crucible: {
    id: "crucible",
    label: "Tazkiyah & Soul",
    bengaliLabel: "Tazkiyah & Soul",
    color: "text-rose-300",
    bgLight: "bg-rose-500/15",
    borderColor: "border-rose-400/30",
    dotColor: "bg-rose-400",
  },
  other: {
    id: "other",
    label: "Personal & Life",
    bengaliLabel: "Personal & Life",
    color: "text-violet-300",
    bgLight: "bg-violet-500/15",
    borderColor: "border-violet-400/30",
    dotColor: "bg-violet-400",
  },
};

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TodaySparkGoal {
  id: string;
  title: string;
  category: GoalCategory;
  priority: PriorityLevel;
  points: number; // Cosmic XP
  completed: boolean;
  completedAt?: number;
  createdAt: number;
  dateKey: string; // "YYYY-MM-DD"
  linkedWeeklyGoalId?: string;
  notes?: string;
  isCarriedOver?: boolean;
  originalDateKey?: string; // first planned day; kept when carried over so lateness is still counted
  daysCarriedOver?: number; // count of rollover days for decay (3+ days triggers blackhole decay)
  subtasks?: SubTask[];
  estimatedMinutes?: number; // Estimated planned duration in minutes (e.g. 25, 45, 60)
  actualMinutes?: number;    // Tracked deep work minutes spent
}

export type StateOfHeartType = "full_moon" | "clear_sky" | "eclipse" | "nebula";

export interface ShukrParticleItem {
  id: string;
  text: string;
  createdAt: number;
}

export interface DailyNoteEntry {
  id: string;
  dateKey: string; // "YYYY-MM-DD"

  // 1. Morning Intent
  coreFocus: string; // The North Star (one main goal)
  stateOfHeart?: StateOfHeartType; // State of heart
  spiritualAnchor?: string; // Spiritual preparation & special dua

  // 2. Evening Reflection
  realityCheckStatus?: "achieved" | "partial" | "missed"; // The Reality Check
  realityCheckNotes?: string;
  theEclipse?: string; // The Eclipse (where I stumbled)
  tomorrowsOrbit?: string; // Tomorrow's Orbit (pledge)

  // 3. Divine Companions
  ayahReminder: string; // Ayah reminder
  ayahSource?: string;

  // 4. Daily Shukr & Particles
  shukr: string; // Primary Shukr note
  shukrParticles?: ShukrParticleItem[]; // Glowing Shukr particles vault

  // Legacy field for backwards compatibility
  thoughts?: string;

  updatedAt: number;
}

export interface WeeklySprintGoal {
  id: string;
  title: string;
  category: GoalCategory;
  weekNumber: number;
  year: number;
  completed: boolean;
  progress: number; // 0 to 100%
  linkedMonthlyGoalId?: string;
  createdAt: number;
  dueDate?: string;
  notes?: string;
}

// ----- Monthly Orbits (monthly targets) -----
export type OrbitLayer = "anchor" | "horizon" | "crucible";
export type OrbitMeasure = "count" | "checklist";
export type MomentumWeight = "light" | "medium" | "heavy";
// Outcome set during the month-end Eclipse Review
export type OrbitReviewStatus = "archived" | "carried" | "released";

export interface OrbitStep {
  id: string;
  title: string;
  done: boolean;
  doneAt?: number;
}

export interface MonthlyOrbitGoal {
  id: string;
  title: string;
  category: GoalCategory;
  month: number; // 0-11
  year: number;
  completed: boolean;
  progress: number; // 0 to 100% (always derived from count/steps)
  linkedYearlyGoalId?: string;
  createdAt: number;
  notes?: string;

  // v2 fields (older saved goals are migrated on load)
  layer?: OrbitLayer;
  measure?: OrbitMeasure;
  target?: number; // count measure: goal number (e.g. 4 books)
  current?: number; // count measure: manual count so far
  unit?: string; // count measure: optional label (e.g. "books", "%")
  steps?: OrbitStep[]; // checklist measure
  weight?: MomentumWeight;
  isPrimary?: boolean; // pinned as Primary Focus
  updatedAt?: number; // last real progress change
  lastPulseAt?: number; // last Gravity Link pulse from a weekly sprint
  reviewStatus?: OrbitReviewStatus;
  reviewedAt?: number;
  lesson?: string; // note written when released to the Crucible
  carriedFromId?: string; // the orbit this one was carried over from
  // Result kept from the month-end review, so a reviewed month no longer changes
  frozen?: { done: number; total: number; percent: number; linkedDone?: number; linkedTotal?: number };
}

export interface YearlyHorizonGoal {
  id: string;
  title: string;
  category: GoalCategory;
  year: number;
  vision: string;
  completed: boolean;
  progress: number; // 0 to 100%
  pillar: string;
  targetQuarter?: "Q1" | "Q2" | "Q3" | "Q4" | "All Year";
  createdAt: number;
}

export interface MurakabaEntry {
  id: string;
  dateKey: string;
  weekNumber: number;
  year: number;
  highlight: string;
  stumblingBlock: string;
  nextWeekPledge: string;
  reviewedAt: number;
}
