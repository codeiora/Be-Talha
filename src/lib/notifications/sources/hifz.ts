// Hifz → notifications: Sabqi portions about to move on, Amukhta revisions due, Amukhta streak at risk.
import { peekJSON, isArray, isObject } from "@/lib/safeStorage";
import { SABQI_DAYS } from "@/lib/hifzStorage";
import { getSurahMeta } from "@/lib/quranData";
import type { AmukhtaStreakData, HifzSurahProgress, SabqiItem } from "@/types/hifz";
import type { AlertCandidate, NotificationSource } from "../types";
import { atTimeOfDay, localDay } from "../center-time";

const DAY = 24 * 60 * 60 * 1000;
const DUE_AFTER_DAYS = 8; // a star starts dimming 8 days after its last revision

export const hifzSource: NotificationSource = {
  id: "hifz",
  label: "Hifz",
  tone: "text-yellow-200 bg-yellow-500/15 border-yellow-400/40",
  icon: "BookOpen",
  kinds: [
    { id: "hifz.sabqiExpiry", label: "Sabqi period ending", description: "A day before a portion leaves the Sabqi queue for Amukhta.", defaultOn: true },
    { id: "hifz.amukhtaDue", label: "Amukhta revision due", description: "Once a day, when memorized surahs haven't been revised for 8 days or more.", defaultOn: true, timeOfDay: { default: "09:00" } },
    { id: "hifz.streak", label: "Amukhta streak at risk", description: "In the evening, when today's Amukhta revision isn't done and your streak could break.", defaultOn: true, timeOfDay: { default: "20:00" } },
  ],
  collect: ({ now, kind }) => {
    const out: AlertCandidate[] = [];
    const nowD = new Date(now);
    const today = localDay(nowD);

    const sabqi = peekJSON<SabqiItem[]>("be_talha_hifz_sabqi_items_v1", isArray) ?? [];
    sabqi.forEach((it) => {
      const ends = (it.completedAt || 0) + SABQI_DAYS * DAY;
      out.push({
        key: `hifz:sabqi:${it.id}`,
        kind: "hifz.sabqiExpiry",
        fireAt: ends - DAY,
        title: "A Sabqi portion moves to Amukhta tomorrow",
        body: `${getSurahMeta(it.surahNumber)?.nameEnglish ?? `Surah ${it.surahNumber}`} ${it.ayahStart}–${it.ayahEnd}`,
        href: "/hifz/sabqi",
        expiresAt: ends,
      });
    });

    const dueAt = atTimeOfDay(nowD, kind("hifz.amukhtaDue").time ?? "09:00");
    if (now >= dueAt) {
      const progress = peekJSON<HifzSurahProgress[]>("be_talha_hifz_progress_v1", isArray) ?? [];
      const due = progress.filter((p) => p.memorizedAyahs?.length && p.lastRevisedAt && now - p.lastRevisedAt >= DUE_AFTER_DAYS * DAY);
      if (due.length > 0) {
        out.push({
          key: `hifz:amukhta:${today}`,
          kind: "hifz.amukhtaDue",
          fireAt: dueAt,
          title: due.length === 1 ? "1 surah needs Amukhta revision" : `${due.length} surahs need Amukhta revision`,
          href: "/hifz/amukhta",
          expiresAt: atTimeOfDay(nowD, "23:59"),
        });
      }
    }

    const streakAt = atTimeOfDay(nowD, kind("hifz.streak").time ?? "20:00");
    if (now >= streakAt) {
      const s = peekJSON<AmukhtaStreakData>("be_talha_hifz_amukhta_streak_v1", isObject);
      const y = new Date(nowD);
      y.setDate(y.getDate() - 1);
      // revised yesterday but not yet today: the streak ends at midnight
      if (s && s.currentStreak > 0 && s.lastRevisionDate === localDay(y)) {
        out.push({
          key: `hifz:streak:${today}`,
          kind: "hifz.streak",
          fireAt: streakAt,
          title: `Your ${s.currentStreak}-day Amukhta streak is at risk`,
          body: "Revise one surah today to keep it.",
          href: "/hifz/amukhta",
          expiresAt: atTimeOfDay(nowD, "23:59"),
        });
      }
    }
    return out;
  },
};
