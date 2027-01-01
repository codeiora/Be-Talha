"use client";

import React, { useState } from "react";
import { Feather, MoveRight, CalendarPlus, Compass } from "lucide-react";
import type { ForgeGoal } from "@/types/nebulaForge";
import {
  DRIFT_NOTE,
  addDays,
  checkpointDue,
  daysBehind,
  driftGap,
  extendTimeline,
  formatDay,
  lastPlannedDay,
  shiftRemaining,
  timelineState,
} from "@/lib/nebulaForge/store";

const card = "rounded-3xl border border-white/[0.08] bg-[#070b18]/70 p-4 sm:p-5";
const field =
  "rounded-xl bg-slate-950/60 border border-white/10 focus:border-amber-300/50 focus:outline-none px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500";

/** Drift Alert: a calm line when time gone runs well ahead of work done. */
export function DriftNote({ goal }: { goal: ForgeGoal }) {
  const gap = driftGap(goal);
  if (gap === null || gap < DRIFT_NOTE) return null;
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200/10 bg-amber-200/[0.03] px-4 py-3">
      <Compass className="w-4 h-4 mt-0.5 text-amber-200/70 shrink-0" />
      <p className="text-sm text-amber-50/85 font-subheading leading-relaxed">
        The orbit has loosened a little. Make today&apos;s first step a small one.
      </p>
    </div>
  );
}

/** Checkpoint: one line at the middle of the timeline (the Mid-Flight Note). */
export function CheckpointCard({ goal, onSave }: { goal: ForgeGoal; onSave: (text: string) => void }) {
  const [text, setText] = useState(goal.checkpointNote?.text ?? "");
  const [editing, setEditing] = useState(false);
  const due = checkpointDue(goal);
  if (!due && !goal.checkpointNote) return null;
  if (goal.checkpointNote && !editing) {
    return (
      <div className={`${card} flex items-start gap-3`}>
        <Feather className="w-4 h-4 mt-0.5 text-amber-200/70 shrink-0" />
        <div className="flex-1 min-w-0 space-y-1">
          <div className="text-[11px] tracking-[0.18em] uppercase text-slate-400 font-subheading">Mid-Flight Note</div>
          <p data-no-translate className="text-sm text-slate-200 leading-relaxed break-words">{goal.checkpointNote.text}</p>
          {goal.checkpointNote.at && <p className="text-[11px] text-slate-500 font-mono">{formatDay(goal.checkpointNote.at.slice(0, 10))}</p>}
        </div>
        <button onClick={() => setEditing(true)} className="text-xs text-slate-500 hover:text-slate-300">
          Edit
        </button>
      </div>
    );
  }
  const save = () => {
    const t = text.trim();
    if (!t) return;
    onSave(t);
    setEditing(false);
  };
  return (
    <div className={`${card} space-y-3`}>
      <div className="flex items-center gap-2">
        <Feather className="w-4 h-4 text-amber-200/70" />
        <span className="text-sm text-slate-100 font-heading">Mid-Flight Note</span>
      </div>
      <p className="text-xs text-slate-400 font-subheading">
        {`Half of the timeline has passed. One line on how the flight is going, for yourself later.`}
      </p>
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
          maxLength={200}
          placeholder="One line"
          className={`${field} flex-1`}
        />
        <button onClick={save} disabled={!text.trim()} className="px-4 rounded-xl text-sm text-slate-950 bg-amber-200 hover:bg-amber-100 disabled:opacity-40">
          Save
        </button>
      </div>
    </div>
  );
}

/** When steps fall behind: move every unfinished step forward together. */
export function BehindPanel({ goal, today, onApply }: { goal: ForgeGoal; today: string; onApply: (g: ForgeGoal) => void }) {
  const behind = daysBehind(goal, today);
  const [days, setDays] = useState(String(behind || 1));
  if (goal.status !== "active" || behind <= 0) return null;
  const n = Math.max(1, Math.min(365, Math.round(Number(days) || 0)));
  const late = goal.steps.filter((s) => s.date && s.date < today && s.status !== "done").length;
  const moved = shiftRemaining(goal, n);
  const last = lastPlannedDay(moved);
  const past = last && last > goal.endDate;
  return (
    <div className={`${card} space-y-3`}>
      <div className="flex items-center gap-2">
        <MoveRight className="w-4 h-4 text-amber-200/70" />
        <span className="text-sm text-slate-100 font-heading">
          {late === 1 ? "One step is from an earlier day" : `${late} steps are from earlier days`}
        </span>
      </div>
      <p className="text-xs text-slate-400 font-subheading leading-relaxed">
        You can move a single step with Today or Tomorrow on its line, or move every unfinished step forward together.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400">Move the remaining steps by</span>
        <input type="number" min={1} max={365} value={days} onChange={(e) => setDays(e.target.value)} className={`${field} w-20 text-center`} aria-label="Days to move" />
        <span className="text-xs text-slate-400">days</span>
        <button onClick={() => onApply(moved)} className="px-4 py-1.5 rounded-xl text-sm border border-amber-200/30 text-amber-100 hover:bg-amber-200/10">
          Move
        </button>
      </div>
      {past && (
        <p className="text-[11px] text-amber-200/70 font-subheading">
          {`The last step would then fall on ${formatDay(last as string)}, after the timeline ends. You can widen the timeline too.`}
        </p>
      )}
    </div>
  );
}

/** Once the timeline has ended with work left: offer to widen it. */
export function ExtendPanel({ goal, today, onApply }: { goal: ForgeGoal; today: string; onApply: (g: ForgeGoal) => void }) {
  const [custom, setCustom] = useState("");
  const t = timelineState(goal);
  const unfinished = goal.steps.some((s) => s.status !== "done");
  if (goal.status !== "active" || t.phase !== "ended" || !unfinished) return null;
  const base = today > goal.endDate ? today : goal.endDate;
  const opt = (days: number) => addDays(base, days);
  return (
    <div className={`${card} space-y-3`}>
      <div className="flex items-center gap-2">
        <CalendarPlus className="w-4 h-4 text-amber-200/70" />
        <span className="text-sm text-slate-100 font-heading">{`The timeline ended on ${formatDay(goal.endDate)}`}</span>
      </div>
      <p className="text-xs text-slate-400 font-subheading">Some steps are still open. You can give the goal more time.</p>
      <div className="flex flex-wrap items-center gap-2">
        {[7, 14, 30].map((dd) => (
          <button key={dd} onClick={() => onApply(extendTimeline(goal, opt(dd)))} className="px-3 py-1.5 rounded-xl text-sm border border-white/15 text-slate-200 hover:border-amber-200/40">
            {`+${dd} days`}
          </button>
        ))}
        <input type="date" min={addDays(base, 1)} value={custom} onChange={(e) => setCustom(e.target.value)} className={field} aria-label="New end date" />
        <button
          onClick={() => custom && custom > goal.endDate && onApply(extendTimeline(goal, custom))}
          disabled={!custom || custom <= goal.endDate}
          className="px-4 py-1.5 rounded-xl text-sm text-slate-950 bg-amber-200 hover:bg-amber-100 disabled:opacity-40"
        >
          Extend
        </button>
      </div>
    </div>
  );
}
