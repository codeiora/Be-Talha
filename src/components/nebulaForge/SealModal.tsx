"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus } from "lucide-react";
import type { ForgeDebrief, ForgeGoal, ForgeSeal, FrictionItem, FrictionKind, RootCause, ThenMatch } from "@/types/nebulaForge";
import { newForgeId } from "@/lib/nebulaForge/store";
import { FRICTION_KEYS, FRICTION_META, ROOT_KEYS, ROOT_META, THEN_KEYS, THEN_META } from "./meta";

const field =
  "w-full rounded-xl bg-slate-950/60 border border-white/10 focus:border-amber-300/50 focus:outline-none px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500";
const label = "text-[11px] font-subheading tracking-wide text-slate-400";
const chip = (on: boolean) =>
  `px-3 py-1.5 rounded-full text-xs border transition ${on ? "border-amber-300/60 bg-amber-300/10 text-amber-100" : "border-white/10 text-slate-300 hover:border-white/25"}`;

/**
 * Sealing a goal: how far "Then?" came true, what changed, and the Completion Debrief
 * (Friction Log, Root Cause, Next-Run Rule). Also used later to edit the debrief.
 */
export function SealModal({
  open,
  goal,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  goal: ForgeGoal;
  /** true when the goal is already sealed and only the debrief is being edited */
  editing: boolean;
  onClose: () => void;
  onSave: (seal: ForgeSeal, debrief: ForgeDebrief) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [thenMatch, setThenMatch] = useState<ThenMatch | null>(null);
  const [changed, setChanged] = useState("");
  const [friction, setFriction] = useState<FrictionItem[]>([]);
  const [fText, setFText] = useState("");
  const [fKind, setFKind] = useState<FrictionKind>("time");
  const [fTag, setFTag] = useState("");
  const [rootCause, setRootCause] = useState<RootCause | null>(null);
  const [rule, setRule] = useState("");

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    setThenMatch(goal.seal?.thenMatch ?? null);
    setChanged(goal.seal?.changed ?? "");
    setFriction(goal.debrief?.friction ?? []);
    setRootCause(goal.debrief?.rootCause ?? null);
    setRule(goal.debrief?.nextRunRule ?? "");
    setFText("");
    setFKind("time");
    setFTag("");
  }, [open, goal]);

  const addFriction = () => {
    const t = fText.trim();
    if (!t) return;
    const tag: FrictionItem["tag"] = fTag === "checkpoint" ? { type: "checkpoint" } : fTag ? { type: "step", stepId: fTag } : null;
    setFriction((f) => [...f, { id: newForgeId("fr"), text: t, kind: fKind, tag }]);
    setFText("");
    setFTag("");
  };

  const save = () => {
    // a line typed but not added yet still counts
    const pending = fText.trim()
      ? [...friction, { id: newForgeId("fr"), text: fText.trim(), kind: fKind, tag: (fTag === "checkpoint" ? { type: "checkpoint" } : fTag ? { type: "step", stepId: fTag } : null) as FrictionItem["tag"] }]
      : friction;
    onSave(
      { thenMatch, changed: changed.trim() },
      { friction: pending, rootCause, nextRunRule: rule.trim(), ...(goal.debrief?.crucibleSentAt ? { crucibleSentAt: goal.debrief.crucibleSentAt } : {}) }
    );
  };

  if (!mounted) return null;
  const stepTitle = (id: string) => goal.steps.find((s) => s.id === id)?.title ?? "";

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-start sm:items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-xl overflow-y-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-2xl my-auto rounded-3xl bg-gradient-to-b from-[#0c1224] to-[#060914] border border-amber-200/15 p-5 sm:p-7 space-y-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-badge tracking-[0.2em] text-amber-300/80">POST-FORGE SEAL</div>
                <h3 className="text-xl font-heading text-white mt-1">{editing ? "Edit the debrief" : "Seal the goal"}</h3>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-white/5 border border-white/10" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Then? */}
            <div className="space-y-2">
              <span className={label}>How far did &quot;Then?&quot; come true?</span>
              {goal.then.trim() && (
                <p data-no-translate className="text-sm text-slate-300 italic border-l border-amber-200/20 pl-3 whitespace-pre-line">
                  {goal.then}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {THEN_KEYS.map((k) => (
                  <button key={k} type="button" onClick={() => setThenMatch(thenMatch === k ? null : k)} className={chip(thenMatch === k)}>
                    {THEN_META[k].label}
                  </button>
                ))}
              </div>
              <textarea value={changed} onChange={(e) => setChanged(e.target.value)} rows={2} placeholder="What changed because of this goal" className={`${field} resize-y`} />
            </div>

            {/* Friction Log */}
            <div className="space-y-2">
              <span className={label}>Friction Log: where it got stuck</span>
              {friction.length > 0 && (
                <ul className="space-y-1.5">
                  {friction.map((f) => (
                    <li key={f.id} className="flex items-start gap-2 rounded-xl border border-white/[0.07] px-3 py-2">
                      <div className="flex-1 min-w-0">
                        <p data-no-translate className="text-sm text-slate-200 break-words">{f.text}</p>
                        <p className="text-[11px] text-slate-500 flex flex-wrap gap-x-2">
                          <span>{FRICTION_META[f.kind].label}</span>
                          {f.tag?.type === "checkpoint" && <span>Mid-Flight Note</span>}
                          {f.tag?.type === "step" && <span data-no-translate>{stepTitle(f.tag.stepId)}</span>}
                        </p>
                      </div>
                      <button type="button" onClick={() => setFriction((x) => x.filter((y) => y.id !== f.id))} aria-label="Remove" className="p-1 text-slate-500 hover:text-slate-200">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="rounded-2xl border border-dashed border-white/10 p-3 space-y-2">
                <input value={fText} onChange={(e) => setFText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addFriction()} placeholder="Where did you get stuck?" className={field} />
                <div className="flex flex-wrap items-center gap-2">
                  {FRICTION_KEYS.map((k) => (
                    <button key={k} type="button" onClick={() => setFKind(k)} className={chip(fKind === k)}>
                      {FRICTION_META[k].label}
                    </button>
                  ))}
                  <select value={fTag} onChange={(e) => setFTag(e.target.value)} className={`${field} w-auto max-w-[14rem] py-1.5 text-xs`} aria-label="Link to">
                    <option value="">No link</option>
                    {goal.checkpointNote && <option value="checkpoint">Mid-Flight Note</option>}
                    {goal.steps.map((s) => (
                      <option key={s.id} value={s.id} data-no-translate>
                        {s.title}
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={addFriction} disabled={!fText.trim()} className="ml-auto px-3 py-1.5 rounded-xl text-xs border border-white/15 text-slate-200 disabled:opacity-40 flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </div>
            </div>

            {/* Root Cause */}
            <div className="space-y-2">
              <span className={label}>Root Cause</span>
              <div className="flex flex-wrap gap-2">
                {ROOT_KEYS.map((k) => (
                  <button key={k} type="button" title={ROOT_META[k].hint} onClick={() => setRootCause(rootCause === k ? null : k)} className={chip(rootCause === k)}>
                    {ROOT_META[k].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Next-Run Rule */}
            <div className="space-y-1.5">
              <span className={label}>Next-Run Rule: one line for next time</span>
              <input value={rule} onChange={(e) => setRule(e.target.value)} maxLength={200} placeholder="e.g. Keep one easy step for tired days" className={field} />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm text-slate-300 border border-white/10 hover:border-white/25">
                Cancel
              </button>
              <button onClick={save} className="px-5 py-2 rounded-xl text-sm font-medium text-slate-950 bg-amber-200 hover:bg-amber-100 transition">
                {editing ? "Save changes" : "Seal the goal"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
