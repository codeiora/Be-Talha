"use client";

import React from "react";
import { Send, Pencil } from "lucide-react";
import type { ForgeGoal } from "@/types/nebulaForge";
import { formatDay, formatMinutes, sealStats } from "@/lib/nebulaForge/store";
import { FORGE_ASSETS } from "@/lib/nebulaForge/assets";
import { COLOR_META, FRICTION_META, ROOT_META, THEN_META } from "./meta";

/**
 * Post-Forge Seal: totals, the best day, how far "Then?" came true, and side by side
 * "What changed" (the achievement) and "What got in the way" (the Friction Log).
 */
export function SealCard({ goal, onEdit, onSendToCrucible }: { goal: ForgeGoal; onEdit: () => void; onSendToCrucible: () => void }) {
  const st = sealStats(goal);
  const c = COLOR_META[goal.color];
  const d = goal.debrief;
  const stepTitle = (id: string) => goal.steps.find((s) => s.id === id)?.title ?? "";
  return (
    <section className="relative overflow-hidden rounded-3xl border border-amber-200/20 bg-gradient-to-b from-[#0d1224]/90 to-[#070b18]/90 p-5 sm:p-7 space-y-6">
      <div className="flex items-center gap-4" data-asset-slot="sealMark">
        {FORGE_ASSETS.sealMark ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={FORGE_ASSETS.sealMark} alt="" className="w-16 h-16 object-contain" />
        ) : (
          <div className="w-16 h-16 rounded-full border border-amber-200/40 flex items-center justify-center shrink-0" style={{ boxShadow: `0 0 24px ${c.hex}33, inset 0 0 18px rgba(245,181,68,0.18)` }}>
            <div className="w-10 h-10 rounded-full border border-amber-200/25 flex items-center justify-center">
              <span className="w-2 h-2 rounded-full bg-amber-200 shadow-[0_0_10px_#fde68a]" />
            </div>
          </div>
        )}
        <div>
          <div className="text-[11px] font-badge tracking-[0.2em] text-amber-300/80">POST-FORGE SEAL</div>
          <p className="text-xs text-slate-400 font-mono mt-1">{goal.completedAt ? `Sealed on ${formatDay(goal.completedAt.slice(0, 10))}` : ""}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Time given" value={st.minutes ? formatMinutes(st.minutes) : "—"} />
        <Stat label="Days taken" value={`${st.days}`} />
        <Stat label="Best day" value={st.bestDay ? formatDay(st.bestDay.day, false) : "—"} sub={st.bestDay ? (st.bestDay.steps === 1 ? "1 step" : `${st.bestDay.steps} steps`) : undefined} />
        <Stat label="Then? came true" value={goal.seal?.thenMatch ? THEN_META[goal.seal.thenMatch].label : "—"} />
      </div>

      {/* two columns: what changed | what got in the way */}
      <div className="grid sm:grid-cols-2 rounded-2xl border border-white/[0.08] overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
        <div className="p-4 space-y-2">
          <h4 className="text-[11px] tracking-[0.18em] uppercase text-amber-200/80 font-subheading">What changed</h4>
          {goal.then.trim() && (
            <p data-no-translate className="text-xs text-slate-400 italic whitespace-pre-line">{goal.then}</p>
          )}
          {goal.seal?.changed ? <p data-no-translate className="text-sm text-slate-200 whitespace-pre-line break-words">{goal.seal.changed}</p> : <p className="text-sm text-slate-600">—</p>}
        </div>
        <div className="p-4 space-y-2">
          <h4 className="text-[11px] tracking-[0.18em] uppercase text-slate-300 font-subheading">What got in the way</h4>
          {d?.friction.length ? (
            <ul className="space-y-2">
              {d.friction.map((f) => (
                <li key={f.id}>
                  <p data-no-translate className="text-sm text-slate-200 break-words">{f.text}</p>
                  <p className="text-[11px] text-slate-500 flex flex-wrap gap-x-2">
                    <span>{FRICTION_META[f.kind].label}</span>
                    {f.tag?.type === "checkpoint" && <span>Mid-Flight Note</span>}
                    {f.tag?.type === "step" && <span data-no-translate>{stepTitle(f.tag.stepId)}</span>}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-600">—</p>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 text-sm">
        <div className="space-y-1">
          <div className="text-[11px] text-slate-500 font-subheading">Root Cause</div>
          <div className="text-slate-200">{d?.rootCause ? ROOT_META[d.rootCause].label : "—"}</div>
        </div>
        <div className="space-y-1">
          <div className="text-[11px] text-slate-500 font-subheading">Next-Run Rule</div>
          {d?.nextRunRule ? <div data-no-translate className="text-slate-200 break-words">{d.nextRunRule}</div> : <div className="text-slate-600">—</div>}
        </div>
      </div>

      {st.extended > 0 && goal.extensions && (
        <p className="text-[11px] text-slate-500 font-mono">
          {`Timeline widened from ${formatDay(goal.extensions[0].from)} to ${formatDay(goal.extensions[goal.extensions.length - 1].to)}`}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={onEdit} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs border border-white/10 text-slate-300 hover:border-white/25">
          <Pencil className="w-3.5 h-3.5" />
          Edit the debrief
        </button>
        {d?.crucibleSentAt ? (
          <span className="text-[11px] text-slate-500 font-mono">{`Sent to The Inner Crucible on ${formatDay(d.crucibleSentAt.slice(0, 10))}`}</span>
        ) : (
          <button onClick={onSendToCrucible} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs border border-amber-200/25 text-amber-100 hover:bg-amber-200/10">
            <Send className="w-3.5 h-3.5" />
            Send to The Inner Crucible
          </button>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] px-3 py-3">
      <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">{label}</div>
      <div className="mt-1 text-base text-slate-100 font-mono">{value}</div>
      {sub && <div className="text-[11px] text-slate-500 font-mono">{sub}</div>}
    </div>
  );
}
