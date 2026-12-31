"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Compass, Sun, Moon, Sunrise, Sunset, Clock, Sparkles } from "lucide-react";

interface WaqtPeriod {
  name: string;
  bengaliName: string;
  timeRange: string;
  description: string;
  icon: React.ElementType;
  isSpecialAnchor?: boolean;
}

const WAQT_STATIONS: WaqtPeriod[] = [
  {
    name: "Subhe Sadik / Fajr",
    bengaliName: "Subhe Sadik & Fajr",
    timeRange: "04:30 - 05:50",
    description: "The moment of Talha's birth (04:45). The day's first radiant beginning and spiritual root.",
    icon: Sunrise,
    isSpecialAnchor: true,
  },
  {
    name: "Ishraq & Duha",
    bengaliName: "Ishraq & Duha",
    timeRange: "06:20 - 11:15",
    description: "The glow of sunrise: ambition, study and the spark of drive for work.",
    icon: Sun,
  },
  {
    name: "Zuhr",
    bengaliName: "Zuhr (Midday Stillness)",
    timeRange: "11:45 - 03:30",
    description: "Steady focus in the middle of the day, without drifting from the goal.",
    icon: Sun,
  },
  {
    name: "Asr",
    bengaliName: "Asr (The Oath of Time)",
    timeRange: "03:45 - 05:15",
    description: "“By time, indeed mankind is in loss.” Keeping account of time.",
    icon: Sunset,
  },
  {
    name: "Maghrib",
    bengaliName: "Maghrib (Essence of Dusk)",
    timeRange: "05:25 - 06:40",
    description: "Closing the day's work, returning to the roots, and quiet evening reflection.",
    icon: Sunset,
  },
  {
    name: "Isha & Qiyam",
    bengaliName: "Isha & Qiyam al-Layl",
    timeRange: "07:00 - 04:30",
    description: "A silent night, deep study, and getting ready to spread wings among the stars.",
    icon: Moon,
  },
];

export function WaqtTimeline() {
  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("bn-BD", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-badge uppercase tracking-wider mb-3">
          <Clock className="w-3.5 h-3.5" />
          <span>Current time: {currentTime || "Calculating..."}</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-heading text-slate-100 font-medium">
          Subhe Sadik & the Cosmic Waqt
        </h2>
        <p className="mt-2 text-sm text-slate-400 font-bengali max-w-xl mx-auto">
          A journey that began at Subhe Sadik on 28 October 2006: a spiritual bond with every hour of the day.
        </p>
      </div>

      {/* Anchor highlight card */}
      <div className="mb-8 p-5 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-cyan-950/30 to-slate-900/40 border border-emerald-500/30 shadow-lg">
        <div className="flex items-center gap-3 text-emerald-300 mb-2">
          <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
          <h3 className="text-sm font-semibold font-mono tracking-wide uppercase">
            The Birth Anchor • Subhe Sadik (04:45 AM)
          </h3>
        </div>
        <p className="text-sm text-slate-300 font-bengali leading-relaxed">
          &ldquo;Waiting for Subhe Sadik, as darkness colors the night sky; that soul spreads the melody of Hijazi wisdom, from star to star, a billion light-years away!&rdquo;
        </p>
      </div>

      {/* Timeline items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {WAQT_STATIONS.map((station, idx) => {
          const Icon = station.icon;
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
              className={`p-4 rounded-xl bg-slate-900/60 border ${
                station.isSpecialAnchor
                  ? "border-emerald-500/40 bg-emerald-950/20"
                  : "border-white/5 hover:border-white/15"
              } transition-all`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`p-2.5 rounded-lg ${
                    station.isSpecialAnchor
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-200 font-bengali">
                      {station.bengaliName}
                    </h4>
                    <span className="text-[11px] font-mono text-slate-400">
                      {station.timeRange}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-light mt-1 font-bengali leading-relaxed">
                    {station.description}
                  </p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
