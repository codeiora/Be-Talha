"use client";

import React, { useState } from "react";
import { ArrowLeft, Pencil, Lock, Unlock, Flame, Trash2, Clock3 } from "lucide-react";
import type { ForgeGoal, ForgeStep } from "@/types/nebulaForge";
import {
  doneCount,
  formatDay,
  formatMinutes,
  gateOpen,
  goalProgress,
  timeBudget,
} from "@/lib/nebulaForge/store";
import { COLOR_META, ICONS, KIND_META, SECTORS } from "./meta";
import { ProgressArc } from "./ProgressArc";
import { StepRow } from "./StepRow";
import { AddSteps } from "./AddSteps";
import { ThermalClock } from "./ThermalClock";
import { HorizonStrip } from "./HorizonStrip";
import { BehindPanel, CheckpointCard, DriftNote, ExtendPanel } from "./RunningPanels";
import { SealModal } from "./SealModal";
import { SealCard } from "./SealCard";
import { allStepsDone } from "@/lib/nebulaForge/store";

export function GoalPage({
  goal,
  today,
  onBack,
  onEdit,
  onUpdate,
  onIgnite,
  onDelete,
  onSendToCrucible,
}: {
  goal: ForgeGoal;
  today: string;
  onBack: () => void;
  onEdit: () => void;
  onUpdate: (g: ForgeGoal) => void;
  onIgnite: () => void;
  onDelete: () => void;
  onSendToCrucible: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sealOpen, setSealOpen] = useState(false);
  const sealed = goal.status === "completed";
  const c = COLOR_META[goal.color];
  const Icon = ICONS[goal.icon];
  const progress = goalProgress(goal);
  const budget = timeBudget(goal);
  const gate = gateOpen(goal);
  const kindLabel = goal.kind === "custom" ? goal.customKind || KIND_META.custom.label : KIND_META[goal.kind].label;

  const setSteps = (steps: ForgeStep[]) => onUpdate({ ...goal, steps });
  const changeStep = (s: ForgeStep) => setSteps(goal.steps.map((x) => (x.id === s.id ? s : x)));
  const moveStep = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= goal.steps.length) return;
    const next = [...goal.steps];
    [next[i], next[j]] = [next[j], next[i]];
    setSteps(next);
  };

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition">
        <ArrowLeft className="w-3.5 h-3.5" />
        All goals
      </button>

      {/* header */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#070b18]/80 backdrop-blur-md p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${c.soft} ${c.border}`}>
              <Icon className="w-5 h-5" style={{ color: c.hex }} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="text-slate-400 font-subheading" data-no-translate={goal.kind === "custom" ? true : undefined}>
                  {kindLabel}
                </span>
                <span className="text-slate-600">·</span>
                <span className={goal.status === "draft" ? "text-slate-400" : "text-amber-200/90"}>
                  {sealed ? "Sealed" : goal.status === "active" ? "Active" : "Draft"}
                </span>
              </div>
              <h1 data-no-translate className="text-2xl sm:text-3xl font-heading text-white leading-tight break-words">
                {goal.name}
              </h1>
              <p className="text-xs text-slate-400 font-mono">{`${formatDay(goal.startDate)} – ${formatDay(goal.endDate)}`}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 sm:flex-col sm:items-end">
            <ProgressArc value={progress} color={c.hex} size={76} />
            <p className="text-[11px] text-slate-400 font-mono">{`${doneCount(goal)} of ${goal.steps.length} steps done`}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-5">
          <button onClick={onEdit} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs border border-white/10 text-slate-300 hover:border-white/25 transition">
            <Pencil className="w-3.5 h-3.5" />
            Edit goal
          </button>
          {confirmDelete ? (
            <span className="flex items-center gap-2 text-xs">
              <span className="text-slate-300">Delete this goal and all its steps?</span>
              <button onClick={onDelete} className="px-2.5 py-1 rounded-lg border border-white/20 text-slate-100 hover:bg-white/10">
                Delete
              </button>
              <button onClick={() => setConfirmDelete(false)} className="px-2.5 py-1 rounded-lg border border-white/10 text-slate-400">
                Keep
              </button>
            </span>
          ) : (
            <button onClick={() => setConfirmDelete(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs text-slate-500 hover:text-slate-300 transition">
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          )}
        </div>
      </section>

      {sealed && <SealCard goal={goal} onEdit={() => setSealOpen(true)} onSendToCrucible={onSendToCrucible} />}

      {goal.status === "active" && allStepsDone(goal) && (
        <section className="rounded-3xl border border-amber-200/25 bg-amber-200/[0.04] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1 space-y-1">
            <div className="text-sm text-amber-50 font-heading">Every step is done</div>
            <p className="text-xs text-slate-400 font-subheading">Seal the goal to see what it took, note what got in the way, and move it to the Forge Vault.</p>
          </div>
          <button onClick={() => setSealOpen(true)} className="px-5 py-2.5 rounded-xl text-sm font-medium text-slate-950 bg-amber-200 hover:bg-amber-100 transition">
            Seal the goal
          </button>
        </section>
      )}

      {/* running screen: Thermal Glow clock and the Horizon Strip */}
      {!sealed && (
      <section className="rounded-3xl border border-white/[0.08] bg-[#070b18]/70 p-5 sm:p-6 space-y-5">
        <ThermalClock goal={goal} />
        <HorizonStrip goals={[goal]} today={today} />
      </section>
      )}

      {goal.status === "active" && (
        <>
          <DriftNote goal={goal} />
          <ExtendPanel goal={goal} today={today} onApply={onUpdate} />
          <BehindPanel goal={goal} today={today} onApply={onUpdate} />
          <CheckpointCard goal={goal} onSave={(text) => onUpdate({ ...goal, checkpointNote: { text, at: new Date().toISOString() } })} />
        </>
      )}

      {/* Ignition Gate */}
      {goal.status === "draft" ? (
        <section className="rounded-3xl border border-white/[0.08] bg-[#070b18]/70 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 text-sm text-slate-100 font-heading">
              <Lock className="w-4 h-4 text-slate-400" />
              Ignition Gate
            </div>
            <p className="text-xs text-slate-400 font-subheading leading-relaxed">
              {gate
                ? "Why and How are written. Ignite the goal to make it active; its steps will then appear in Today's steps."
                : "The goal stays a draft until Why and How are written. Its steps won't appear in Today's steps until then."}
            </p>
            <div className="flex gap-4 text-xs">
              {(["why", "how"] as const).map((k) => (
                <span key={k} className={`flex items-center gap-1.5 ${goal[k].trim() ? "text-amber-200/90" : "text-slate-500"}`}>
                  {goal[k].trim() ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                  {k === "why" ? "Why" : "How"}
                </span>
              ))}
            </div>
          </div>
          {gate ? (
            <button
              onClick={onIgnite}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-slate-950 bg-amber-200 hover:bg-amber-100 transition"
            >
              <Flame className="w-4 h-4" />
              Ignite
            </button>
          ) : (
            <button onClick={onEdit} className="px-4 py-2 rounded-xl text-sm border border-white/15 text-slate-200 hover:border-white/30 transition">
              Write Why and How
            </button>
          )}
        </section>
      ) : goal.ignitedAt ? (
        <p className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5">
          <Flame className="w-3 h-3 text-amber-300/70" />
          {`Ignited on ${formatDay(goal.ignitedAt.slice(0, 10))}`}
        </p>
      ) : null}

      {/* What / Why / How / Then? */}
      <section className="grid sm:grid-cols-2 rounded-3xl border border-white/[0.08] bg-[#070b18]/60 overflow-hidden divide-y sm:divide-y-0 divide-white/[0.08]">
        {SECTORS.map((s, i) => (
          <div
            key={s.key}
            className={`p-5 space-y-2 min-h-[7rem] ${i % 2 === 0 ? "sm:border-r sm:border-white/[0.08]" : ""} ${
              i < 2 ? "sm:border-b sm:border-white/[0.08]" : ""
            }`}
          >
            <h3 className="text-[11px] tracking-[0.2em] uppercase text-slate-400 font-subheading">{s.label}</h3>
            {goal[s.key].trim() ? (
              <p data-no-translate className="text-sm text-slate-200 leading-relaxed whitespace-pre-line break-words">
                {goal[s.key]}
              </p>
            ) : (
              <p className="text-sm text-slate-600">—</p>
            )}
          </div>
        ))}
      </section>

      {/* steps */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#070b18]/70 p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-base font-heading text-slate-100">Steps</h2>
          <TimeLine budget={budget} dailyMinutes={goal.dailyMinutes} />
        </div>

        <TimeNotes budget={budget} />

        {goal.steps.length > 0 ? (
          <ol className="space-y-2">
            {goal.steps.map((s, i) => (
              <StepRow
                key={s.id}
                step={s}
                index={i}
                count={goal.steps.length}
                color={c.hex}
                outside={!!s.date && (s.date < goal.startDate || s.date > goal.endDate)}
                today={today}
                onChange={changeStep}
                onMove={(dir) => moveStep(i, dir)}
                onDelete={() => setSteps(goal.steps.filter((x) => x.id !== s.id))}
              />
            ))}
          </ol>
        ) : (
          <p className="text-sm text-slate-500 font-subheading py-2">No steps yet. Add them one by one, or write many at once.</p>
        )}

        <AddSteps goal={goal} onAdd={(steps) => setSteps([...goal.steps, ...steps])} />
      </section>
      <SealModal
        open={sealOpen}
        goal={goal}
        editing={sealed}
        onClose={() => setSealOpen(false)}
        onSave={(seal, debrief) => {
          onUpdate({ ...goal, status: "completed", completedAt: goal.completedAt ?? new Date().toISOString(), seal, debrief });
          setSealOpen(false);
        }}
      />
    </div>
  );
}

function TimeLine({ budget, dailyMinutes }: { budget: ReturnType<typeof timeBudget>; dailyMinutes: number | null }) {
  if (!budget.totalMinutes && !dailyMinutes) return null;
  return (
    <p className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
      <Clock3 className="w-3.5 h-3.5 text-slate-500" />
      {budget.capacityMinutes !== null
        ? `Steps need ${formatMinutes(budget.totalMinutes)} of ${formatMinutes(budget.capacityMinutes)}`
        : `Steps need ${formatMinutes(budget.totalMinutes)} in ${budget.timelineDays} days`}
    </p>
  );
}

/** Quiet notes when the plan and the timeline don't match. Never red, never a pop-up. */
function TimeNotes({ budget }: { budget: ReturnType<typeof timeBudget> }) {
  const notes: string[] = [];
  if (budget.overMinutes > 0)
    notes.push(
      `The steps need about ${formatMinutes(budget.overMinutes)} more than the timeline holds at your daily time. You could trim a step, give a little more time each day, or widen the timeline.`
    );
  if (budget.outside > 0)
    notes.push(budget.outside === 1 ? "One step's day is outside the timeline." : `${budget.outside} steps have a day outside the timeline.`);
  if (budget.heavyDays.length > 0)
    notes.push(
      budget.heavyDays.length === 1
        ? `On ${formatDay(budget.heavyDays[0], false)} the steps need more than your daily time.`
        : `On ${budget.heavyDays.length} days the steps need more than your daily time.`
    );
  if (!notes.length) return null;
  return (
    <div className="rounded-2xl border border-amber-200/10 bg-amber-200/[0.03] px-4 py-3 space-y-1">
      {notes.map((n) => (
        <p key={n} className="text-xs text-amber-100/75 font-subheading leading-relaxed">
          {n}
        </p>
      ))}
    </div>
  );
}
