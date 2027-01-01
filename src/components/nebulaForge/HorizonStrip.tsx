"use client";

import React from "react";
import type { ForgeGoal } from "@/types/nebulaForge";
import { addDays, parseDay } from "@/lib/nebulaForge/store";
import { COLOR_META, WEEKDAY_SHORT } from "./meta";

/** Two days back, today, four days ahead. A small star-dot under a day for every step planned on it. */
export function HorizonStrip({ goals, today }: { goals: ForgeGoal[]; today: string }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 2));
  return (
    <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="list" aria-label="Horizon Strip">
      {days.map((day) => {
        const d = parseDay(day);
        const isToday = day === today;
        const past = day < today;
        const dots = goals.flatMap((g) =>
          g.status === "active" ? g.steps.filter((s) => s.date === day).map((s) => ({ id: s.id, hex: COLOR_META[g.color].hex, done: s.status === "done" })) : []
        );
        return (
          <div
            key={day}
            role="listitem"
            className={`relative rounded-2xl px-1 pt-2 pb-2.5 flex flex-col items-center gap-1 transition ${
              isToday ? "bg-amber-200/[0.07] border border-amber-200/25" : "border border-transparent"
            } ${past ? "opacity-60" : ""}`}
          >
            <span className={`text-[10px] tracking-wider uppercase ${isToday ? "text-amber-200" : "text-slate-500"}`}>{WEEKDAY_SHORT[d.getDay()]}</span>
            <span className={`font-mono text-sm ${isToday ? "text-amber-100" : "text-slate-300"}`}>{`${d.getDate()}`}</span>
            <span className="flex flex-wrap justify-center gap-[3px] min-h-[6px] max-w-[40px]">
              {dots.slice(0, 6).map((x) => (
                <span
                  key={x.id}
                  className="w-[5px] h-[5px] rounded-full"
                  style={x.done ? { background: x.hex, boxShadow: `0 0 4px ${x.hex}` } : { border: `1px solid ${x.hex}`, opacity: 0.85 }}
                />
              ))}
              {dots.length > 6 && <span className="text-[9px] leading-none text-slate-400 font-mono">{`+${dots.length - 6}`}</span>}
            </span>
          </div>
        );
      })}
    </div>
  );
}
