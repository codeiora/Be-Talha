"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Compass,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  Clock,
  Sparkles,
  ShieldCheck,
  Hourglass,
  CalendarDays,
} from "lucide-react";
import { toBengaliNumber } from "@/types/salah";
import {
  WaqtId,
  usePrayerSettings,
  getDayTimes,
  getWaqtWindows,
  getActiveWaqt,
  formatRange,
} from "@/lib/prayerTimes";

interface WaqtPeriod {
  id: WaqtId;
  name: string;
  bengaliName: string;
  description: string;
  spiritualNote: string;
  icon: React.ElementType;
  isSpecialAnchor?: boolean;
}

const WAQT_PERIODS: WaqtPeriod[] = [
  {
    id: "fajr",
    name: "Subhe Sadik / Fajr",
    bengaliName: "Subhe Sadik & Fajr",
    description: "Talha's birth anchor (04:45 AM). The day's first radiant beginning and spiritual roots.",
    spiritualNote: "The darkness breaks as the radiant morning star ascends. A new dawn for creation.",
    icon: Sunrise,
    isSpecialAnchor: true,
  },
  {
    id: "ishraq",
    name: "Ishraq & Duha",
    bengaliName: "Ishraq & Duha",
    description: "Sunrise brilliance, ambition, study, and the spark of purposeful endeavor.",
    spiritualNote: "Gratitude offered for every joint of the body, invigorating spirit and mind.",
    icon: Sun,
  },
  {
    id: "dhuhr",
    name: "Zuhr",
    bengaliName: "Zuhr (Midday Anchor)",
    description: "Steadfast focus in the middle of the day, refusing to be pulled off target.",
    spiritualNote: "Pausing worldly haste under the midday sun for serene surrender before the Lord.",
    icon: Sun,
  },
  {
    id: "asr",
    name: "Asr",
    bengaliName: "Asr (The Oath of Time)",
    description: "“By time, indeed mankind is in loss.” Exacting accountability of every single hour.",
    spiritualNote: "As the sun descends westward, a sharp reminder of fleeting moments.",
    icon: Sunset,
  },
  {
    id: "maghrib",
    name: "Maghrib",
    bengaliName: "Maghrib (Dusk's Twilight)",
    description: "Day's toil completed, returning to roots, and evening contemplative stillness.",
    spiritualNote: "Crimson horizons slowly dissolving into night sky. Praising the Lord for the day.",
    icon: Sunset,
  },
  {
    id: "isha",
    name: "Isha & Qiyam",
    bengaliName: "Isha & Qiyam al-Layl",
    description: "Silent night, deep scholarship, and preparing wings among the stars.",
    spiritualNote: "Silent adoration of celestial constellations and profound midnight supplication.",
    icon: Moon,
  },
];

export function WaqtScheduleTab() {
  const [settings] = usePrayerSettings();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Prayer times for the chosen place, recalculated when the place or the day changes
  const dayTimes = useMemo(
    () => getDayTimes(settings, now ?? new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings, now ? Math.floor(now.getTime() / 60000) : 0]
  );
  const windows = useMemo(() => getWaqtWindows(dayTimes), [dayTimes]);
  // null between windows (after sunrise before Ishraq, and the zawal minutes before Zuhr)
  const activeWaqtId: WaqtId | null = now ? getActiveWaqt(dayTimes, now) : null;
  const currentTime = now
    ? (() => {
        const f = (tz: string) =>
          new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true }).format(now);
        try {
          return f(settings.tz);
        } catch {
          return f("Asia/Dhaka");
        }
      })()
    : "";

  return (
    <div className="space-y-6">
      {/* Top Banner with live clock and cosmic anchor */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950/40 via-cyan-950/30 to-slate-900/60 border border-emerald-500/30 backdrop-blur-xl relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 blur-[100px] pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-badge tracking-wider uppercase mb-1">
              <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
              <span>THE CELESTIAL TIMETABLE • PRAYER TIMES</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-heading text-slate-100 font-semibold">
              Celestial Rhythm of Dawn & Daily Waqt
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl leading-relaxed font-subheading">
              The journey that began at Fajr dawn on 28 October 2006—spiritual connection and discipline across every hour of the day.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-slate-900/80 border border-emerald-500/30 text-emerald-300 font-badge text-xs flex items-center gap-2 shadow-inner">
              <Clock className="w-4 h-4 text-emerald-400 animate-spin-slow" />
              <span>Current Time: <strong className="text-white text-sm font-semibold">{currentTime || "Calculating..."}</strong></span>
            </div>

            <div className="px-3.5 py-2 rounded-2xl bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 text-xs font-badge flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <span>
                {activeWaqtId
                  ? `Current Waqt: ${WAQT_PERIODS.find((w) => w.id === activeWaqtId)?.bengaliName.split(" ")[0] ?? ""}`
                  : "Between prayer times"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Birth Anchor Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/50 via-slate-900/60 to-cyan-950/40 border border-emerald-400/40 shadow-lg relative group hover:border-emerald-400/70 transition-all">
        <div className="flex items-center gap-2.5 text-emerald-300 mb-2">
          <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
          <h4 className="text-xs font-semibold font-heading tracking-wider uppercase">
            The Birth Anchor • Subhe Sadik (04:45 AM)
          </h4>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-badge">
            Anchor Coordinate
          </span>
        </div>
        <p className="text-sm text-slate-200 leading-relaxed italic font-subheading">
          &ldquo;Awaiting the dawn of Fajr&apos;s gentle light—just as pitch darkness colors the nocturnal sky; the melody of his Hijazi wisdom flows high, echoing across millions of light-years to stars in the night!&rdquo;
        </p>
      </div>

      {/* Waqt Timeline Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {WAQT_PERIODS.map((period, idx) => {
          const Icon = period.icon;
          const isActive = activeWaqtId === period.id;

          return (
            <motion.div
              key={period.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`p-5 rounded-2xl border transition-all duration-300 relative flex flex-col justify-between ${
                isActive
                  ? "bg-gradient-to-b from-cyan-950/60 to-slate-900/90 border-cyan-400 ring-1 ring-cyan-400/50 shadow-[0_0_25px_rgba(6,182,212,0.25)]"
                  : period.isSpecialAnchor
                  ? "bg-gradient-to-b from-emerald-950/40 to-slate-900/80 border-emerald-500/40 hover:border-emerald-400"
                  : "bg-slate-900/60 border-white/5 hover:border-white/15"
              }`}
            >
              {isActive && (
                <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-[10px] font-badge text-cyan-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  <span>Active Now</span>
                </div>
              )}

              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className={`p-3 rounded-xl ${
                      isActive
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-sm"
                        : period.isSpecialAnchor
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-slate-800/80 text-slate-300 border border-white/5"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base font-heading font-semibold text-slate-100">
                      {period.bengaliName}
                    </h4>
                    <span className="text-xs font-badge text-cyan-300/90 font-medium">
                      {formatRange(windows[period.id][0], windows[period.id][1], settings.tz)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed mt-1 font-subheading">
                  {period.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-white/5 text-[11px] text-slate-400 italic flex items-center gap-1.5 font-subheading">
                <Compass className="w-3 h-3 text-cyan-400/80 shrink-0" />
                <span className="line-clamp-1">{period.spiritualNote}</span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Footer Info Box */}
      <div className="p-4 rounded-2xl bg-slate-900/40 border border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Hourglass className="w-4 h-4 text-emerald-400" />
          <span>Observing prayers on time sharpens mental clarity and brings sublime structure to daily life.</span>
        </div>
        <span className="font-mono text-[11px] text-cyan-400/80">Be Talha • Chapter 20 Anchor</span>
      </div>
    </div>
  );
}
