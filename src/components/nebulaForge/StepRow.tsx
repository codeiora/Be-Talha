"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, ArrowUp, ArrowDown, Check, Plus, Trash2, X } from "lucide-react";
import type { EnergyTag, ForgeStep, StepStatus } from "@/types/nebulaForge";
import { addDays, formatDayShort, formatMinutes, newForgeId } from "@/lib/nebulaForge/store";
import { TickButton } from "./TickButton";
import { ENERGY_KEYS, ENERGY_META, STATUS_META } from "./meta";

const field =
  "w-full rounded-lg bg-slate-950/60 border border-white/10 focus:border-amber-300/50 focus:outline-none px-2.5 py-1.5 text-sm text-slate-100 placeholder:text-slate-500";

export function StepRow({
  step,
  index,
  count,
  color,
  outside,
  today,
  onChange,
  onMove,
  onDelete,
}: {
  step: ForgeStep;
  index: number;
  count: number;
  color: string;
  /** the step's day is outside the goal's timeline */
  outside: boolean;
  today: string;
  onChange: (s: ForgeStep) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [subInput, setSubInput] = useState("");
  const [titleDraft, setTitleDraft] = useState(step.title);
  const [timeValue, setTimeValue] = useState(() => timeParts(step.minutes).value);
  const [timeUnit, setTimeUnit] = useState<"min" | "hr">(() => timeParts(step.minutes).unit);

  const patch = (p: Partial<ForgeStep>) => onChange({ ...step, ...p });

  const setStatus = (status: StepStatus) =>
    patch({ status, doneAt: status === "done" ? step.doneAt ?? new Date().toISOString() : undefined });

  const toggleDone = () => setStatus(step.status === "done" ? "todo" : "done");

  const commitTime = (value: string, unit: "min" | "hr") => {
    const n = parseFloat(value);
    patch({ minutes: value.trim() && n > 0 ? Math.round(unit === "hr" ? n * 60 : n) : null });
  };

  const addSub = () => {
    const t = subInput.trim();
    if (!t) return;
    patch({ subSteps: [...step.subSteps, { id: newForgeId("sub"), title: t, done: false }] });
    setSubInput("");
  };

  const done = step.status === "done";
  const behind = !done && !!step.date && step.date < today;
  const moveTo = (date: string) => patch({ date });
  const subDone = step.subSteps.filter((x) => x.done).length;

  return (
    <li
      className={`group rounded-2xl border transition-colors ${
        open ? "border-white/15 bg-white/[0.035]" : "border-white/[0.07] bg-white/[0.015] hover:border-white/12"
      }`}
    >
      <div className="flex items-center gap-3 px-3 py-2.5">
        <span className="w-6 text-right font-mono text-[11px] text-slate-500 shrink-0">{`${index + 1}`}</span>

        <TickButton done={done} doing={step.status === "doing"} color={color} onToggle={toggleDone} />

        <button type="button" onClick={() => setOpen((o) => !o)} className="flex-1 min-w-0 text-left">
          <span
            data-no-translate
            className={`block text-sm truncate ${done ? "text-slate-500 line-through decoration-white/20" : "text-slate-100"}`}
          >
            {step.title}
          </span>
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-0.5 text-[11px] text-slate-400">
            {step.date ? (
              <span className={`font-mono ${outside || behind ? "text-amber-200/80" : ""}`}>{formatDayShort(step.date)}</span>
            ) : (
              <span className="text-slate-500">No day</span>
            )}
            {step.minutes ? <span className="font-mono">{formatMinutes(step.minutes)}</span> : null}
            {step.energy && (
              <span className={`px-1.5 py-px rounded-md border text-[10px] ${ENERGY_META[step.energy].cls}`}>
                {ENERGY_META[step.energy].label}
              </span>
            )}
            {step.status === "doing" && <span className="text-slate-300">In progress</span>}
            {step.subSteps.length > 0 && <span className="font-mono">{`${subDone}/${step.subSteps.length}`}</span>}
          </span>
        </button>

        {behind && !open && (
          <div className="hidden sm:flex items-center gap-1 shrink-0">
            <button type="button" onClick={() => moveTo(today)} className="px-2 py-0.5 rounded-lg text-[11px] border border-white/10 text-slate-300 hover:border-amber-200/40 hover:text-amber-100">
              Today
            </button>
            <button type="button" onClick={() => moveTo(addDays(today, 1))} className="px-2 py-0.5 rounded-lg text-[11px] border border-white/10 text-slate-300 hover:border-amber-200/40 hover:text-amber-100">
              Tomorrow
            </button>
          </div>
        )}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label="Move up"
            className="p-1 rounded-md text-slate-500 hover:text-slate-200 disabled:opacity-20 disabled:hover:text-slate-500"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === count - 1}
            aria-label="Move down"
            className="p-1 rounded-md text-slate-500 hover:text-slate-200 disabled:opacity-20 disabled:hover:text-slate-500"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close" : "Edit step"}
            className="p-1 rounded-md text-slate-500 hover:text-slate-200"
          >
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="px-3 sm:pl-[3.25rem] pb-4 pt-1 space-y-3.5 border-t border-white/[0.06]">
          <div className="grid sm:grid-cols-2 gap-3 pt-3">
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[11px] text-slate-500">Step</span>
              <input
                value={titleDraft}
                onChange={(e) => {
                  setTitleDraft(e.target.value);
                  // an empty name is never saved: the step keeps its last name
                  if (e.target.value.trim()) patch({ title: e.target.value.trim() });
                }}
                onBlur={() => setTitleDraft(step.title)}
                className={field}
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[11px] text-slate-500">Note</span>
              <textarea value={step.note} onChange={(e) => patch({ note: e.target.value })} rows={2} className={`${field} resize-y`} placeholder="A short note (optional)" />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Day</span>
              <div className="flex gap-2">
                <input type="date" value={step.date ?? ""} onChange={(e) => patch({ date: e.target.value || null })} className={field} />
                {step.date && (
                  <button type="button" onClick={() => patch({ date: null })} aria-label="Remove the day" className="px-2 rounded-lg border border-white/10 text-slate-400 hover:text-slate-200">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {!done && (
                <span className="flex gap-1.5 pt-1">
                  <button type="button" onClick={() => moveTo(today)} className="px-2 py-0.5 rounded-lg text-[11px] border border-white/10 text-slate-300 hover:border-white/25">
                    Today
                  </button>
                  <button type="button" onClick={() => moveTo(addDays(today, 1))} className="px-2 py-0.5 rounded-lg text-[11px] border border-white/10 text-slate-300 hover:border-white/25">
                    Tomorrow
                  </button>
                </span>
              )}
              {outside && <span className="block text-[11px] text-amber-200/70">This day is outside the goal&apos;s timeline.</span>}
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Time it needs</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  value={timeValue}
                  onChange={(e) => {
                    setTimeValue(e.target.value);
                    commitTime(e.target.value, timeUnit);
                  }}
                  placeholder="e.g. 40"
                  className={field}
                />
                <select
                  value={timeUnit}
                  onChange={(e) => {
                    const u = e.target.value as "min" | "hr";
                    setTimeUnit(u);
                    commitTime(timeValue, u);
                  }}
                  className={`${field} w-28`}
                >
                  <option value="min">minutes</option>
                  <option value="hr">hours</option>
                </select>
              </div>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-500 block">Energy</span>
              <div className="flex gap-1.5">
                {ENERGY_KEYS.map((k: EnergyTag) => (
                  <button
                    key={k}
                    type="button"
                    title={ENERGY_META[k].hint}
                    onClick={() => patch({ energy: step.energy === k ? null : k })}
                    className={`px-2.5 py-1 rounded-lg border text-xs transition ${
                      step.energy === k ? ENERGY_META[k].cls : "border-white/10 text-slate-400 hover:border-white/25"
                    }`}
                  >
                    {ENERGY_META[k].label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-500 block">State</span>
              <div className="flex gap-1.5">
                {(["todo", "doing", "done"] as StepStatus[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setStatus(k)}
                    className={`px-2.5 py-1 rounded-lg border text-xs transition ${
                      step.status === k ? "border-white/40 bg-white/10 text-slate-100" : "border-white/10 text-slate-400 hover:border-white/25"
                    }`}
                  >
                    {STATUS_META[k].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* sub-steps: one level only */}
          <div className="space-y-2">
            <span className="text-[11px] text-slate-500 block">Sub-steps</span>
            {step.subSteps.length > 0 && (
              <ul className="space-y-1">
                {step.subSteps.map((s) => (
                  <li key={s.id} className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => patch({ subSteps: step.subSteps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })}
                      aria-label={s.done ? "Mark as not done" : "Mark as done"}
                      className="w-4 h-4 rounded border flex items-center justify-center shrink-0"
                      style={{ borderColor: s.done ? color : "rgba(255,255,255,0.25)" }}
                    >
                      {s.done && <Check className="w-2.5 h-2.5" style={{ color }} />}
                    </button>
                    <span data-no-translate className={`flex-1 text-sm ${s.done ? "text-slate-500 line-through decoration-white/20" : "text-slate-200"}`}>
                      {s.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => patch({ subSteps: step.subSteps.filter((x) => x.id !== s.id) })}
                      aria-label="Remove sub-step"
                      className="p-1 text-slate-600 hover:text-slate-300"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <input
                value={subInput}
                onChange={(e) => setSubInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addSub()}
                placeholder="Add a sub-step"
                className={field}
              />
              <button type="button" onClick={addSub} aria-label="Add sub-step" className="px-2.5 rounded-lg border border-white/10 text-slate-300 hover:border-white/25">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            {confirmDelete ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-300">Delete this step?</span>
                <button type="button" onClick={onDelete} className="px-2.5 py-1 rounded-lg border border-white/20 text-slate-100 hover:bg-white/10">
                  Delete
                </button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="px-2.5 py-1 rounded-lg border border-white/10 text-slate-400">
                  Keep
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300">
                <Trash2 className="w-3.5 h-3.5" />
                Delete step
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function timeParts(minutes: number | null): { value: string; unit: "min" | "hr" } {
  if (!minutes) return { value: "", unit: "min" };
  if (minutes % 60 === 0) return { value: String(minutes / 60), unit: "hr" };
  return { value: String(minutes), unit: "min" };
}
