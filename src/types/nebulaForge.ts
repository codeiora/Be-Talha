// Nebula Forge: goal-based planning. A goal is split into steps, each step gets a day,
// and the goal is reached step by step. Independent of Milestones (no month boundaries).

export type ForgeKind = "study" | "business" | "deen" | "health" | "custom";
export type ForgeColor = "amber" | "rose" | "violet" | "sky" | "emerald" | "slate";
export type ForgeIcon = "book" | "briefcase" | "moon" | "heart" | "feather" | "target" | "compass" | "flame";
export type StepStatus = "todo" | "doing" | "done";
export type EnergyTag = "deep" | "light" | "review";
/** draft = Ignition Gate still closed; active = ignited (Why and How written). */
export type GoalStatus = "draft" | "active";

/** one line written at the middle of the timeline */
export interface CheckpointNote {
  text: string;
  at: string;
}

/** a change of the end date, kept so the Seal can show it */
export interface TimelineExtension {
  from: string;
  to: string;
  at: string;
}

export interface ForgeSubStep {
  id: string;
  title: string;
  done: boolean;
}

export interface ForgeStep {
  id: string;
  title: string;
  note: string;
  /** YYYY-MM-DD, or null when the step has no day yet */
  date: string | null;
  status: StepStatus;
  /** the user's own estimate, in minutes; null when not set */
  minutes: number | null;
  energy: EnergyTag | null;
  subSteps: ForgeSubStep[];
  doneAt?: string;
}

export interface ForgeGoal {
  id: string;
  name: string;
  kind: ForgeKind;
  /** the user's own label when kind is "custom" */
  customKind: string;
  color: ForgeColor;
  icon: ForgeIcon;
  what: string;
  why: string;
  how: string;
  then: string;
  /** timeline, YYYY-MM-DD, both inclusive */
  startDate: string;
  endDate: string;
  /** optional: minutes the user can give this goal on a working day (used to compare with the steps' total time) */
  dailyMinutes: number | null;
  status: GoalStatus;
  ignitedAt?: string;
  checkpointNote?: CheckpointNote;
  extensions?: TimelineExtension[];
  steps: ForgeStep[];
  createdAt: string;
  updatedAt: string;
}

export interface ForgeStore {
  version: 1;
  goals: ForgeGoal[];
}
