// Waqt → notifications: before each prayer, at its time (with a "Prayed" button), and a streak warning.
import { peekJSON, readJSON, writeJSON, isObject, announceDataChange } from "@/lib/safeStorage";
import { getDayTimesForDate, loadPrayerSettings } from "@/lib/prayerTimes";
import { STORAGE_KEY_SALAH, calculateCurrentStreak, getOrCreateRecordForDate } from "@/lib/salahStorage";
import type { DailySalahRecord, PrayerKey } from "@/types/salah";
import type { AlertCandidate, NotificationSource } from "../types";
import { atTimeOfDay } from "../center-time";

const MIN = 60 * 1000;
const PRAYERS: { key: PrayerKey; name: string }[] = [
  { key: "fajr", name: "Fajr" },
  { key: "dhuhr", name: "Dhuhr" },
  { key: "asr", name: "Asr" },
  { key: "maghrib", name: "Maghrib" },
  { key: "isha", name: "Isha" },
];
const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const waqtSource: NotificationSource = {
  id: "waqt",
  label: "Waqt & Salah",
  tone: "text-emerald-200 bg-emerald-500/15 border-emerald-400/40",
  icon: "Clock",
  kinds: [
    { id: "waqt.before", label: "Before each prayer", description: "A heads-up before the prayer time begins.", defaultOn: true, lead: { default: 15, options: [5, 10, 15, 30] } },
    { id: "waqt.start", label: "At prayer time", description: "When the prayer time begins, with a Prayed button.", defaultOn: true },
    { id: "waqt.streak", label: "Prayer streak at risk", description: "In the evening, when today's prayers aren't all marked and your streak could break.", defaultOn: true, timeOfDay: { default: "21:00" } },
  ],
  collect: ({ now, kind }) => {
    const out: AlertCandidate[] = [];
    const settings = loadPrayerSettings();
    const nowD = new Date(now);
    const today = dateKey(nowD);
    const t = getDayTimesForDate(settings, nowD.getFullYear(), nowD.getMonth() + 1, nowD.getDate());
    const lead = kind("waqt.before").lead ?? 15;
    PRAYERS.forEach((p, i) => {
      const at = t[p.key].getTime();
      const next = i < PRAYERS.length - 1 ? t[PRAYERS[i + 1].key].getTime() : t.nextFajr.getTime();
      out.push({
        key: `waqt:before:${today}:${p.key}`,
        kind: "waqt.before",
        fireAt: at - lead * MIN,
        title: `${p.name} in ${lead} minutes`,
        href: "/waqt",
        expiresAt: at,
      });
      out.push({
        key: `waqt:start:${today}:${p.key}`,
        kind: "waqt.start",
        fireAt: at,
        title: `Time for ${p.name}`,
        href: "/waqt",
        // worth showing for the first 45 minutes of the prayer time, never after the next one starts
        expiresAt: Math.min(next, at + 45 * MIN),
        action: { id: "prayed", label: "Prayed", payload: { date: today, prayer: p.key } },
      });
    });

    const streakAt = atTimeOfDay(nowD, kind("waqt.streak").time ?? "21:00");
    if (now >= streakAt) {
      const records = peekJSON<Record<string, DailySalahRecord>>(STORAGE_KEY_SALAH, isObject) ?? {};
      const rec = records[today];
      const open = PRAYERS.filter((p) => (rec?.prayers?.[p.key] ?? "unmarked") === "unmarked" && t[p.key].getTime() < now).length;
      const streak = calculateCurrentStreak(records);
      if (open > 0 && streak > 0) {
        out.push({
          key: `waqt:streak:${today}`,
          kind: "waqt.streak",
          fireAt: streakAt,
          title: `Your ${streak}-day prayer streak is at risk`,
          body: `${open} of today's prayers aren't marked yet.`,
          href: "/waqt",
          expiresAt: atTimeOfDay(nowD, "23:59"),
        });
      }
    }
    return out;
  },
  actions: {
    // "Prayed" on a prayer-time alert marks that prayer in the tracker
    prayed: (payload) => {
      const date = String(payload.date || "");
      const prayer = String(payload.prayer || "") as PrayerKey;
      if (!date || !PRAYERS.some((p) => p.key === prayer)) return false;
      const r = readJSON<Record<string, DailySalahRecord>>(STORAGE_KEY_SALAH, {}, isObject);
      if (r.status === "corrupt") return false; // never write over data that couldn't be read
      const records = { ...r.value };
      const rec = getOrCreateRecordForDate(records, date);
      records[date] = { ...rec, prayers: { ...rec.prayers, [prayer]: "prayed" }, updatedAt: Date.now() };
      const ok = writeJSON(STORAGE_KEY_SALAH, records);
      if (ok) announceDataChange(STORAGE_KEY_SALAH);
      return ok;
    },
  },
};
