// Read-only markers that other modules put on the calendar. They can't be changed from the calendar;
// clicking one opens its own module. Reads never write or quarantine anything (peekJSON).
import { peekJSON, isArray, isObject } from "@/lib/safeStorage";
import { getDayTimesForDate, loadPrayerSettings } from "@/lib/prayerTimes";
import { SABQI_DAYS } from "@/lib/hifzStorage";
import { getSurahMeta } from "@/lib/quranData";
import { MILESTONES_STORAGE_KEY_MONTHLY, MILESTONES_STORAGE_KEY_WEEKLY } from "@/lib/milestoneData";
import type { MonthlyOrbitGoal, WeeklySprintGoal } from "@/types/milestones";
import type { SabqiItem, HifzSurahProgress } from "@/types/hifz";
import { addDays, keyOf, pad, parseKey } from "./events";

export type OverlayKind = "prayer" | "hifz" | "orbit" | "sprint";

export interface OverlayMarker {
  id: string;
  kind: OverlayKind;
  date: string;
  /** timed markers (prayers); others are all-day */
  time?: string;
  /** the marker's label, e.g. "Sabqi ends" (app text, translated) */
  title: string;
  /** what it is about: a surah name (translated) or the user's own title (never translated) */
  subject?: string;
  subjectIsUser?: boolean;
  /** extra detail such as an ayah range */
  extra?: string;
  href: string;
}

export const OVERLAY_META: Record<OverlayKind, { label: string; chip: string; dot: string }> = {
  prayer: { label: "Prayer times", chip: "bg-teal-500/15 text-teal-200 border-teal-400/40", dot: "bg-teal-300" },
  hifz: { label: "Hifz due dates", chip: "bg-yellow-500/15 text-yellow-200 border-yellow-400/40", dot: "bg-yellow-300" },
  orbit: { label: "Orbit end dates", chip: "bg-fuchsia-500/15 text-fuchsia-200 border-fuchsia-400/40", dot: "bg-fuchsia-300" },
  sprint: { label: "Sprint days", chip: "bg-indigo-500/15 text-indigo-200 border-indigo-400/40", dot: "bg-indigo-300" },
};

const DAY_MS = 24 * 60 * 60 * 1000;
const PRAYERS: { key: "fajr" | "dhuhr" | "asr" | "maghrib" | "isha"; name: string }[] = [
  { key: "fajr", name: "Fajr" },
  { key: "dhuhr", name: "Dhuhr" },
  { key: "asr", name: "Asr" },
  { key: "maghrib", name: "Maghrib" },
  { key: "isha", name: "Isha" },
];

/** Monday of ISO week `week` in `year` */
function isoWeekMonday(year: number, week: number): Date {
  const jan4 = new Date(year, 0, 4);
  const monday = new Date(jan4);
  monday.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7) + (week - 1) * 7);
  return monday;
}

function surahName(n: number) {
  return getSurahMeta(n)?.nameEnglish ?? `Surah ${n}`;
}

export function overlaysBetween(fromKey: string, toKey: string, kinds: Set<OverlayKind>): OverlayMarker[] {
  if (typeof window === "undefined") return [];
  const out: OverlayMarker[] = [];

  if (kinds.has("prayer")) {
    const s = loadPrayerSettings();
    for (let k = fromKey; k <= toKey; k = addDays(k, 1)) {
      const d = parseKey(k);
      const t = getDayTimesForDate(s, d.getFullYear(), d.getMonth() + 1, d.getDate());
      for (const p of PRAYERS) {
        const at = t[p.key];
        // the device clock's hour and minute of the prayer
        out.push({ id: `pr-${k}-${p.key}`, kind: "prayer", date: k, time: `${pad(at.getHours())}:${pad(at.getMinutes())}`, title: p.name, href: "/waqt" });
      }
    }
  }

  if (kinds.has("hifz")) {
    const sabqi = peekJSON<SabqiItem[]>("be_talha_hifz_sabqi_items_v1", isArray) ?? [];
    sabqi.forEach((it) => {
      const k = keyOf(new Date((it.completedAt || 0) + SABQI_DAYS * DAY_MS));
      if (k >= fromKey && k <= toKey)
        out.push({ id: `sq-${it.id}`, kind: "hifz", date: k, title: "Sabqi ends", subject: surahName(it.surahNumber), extra: `${it.ayahStart}–${it.ayahEnd}`, href: "/hifz/sabqi" });
    });
    const progress = peekJSON<HifzSurahProgress[]>("be_talha_hifz_progress_v1", isArray) ?? [];
    progress.forEach((p) => {
      if (!p.memorizedAyahs?.length || !p.lastRevisedAt) return;
      // Amukhta revision is due when a star starts dimming (8 days after its last revision)
      const k = keyOf(new Date(p.lastRevisedAt + 8 * DAY_MS));
      if (k >= fromKey && k <= toKey)
        out.push({ id: `am-${p.surahNumber}`, kind: "hifz", date: k, title: "Amukhta due", subject: surahName(p.surahNumber), href: "/hifz/amukhta" });
    });
  }

  if (kinds.has("orbit")) {
    const orbits = peekJSON<MonthlyOrbitGoal[]>(MILESTONES_STORAGE_KEY_MONTHLY, isArray) ?? [];
    orbits.forEach((o) => {
      if (o.reviewStatus || typeof o.month !== "number" || typeof o.year !== "number") return;
      const k = keyOf(new Date(o.year, o.month + 1, 0));
      if (k >= fromKey && k <= toKey) out.push({ id: `or-${o.id}`, kind: "orbit", date: k, title: "Orbit ends", subject: o.title, subjectIsUser: true, href: "/milestones?section=monthly" });
    });
  }

  if (kinds.has("sprint")) {
    const sprints = peekJSON<WeeklySprintGoal[]>(MILESTONES_STORAGE_KEY_WEEKLY, isArray) ?? [];
    sprints.forEach((w) => {
      if (!isObject(w)) return;
      let k = w.dueDate && /^\d{4}-\d{2}-\d{2}/.test(w.dueDate) ? w.dueDate.slice(0, 10) : "";
      // no due date: the sprint shows on the last day (Sunday) of its week
      if (!k && w.weekNumber && w.year) k = keyOf(new Date(isoWeekMonday(w.year, w.weekNumber).getTime() + 6 * DAY_MS));
      if (k && k >= fromKey && k <= toKey)
        out.push({ id: `sp-${w.id}`, kind: "sprint", date: k, title: w.completed ? "Sprint done" : "Sprint", subject: w.title, subjectIsUser: true, href: "/milestones?section=weekly" });
    });
  }

  return out;
}
