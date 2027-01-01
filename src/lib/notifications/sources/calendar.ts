// Calendar → notifications: each event's chosen reminders.
import { peekJSON, isArray } from "@/lib/safeStorage";
import { CALENDAR_EVENTS_KEY, CalendarEvent, occurrencesBetween, keyOf, addDays, startTs } from "@/lib/calendar/events";
import type { AlertCandidate, NotificationSource } from "../types";

const MIN = 60 * 1000;

function reminderTitle(m: number): string {
  if (m === 0) return "Starting now";
  if (m === 10) return "Starts in 10 minutes";
  if (m === 60) return "Starts in 1 hour";
  if (m === 1440) return "Starts tomorrow";
  return `Starts in ${m} minutes`;
}

export const calendarSource: NotificationSource = {
  id: "calendar",
  label: "Calendar",
  tone: "text-sky-200 bg-sky-500/15 border-sky-400/40",
  icon: "CalendarDays",
  kinds: [
    {
      id: "calendar.reminder",
      label: "Event reminders",
      description: "The reminders you pick on each calendar event.",
      defaultOn: true,
    },
  ],
  collect: ({ now }) => {
    const events = peekJSON<CalendarEvent[]>(CALENDAR_EVENTS_KEY, isArray) ?? [];
    if (!events.length) return [];
    const today = keyOf(new Date(now));
    const out: AlertCandidate[] = [];
    // 1-day reminders look one day ahead; anything older than yesterday is long past
    for (const o of occurrencesBetween(events, addDays(today, -1), addDays(today, 2))) {
      const start = startTs(o);
      for (const m of o.reminders ?? []) {
        out.push({
          key: `cal:${o.eventId}:${o.seriesDate}:${m}`,
          kind: "calendar.reminder",
          fireAt: start - m * MIN,
          title: reminderTitle(m),
          body: o.title,
          bodyIsUser: true,
          href: `/calendar?date=${o.date}`,
          expiresAt: start + 2 * 60 * MIN,
        });
      }
    }
    return out;
  },
};
