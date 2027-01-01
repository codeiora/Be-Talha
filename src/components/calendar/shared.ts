// Small display helpers for the calendar. Text is written in English; in বাংলা mode the app's
// translator turns month names, weekdays and digits into Bengali.
import { CalendarEvent, Occurrence, parseKey, addDays, keyOf, Recurrence } from "@/lib/calendar/events";
import type { OverlayMarker } from "@/lib/calendar/overlays";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export type CalView = "month" | "week" | "day";

/** "9:00 AM" from "09:00" */
export function clock(hm: string): string {
  const [h, m] = hm.split(":").map(Number);
  const ap = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m || 0).padStart(2, "0")} ${ap}`;
}

export function hourLabel(h: number): string {
  const ap = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${ap}`;
}

/** "Fri, Jan 1, 2027" */
export function longDate(k: string): string {
  const d = parseKey(k);
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
}

export function weekStart(k: string): string {
  const d = parseKey(k);
  return addDays(k, -d.getDay());
}

/** The 42 days (6 weeks) shown for a month */
export function monthGrid(k: string): string[] {
  const d = parseKey(k);
  const first = keyOf(new Date(d.getFullYear(), d.getMonth(), 1));
  const start = weekStart(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function rangeTitle(view: CalView, k: string): string {
  const d = parseKey(k);
  if (view === "month") return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  if (view === "day") return longDate(k);
  const a = parseKey(weekStart(k));
  const b = parseKey(addDays(weekStart(k), 6));
  if (a.getMonth() === b.getMonth()) return `${MONTHS[a.getMonth()]} ${a.getDate()} – ${b.getDate()}, ${b.getFullYear()}`;
  return `${MONTHS[a.getMonth()].slice(0, 3)} ${a.getDate()} – ${MONTHS[b.getMonth()].slice(0, 3)} ${b.getDate()}, ${b.getFullYear()}`;
}

export function repeatText(r?: Recurrence): string {
  if (!r) return "Does not repeat";
  let base = r.freq === "daily" ? "Every day" : r.freq === "monthly" ? "Every month" : r.freq === "yearly" ? "Every year" : "Every week";
  if (r.freq === "weekly" && r.byWeekday?.length) base = `Every week on ${r.byWeekday.map((w) => WEEKDAYS_SHORT[w]).join(", ")}`;
  if (r.until) return `${base}, until ${longDate(r.until)}`;
  if (r.count) return `${base}, ${r.count} times`;
  return base;
}

export type Selected =
  | { type: "event"; occ: Occurrence; ev: CalendarEvent }
  | { type: "marker"; marker: OverlayMarker };
