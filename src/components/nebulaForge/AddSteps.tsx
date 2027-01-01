"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, ListPlus } from "lucide-react";
import type { ForgeGoal, ForgeStep } from "@/types/nebulaForge";
import { blankStep, formatDay, linesToTitles, nextFreeDay, scheduleDates, type ScheduleMode } from "@/lib/nebulaForge/store";
import { WEEKDAY_SHORT } from "./meta";

const field =
  "w-full rounded-xl bg-slate-950/60 border border-white/10 focus:border-amber-300/50 focus:outline-none px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500";

type Pace = "none" | "daily" | "weekdays";

/** Add one step, or many at once (one per line) with dates filled in by a chosen pace. */
export function AddSteps({ goal, onAdd }: { goal: ForgeGoal; onAdd: (steps: ForgeStep[]) => void }) {
  const [single, setSingle] = useState("");
  const [many, setMany] = useState(false);
  const [text, setText] = useState("");
  const [pace, setPace] = useState<Pace>("daily");
  const [days, setDays] = useState<number[]>([0, 2, 4]); // Sun, Tue, Thu
  const [from, setFrom] = useState(() => nextFreeDay(goal));

  // start where the planned days end whenever the panel is opened again
  useEffect(() => {
    if (many) setFrom(nextFreeDay(goal));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [many]);

  const titles = useMemo(() => linesToTitles(text), [text]);
  const mode: ScheduleMode = pace === "none" ? { type: "none" } : pace === "daily" ? { type: "daily" } : { type: "weekdays", days };
  const dates = useMemo(() => scheduleDates(from || goal.startDate, titles.length, mode), [from, titles.length, pace, days, goal.startDate]); // eslint-disable-line react-hooks/exhaustive-deps
  const dated = dates.filter(Boolean) as string[];
  const after = dated.filter((d) => d > goal.endDate).length;

  const addSingle = () => {
    const t = single.trim();
    if (!t) return;
    onAdd([blankStep(t)]);
    setSingle("");
  };

  const addMany = () => {
    if (!titles.length) return;
    onAdd(titles.map((t, i) => blankStep(t, dates[i] ?? null)));
    setText("");
    setMany(false);
  };

  const toggleDay = (d: number) =>
    setDays((cur) => (cur.includes(d) ? (cur.length > 1 ? cur.filter((x) => x !== d) : cur) : [...cur, d].sort()));

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          value={single}
          onChange={(e) => setSingle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addSingle()}
          placeholder="Add a step"
          className={field}
        />
        <button
          type="button"
          onClick={addSingle}
          aria-label="Add step"
          className="px-3 rounded-xl border border-white/10 text-slate-200 hover:border-amber-200/40 hover:text-amber-100 transition"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setMany((m) => !m)}
          className={`px-3 rounded-xl border text-xs flex items-center gap-1.5 transition whitespace-nowrap ${
            many ? "border-amber-200/40 text-amber-100 bg-amber-200/5" : "border-white/10 text-slate-300 hover:border-white/25"
          }`}
        >
          <ListPlus className="w-4 h-4" />
          <span className="hidden sm:inline">Add many</span>
        </button>
      </div>

      {many && (
        <div className="rounded-2xl border border-white/[0.09] p-4 space-y-4 bg-white/[0.02]">
          <label className="block space-y-1.5">
            <span className="text-[11px] text-slate-400 font-subheading">One step per line</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              placeholder={"Chapter 1: Introduction\nChapter 2: Foundations\nChapter 3: Practice"}
              className={`${field} resize-y leading-relaxed`}
            />
          </label>

          <div className="space-y-2">
            <span className="text-[11px] text-slate-400 font-subheading block">Days</span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["daily", "One step every day"],
                  ["weekdays", "On chosen weekdays"],
                  ["none", "No days for now"],
                ] as [Pace, string][]
              ).map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPace(k)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition ${
                    pace === k ? "border-amber-300/60 bg-amber-300/10 text-amber-100" : "border-white/10 text-slate-300 hover:border-white/25"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            {pace === "weekdays" && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {WEEKDAY_SHORT.map((w, i) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => toggleDay(i)}
                    className={`w-11 py-1 rounded-lg text-xs border transition ${
                      days.includes(i) ? "border-white/40 bg-white/10 text-slate-100" : "border-white/10 text-slate-500 hover:border-white/25"
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            )}
            {pace !== "none" && (
              <label className="flex items-center gap-2 pt-1 max-w-xs">
                <span className="text-[11px] text-slate-500 whitespace-nowrap">Starting</span>
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={field} />
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-slate-400 font-mono">
              {titles.length === 0
                ? "No steps written yet"
                : dated.length
                ? `${titles.length} steps · ${formatDay(dated[0], false)} – ${formatDay(dated[dated.length - 1])}`
                : `${titles.length} steps`}
            </p>
            <button
              type="button"
              onClick={addMany}
              disabled={!titles.length}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-950 bg-amber-200 hover:bg-amber-100 disabled:opacity-40 transition"
            >
              Add these steps
            </button>
          </div>
          {after > 0 && (
            <p className="text-[11px] text-amber-200/75 font-subheading">
              {after === 1 ? "The last step falls after the timeline ends. You can change its day afterwards." : `${after} steps fall after the timeline ends. You can change their days afterwards.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
