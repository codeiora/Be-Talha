// Crucible Link: sends a finished goal's debrief to The Inner Crucible as one reflection.
// Only adds an entry; never changes or removes the Crucible's own entries.
import { readJSON, writeJSON, announceDataChange, isArray } from "@/lib/safeStorage";
import type { ForgeGoal } from "@/types/nebulaForge";

export const CRUCIBLE_KEY = "be_talha_crucible_reflections_v1";

interface ReflectionEntry {
  id: string;
  text: string;
  date: string;
  timestamp: number;
}

/** Labels come in already translated by the caller, so the entry reads in the language in use. */
export function sendToCrucible(goal: ForgeGoal, labels: { from: string; rootCause: string | null; friction: string; rule: string }): boolean {
  const r = readJSON<ReflectionEntry[]>(CRUCIBLE_KEY, [], isArray);
  if (r.status === "corrupt") return false; // never write over unreadable data
  const d = goal.debrief;
  const lines = [`${labels.from}: ${goal.name}`];
  if (labels.rootCause) lines.push(labels.rootCause);
  if (d?.friction.length) lines.push(`${labels.friction}: ${d.friction.map((f) => f.text).join("; ")}`);
  if (d?.nextRunRule.trim()) lines.push(`${labels.rule}: ${d.nextRunRule.trim()}`);
  const now = new Date();
  const entry: ReflectionEntry = {
    id: `reflection-${now.getTime()}`,
    text: lines.join("\n"),
    date: now.toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" }),
    timestamp: now.getTime(),
  };
  const ok = writeJSON(CRUCIBLE_KEY, [entry, ...r.value]);
  if (ok) announceDataChange(CRUCIBLE_KEY);
  return ok;
}
