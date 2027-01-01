"use client";

import React from "react";
import { Plus, Sparkles } from "lucide-react";
import type { ForgeGoal } from "@/types/nebulaForge";
import { addDays, doneCount, formatDay, formatDayShort, formatMinutes, goalProgress, overdueSteps, stepsForDay, type TodayItem } from "@/lib/nebulaForge/store";
import { HorizonStrip } from "./HorizonStrip";
import { ForgeVault } from "./ForgeVault";
import { vaultOrder } from "@/lib/nebulaForge/store";
import { FORGE_ASSETS } from "@/lib/nebulaForge/assets";
import { COLOR_META, ENERGY_META, ICONS, KIND_META } from "./meta";
import { ProgressArc } from "./ProgressArc";
import { TickButton } from "./TickButton";
import { NebulaBackdrop } from "./NebulaBackdrop";

export function ForgeOverview({
  goals,
  today,
  onNew,
  onOpen,
  onToggleStep,
  onMoveStep,
}: {
  goals: ForgeGoal[];
  today: string;
  onNew: () => void;
  onOpen: (id: string) => void;
  onToggleStep: (goalId: string, stepId: string) => void;
  onMoveStep: (goalId: string, stepId: string, date: string) => void;
}) {
  const todayItems = stepsForDay(goals, today);
  const earlier = overdueSteps(goals, today);
  const active = goals.filter((g) => g.status === "active");
  const drafts = goals.filter((g) => g.status === "draft");

  return (
    <div className="space-y-6">
      <NebulaBackdrop>
        <div className="px-5 sm:px-8 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="text-[11px] font-badge tracking-[0.25em] text-amber-300/80">NEBULA FORGE</div>
            <h1 className="text-3xl sm:text-4xl font-heading text-white">Where goals are forged</h1>
            <p className="text-sm text-slate-300/80 font-subheading leading-relaxed">
              Set a goal, split it into steps, give each step its day, and reach it one step at a time.
            </p>
          </div>
          <button
            onClick={onNew}
            className="self-start sm:self-auto flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-950 bg-amber-200 hover:bg-amber-100 transition"
          >
            <Plus className="w-4 h-4" />
            New goal
          </button>
        </div>
      </NebulaBackdrop>

      {active.length > 0 && (
        <section className="rounded-3xl border border-white/[0.08] bg-[#070b18]/75 backdrop-blur-md px-3 py-4 sm:px-5">
          <HorizonStrip goals={active} today={today} />
        </section>
      )}

      <TodayPanel items={todayItems} today={today} onOpen={onOpen} onToggleStep={onToggleStep} hasActive={active.length > 0} />

      {earlier.length > 0 && <EarlierPanel items={earlier} today={today} onOpen={onOpen} onMove={onMoveStep} />}

      {goals.length === 0 ? (
        <section
          data-asset-slot="emptyState"
          className="rounded-3xl border border-dashed border-white/10 px-6 py-12 text-center space-y-3"
        >
          {FORGE_ASSETS.emptyState ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={FORGE_ASSETS.emptyState} alt="" className="mx-auto w-48 opacity-80" />
          ) : (
            <Sparkles className="w-6 h-6 mx-auto text-amber-200/50" />
          )}
          <p className="text-sm text-slate-300 font-subheading">No goals yet.</p>
          <p className="text-xs text-slate-500 font-subheading">Start with one goal and its first few steps.</p>
        </section>
      ) : (
        <div className="space-y-6">
          {active.length > 0 && <GoalGrid title="Active" goals={active} onOpen={onOpen} />}
          {drafts.length > 0 && <GoalGrid title="Drafts" goals={drafts} onOpen={onOpen} />}
          <ForgeVault goals={vaultOrder(goals)} onOpen={onOpen} />
        </div>
      )}
    </div>
  );
}

function TodayPanel({
  items,
  today,
  hasActive,
  onOpen,
  onToggleStep,
}: {
  items: TodayItem[];
  today: string;
  hasActive: boolean;
  onOpen: (id: string) => void;
  onToggleStep: (goalId: string, stepId: string) => void;
}) {
  const done = items.filter((i) => i.step.status === "done").length;
  return (
    <section className="rounded-3xl border border-white/[0.08] bg-[#070b18]/75 backdrop-blur-md p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-heading text-slate-100">Today&apos;s steps</h2>
        <span className="text-[11px] text-slate-400 font-mono">
          {items.length ? `${formatDayShort(today)} · ${done} of ${items.length} done` : formatDayShort(today)}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500 font-subheading">
          {hasActive ? "No steps planned for today." : "Steps of active goals will appear here on their day."}
        </p>
      ) : (
        <ul className="divide-y divide-white/[0.06]">
          {items.map(({ goal, step }) => {
            const c = COLOR_META[goal.color];
            const isDone = step.status === "done";
            return (
              <li key={step.id} className="flex items-center gap-3 py-2.5">
                <TickButton done={isDone} color={c.hex} onToggle={() => onToggleStep(goal.id, step.id)} />
                <button type="button" onClick={() => onOpen(goal.id)} className="flex-1 min-w-0 text-left">
                  <span data-no-translate className={`block text-sm truncate ${isDone ? "text-slate-500 line-through decoration-white/20" : "text-slate-100"}`}>
                    {step.title}
                  </span>
                  <span className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                    <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
                    <span data-no-translate className="truncate">{goal.name}</span>
                    {step.minutes ? <span className="font-mono shrink-0">{formatMinutes(step.minutes)}</span> : null}
                    {step.energy && (
                      <span className={`px-1.5 py-px rounded-md border text-[10px] shrink-0 ${ENERGY_META[step.energy].cls}`}>
                        {ENERGY_META[step.energy].label}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function GoalGrid({ title, goals, onOpen }: { title: string; goals: ForgeGoal[]; onOpen: (id: string) => void }) {
  return (
    <section className="space-y-3">
      <h2 className="text-[11px] tracking-[0.2em] uppercase text-slate-400 font-subheading px-1">{title}</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {goals.map((g) => (
          <GoalCard key={g.id} goal={g} onOpen={() => onOpen(g.id)} />
        ))}
      </div>
    </section>
  );
}

function GoalCard({ goal, onOpen }: { goal: ForgeGoal; onOpen: () => void }) {
  const c = COLOR_META[goal.color];
  const Icon = ICONS[goal.icon];
  const texture = FORGE_ASSETS.cardTexture[goal.kind];
  const kindLabel = goal.kind === "custom" ? goal.customKind || KIND_META.custom.label : KIND_META[goal.kind].label;
  return (
    <button
      onClick={onOpen}
      data-asset-slot="cardTexture"
      className="relative overflow-hidden text-left rounded-3xl border border-white/[0.08] hover:border-white/20 bg-[#070b18]/80 backdrop-blur-md p-5 transition group"
    >
      {texture ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={texture} alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" />
      ) : (
        <div aria-hidden className="absolute -top-12 -right-12 w-40 h-40 rounded-full blur-3xl opacity-30" style={{ background: c.hex }} />
      )}
      <div className="relative flex items-start gap-4">
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${c.soft} ${c.border}`}>
              <Icon className="w-4 h-4" style={{ color: c.hex }} />
            </div>
            <span className="text-[11px] text-slate-400 font-subheading truncate" data-no-translate={goal.kind === "custom" ? true : undefined}>
              {kindLabel}
            </span>
          </div>
          <h3 data-no-translate className="text-base font-heading text-slate-50 leading-snug line-clamp-2 break-words">
            {goal.name}
          </h3>
          <p className="text-[11px] text-slate-400 font-mono">{`${formatDay(goal.startDate, false)} – ${formatDay(goal.endDate)}`}</p>
          <p className="text-[11px] text-slate-500 font-mono">{`${doneCount(goal)} of ${goal.steps.length} steps done`}</p>
        </div>
        <ProgressArc value={goalProgress(goal)} color={c.hex} size={58} />
      </div>
    </button>
  );
}

/** steps from earlier days that aren't done: one tap moves each to today or tomorrow */
function EarlierPanel({
  items,
  today,
  onOpen,
  onMove,
}: {
  items: TodayItem[];
  today: string;
  onOpen: (id: string) => void;
  onMove: (goalId: string, stepId: string, date: string) => void;
}) {
  const chip = "px-2 py-0.5 rounded-lg text-[11px] border border-white/10 text-slate-300 hover:border-amber-200/40 hover:text-amber-100";
  return (
    <section className="rounded-3xl border border-white/[0.08] bg-[#070b18]/60 p-5 sm:p-6 space-y-3">
      <h2 className="text-sm font-heading text-slate-200">From earlier days</h2>
      <ul className="divide-y divide-white/[0.06]">
        {items.map(({ goal, step }) => {
          const c = COLOR_META[goal.color];
          return (
            <li key={step.id} className="flex items-center gap-3 py-2.5">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />
              <button type="button" onClick={() => onOpen(goal.id)} className="flex-1 min-w-0 text-left">
                <span data-no-translate className="block text-sm text-slate-200 truncate">{step.title}</span>
                <span className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="font-mono shrink-0">{formatDayShort(step.date as string)}</span>
                  <span data-no-translate className="truncate">{goal.name}</span>
                </span>
              </button>
              <button type="button" onClick={() => onMove(goal.id, step.id, today)} className={chip}>
                Today
              </button>
              <button type="button" onClick={() => onMove(goal.id, step.id, addDays(today, 1))} className={chip}>
                Tomorrow
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
