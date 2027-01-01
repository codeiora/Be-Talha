// Calendar module: the user's own events, kept in localStorage (key is part of the JSON backup).
import { readJSON, writeJSON, isArray, announceDataChange } from "@/lib/safeStorage";

export const CALENDAR_EVENTS_KEY = "be_talha_calendar_events_v1";

export type RepeatFreq = "daily" | "weekly" | "monthly" | "yearly";

export interface Recurrence {
  freq: RepeatFreq;
  /** weekly only: 0 = Sunday … 6 = Saturday */
  byWeekday?: number[];
  /** ends on this date (inclusive) … */
  until?: string;
  /** … or after this many occurrences */
  count?: number;
}

export type EventColor = "sky" | "emerald" | "violet" | "amber" | "rose" | "slate";

export interface EventFields {
  title: string;
  date: string; // YYYY-MM-DD
  allDay: boolean;
  start: string; // HH:MM
  end: string; // HH:MM
  location?: string;
  notes?: string;
  color: EventColor;
}

export interface CalendarEvent extends EventFields {
  id: string;
  recurrence?: Recurrence;
  /** minutes before the start: 0 = at start, 10, 60, 1440 */
  reminders: number[];
  /** occurrences removed with "only this one" (by their original date) */
  exceptions?: string[];
  /** occurrences changed with "only this one" (by their original date) */
  overrides?: Record<string, Partial<EventFields>>;
  createdAt: number;
  updatedAt: number;
}

export interface Occurrence extends EventFields {
  eventId: string;
  /** the date this occurrence has in the series, before any "only this one" move */
  seriesDate: string;
  recurring: boolean;
  reminders: number[];
}

export const EVENT_COLORS: Record<EventColor, { label: string; chip: string; dot: string; block: string }> = {
  sky: { label: "Personal", chip: "bg-sky-500/20 text-sky-100 border-sky-400/40", dot: "bg-sky-400", block: "bg-sky-900 border-sky-400/70 text-sky-50" },
  emerald: { label: "Deen", chip: "bg-emerald-500/20 text-emerald-100 border-emerald-400/40", dot: "bg-emerald-400", block: "bg-emerald-900 border-emerald-400/70 text-emerald-50" },
  violet: { label: "Study", chip: "bg-violet-500/20 text-violet-100 border-violet-400/40", dot: "bg-violet-400", block: "bg-violet-900 border-violet-400/70 text-violet-50" },
  amber: { label: "Work", chip: "bg-amber-500/20 text-amber-100 border-amber-400/40", dot: "bg-amber-400", block: "bg-amber-900 border-amber-400/70 text-amber-50" },
  rose: { label: "Family", chip: "bg-rose-500/20 text-rose-100 border-rose-400/40", dot: "bg-rose-400", block: "bg-rose-900 border-rose-400/70 text-rose-50" },
  slate: { label: "Other", chip: "bg-slate-500/25 text-slate-100 border-slate-400/40", dot: "bg-slate-300", block: "bg-slate-700 border-slate-400/70 text-slate-50" },
};

export const REMINDER_OPTIONS: { minutes: number; label: string }[] = [
  { minutes: 0, label: "At start time" },
  { minutes: 10, label: "10 minutes before" },
  { minutes: 60, label: "1 hour before" },
  { minutes: 1440, label: "1 day before" },
];

/* ---------------- dates ---------------- */

export const pad = (n: number) => String(n).padStart(2, "0");
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parseKey(k: string): Date {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function addDays(k: string, n: number): string {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return keyOf(d);
}
export const minutesOf = (hm: string) => {
  const [h, m] = (hm || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
/** start of an occurrence as a timestamp (all-day events start at 00:00) */
export function startTs(o: { date: string; allDay: boolean; start: string }): number {
  const d = parseKey(o.date);
  if (!o.allDay) {
    const m = minutesOf(o.start);
    d.setHours(Math.floor(m / 60), m % 60, 0, 0);
  }
  return d.getTime();
}

/* ---------------- storage ---------------- */

const validEvent = (e: unknown) => {
  const x = e as CalendarEvent;
  return !!x && typeof x.id === "string" && typeof x.title === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.date);
};

export function loadEvents(): CalendarEvent[] {
  if (typeof window === "undefined") return [];
  const r = readJSON<CalendarEvent[]>(CALENDAR_EVENTS_KEY, [], isArray);
  return r.value.filter(validEvent).map((e) => ({ ...e, reminders: Array.isArray(e.reminders) ? e.reminders : [] }));
}

export function saveEvents(list: CalendarEvent[]): boolean {
  const ok = writeJSON(CALENDAR_EVENTS_KEY, list);
  announceDataChange(CALENDAR_EVENTS_KEY);
  return ok;
}

export function newEventId() {
  return `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/* ---------------- recurrence ---------------- */

function daysInMonth(y: number, m: number) {
  return new Date(y, m + 1, 0).getDate();
}

/** Dates of a series (its original dates), from its first date up to `toKey`. */
export function seriesDates(ev: CalendarEvent, toKey: string, limit = 3000): string[] {
  const r = ev.recurrence;
  if (!r) return ev.date <= toKey ? [ev.date] : [];
  const out: string[] = [];
  const stopAt = r.until && r.until < toKey ? r.until : toKey;
  const push = (k: string) => {
    if (k < ev.date || k > stopAt) return false;
    if (r.count && out.length >= r.count) return true;
    out.push(k);
    return false;
  };
  const first = parseKey(ev.date);
  let guard = 0;
  if (r.freq === "daily") {
    for (let k = ev.date; k <= stopAt && guard++ < limit; k = addDays(k, 1)) if (push(k)) break;
  } else if (r.freq === "weekly") {
    const days = r.byWeekday && r.byWeekday.length ? [...r.byWeekday].sort() : [first.getDay()];
    // start of the week (Sunday) containing the first date
    let weekStart = addDays(ev.date, -first.getDay());
    outer: while (weekStart <= stopAt && guard++ < limit) {
      for (const wd of days) {
        const k = addDays(weekStart, wd);
        if (k < ev.date) continue;
        if (k > stopAt) break outer;
        if (push(k)) break outer;
      }
      weekStart = addDays(weekStart, 7);
    }
  } else if (r.freq === "monthly") {
    const day = first.getDate();
    for (let i = 0; guard++ < limit; i++) {
      const y = first.getFullYear() + Math.floor((first.getMonth() + i) / 12);
      const m = (first.getMonth() + i) % 12;
      const k0 = `${y}-${pad(m + 1)}-01`;
      if (k0 > stopAt) break;
      if (day > daysInMonth(y, m)) continue; // e.g. the 31st skips shorter months
      if (push(`${y}-${pad(m + 1)}-${pad(day)}`)) break;
    }
  } else {
    const m = first.getMonth();
    const day = first.getDate();
    for (let y = first.getFullYear(); guard++ < limit; y++) {
      if (`${y}-01-01` > stopAt) break;
      if (day > daysInMonth(y, m)) continue; // Feb 29 only in leap years
      if (push(`${y}-${pad(m + 1)}-${pad(day)}`)) break;
    }
  }
  return out;
}

/** Every occurrence whose (possibly moved) date falls within [fromKey, toKey]. */
export function occurrencesBetween(events: CalendarEvent[], fromKey: string, toKey: string): Occurrence[] {
  const out: Occurrence[] = [];
  // a moved occurrence may come from a date a little outside the range
  const lookAhead = addDays(toKey, 62);
  for (const ev of events) {
    for (const sd of seriesDates(ev, lookAhead)) {
      if (ev.exceptions?.includes(sd)) continue;
      const ov = ev.overrides?.[sd] ?? {};
      const occ: Occurrence = {
        eventId: ev.id,
        seriesDate: sd,
        recurring: !!ev.recurrence,
        reminders: ev.reminders,
        title: ov.title ?? ev.title,
        date: ov.date ?? sd,
        allDay: ov.allDay ?? ev.allDay,
        start: ov.start ?? ev.start,
        end: ov.end ?? ev.end,
        location: ov.location ?? ev.location,
        notes: ov.notes ?? ev.notes,
        color: ov.color ?? ev.color,
      };
      if (occ.date >= fromKey && occ.date <= toKey) out.push(occ);
    }
  }
  return out.sort((a, b) => Number(b.allDay) - Number(a.allDay) || startTs(a) - startTs(b));
}

/* ---------------- changes ---------------- */

/** Change one occurrence only ("only this one") */
export function overrideOccurrence(ev: CalendarEvent, seriesDate: string, fields: Partial<EventFields>): CalendarEvent {
  return { ...ev, overrides: { ...(ev.overrides ?? {}), [seriesDate]: { ...(ev.overrides?.[seriesDate] ?? {}), ...fields } }, updatedAt: Date.now() };
}

/** Remove one occurrence only ("only this one") */
export function skipOccurrence(ev: CalendarEvent, seriesDate: string): CalendarEvent {
  const overrides = { ...(ev.overrides ?? {}) };
  delete overrides[seriesDate];
  return { ...ev, exceptions: Array.from(new Set([...(ev.exceptions ?? []), seriesDate])), overrides, updatedAt: Date.now() };
}

/* ---------------- week/day layout: events at the same time sit side by side ---------------- */

export interface Placed<T> {
  item: T;
  top: number; // minutes from midnight
  height: number; // minutes
  col: number;
  cols: number;
}

export function layoutDay<T extends { start: string; end: string }>(items: T[], minHeight = 20): Placed<T>[] {
  const spans = items
    .map((item) => {
      const a = minutesOf(item.start);
      let b = minutesOf(item.end);
      if (b <= a) b = Math.min(24 * 60, a + 30);
      return { item, a, b: Math.max(b, a + minHeight) };
    })
    .sort((x, y) => x.a - y.a || y.b - x.b);
  const placed: Placed<T>[] = [];
  let group: { item: T; a: number; b: number; col: number }[] = [];
  let groupEnd = -1;
  const flush = () => {
    const cols = Math.max(1, ...group.map((g) => g.col + 1));
    group.forEach((g) => placed.push({ item: g.item, top: g.a, height: g.b - g.a, col: g.col, cols }));
    group = [];
  };
  for (const s of spans) {
    if (group.length && s.a >= groupEnd) {
      flush();
      groupEnd = -1;
    }
    // first column whose last item has ended
    let col = 0;
    while (group.some((g) => g.col === col && g.b > s.a)) col++;
    group.push({ ...s, col });
    groupEnd = Math.max(groupEnd, s.b);
  }
  if (group.length) flush();
  return placed;
}
