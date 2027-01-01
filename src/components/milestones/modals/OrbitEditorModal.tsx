"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Hash, ListChecks, Star, Trash2, Orbit as OrbitIcon } from "lucide-react";
import { MonthlyOrbitGoal, MomentumWeight, OrbitLayer, OrbitMeasure, OrbitStep } from "@/types/milestones";
import { ORBIT_LAYERS, WEIGHT_META, newId } from "@/lib/monthlyOrbits";

export interface OrbitDraft {
  title: string;
  notes: string;
  layer: OrbitLayer;
  measure: OrbitMeasure;
  target: number;
  unit: string;
  steps: OrbitStep[];
  weight: MomentumWeight;
  isPrimary: boolean;
}

interface OrbitEditorModalProps {
  open: boolean;
  editing: MonthlyOrbitGoal | null;
  onClose: () => void;
  onSave: (draft: OrbitDraft) => void;
}

const EMPTY: OrbitDraft = {
  title: "",
  notes: "",
  layer: "anchor",
  measure: "count",
  target: 4,
  unit: "",
  steps: [],
  weight: "medium",
  isPrimary: false,
};

export function OrbitEditorModal({ open, editing, onClose, onSave }: OrbitEditorModalProps) {
  const [draft, setDraft] = useState<OrbitDraft>(EMPTY);
  const [stepInput, setStepInput] = useState("");
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setError("");
    setStepInput("");
    if (editing) {
      setDraft({
        title: editing.title,
        notes: editing.notes ?? "",
        layer: editing.layer ?? "anchor",
        measure: editing.measure ?? "count",
        target: editing.target ?? 4,
        unit: editing.unit ?? "",
        steps: editing.steps ?? [],
        weight: editing.weight ?? "medium",
        isPrimary: !!editing.isPrimary,
      });
    } else {
      setDraft(EMPTY);
    }
  }, [open, editing]);

  const set = <K extends keyof OrbitDraft>(k: K, v: OrbitDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const addStep = () => {
    const t = stepInput.trim();
    if (!t) return;
    set("steps", [...draft.steps, { id: newId("step"), title: t, done: false }]);
    setStepInput("");
  };

  const submit = () => {
    if (!draft.title.trim()) return setError("Give the orbit a name.");
    if (draft.measure === "count" && (!draft.target || draft.target < 1)) return setError("The target number must be at least 1.");
    if (draft.measure === "checklist" && draft.steps.length === 0 && !stepInput.trim())
      return setError("Add at least one step.");
    const steps = stepInput.trim()
      ? [...draft.steps, { id: newId("step"), title: stepInput.trim(), done: false }]
      : draft.steps;
    onSave({ ...draft, title: draft.title.trim(), notes: draft.notes.trim(), unit: draft.unit.trim(), steps });
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-xl overflow-y-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="relative w-full max-w-lg my-auto rounded-3xl bg-gradient-to-b from-[#0d1530] to-slate-950 border border-amber-400/30 shadow-[0_0_60px_rgba(245,158,11,0.18)] p-5 sm:p-6 space-y-5"
          >
            {/* slowly spinning orbit ornament */}
            <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full border border-amber-400/10 animate-spin-slow">
              <span className="absolute top-3 left-1/2 w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_10px_#fbbf24]" />
            </div>

            <div className="flex items-start justify-between gap-3 relative">
              <div>
                <div className="text-[11px] font-badge tracking-wider text-amber-400/90 flex items-center gap-1.5">
                  <OrbitIcon className="w-3.5 h-3.5" />
                  {editing ? "EDIT ORBIT" : "ADD ORBIT"}
                </div>
                <h3 className="text-xl font-heading text-white mt-0.5">
                  {editing ? "Edit Orbit" : "New Monthly Orbit"}
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-white/5 border border-white/10"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-subheading text-slate-300">Target</label>
              <input
                autoFocus
                value={draft.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="e.g. Finish 4 books"
                className="w-full rounded-2xl bg-slate-900/80 border border-white/10 focus:border-amber-400/50 outline-none px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            {/* Layer */}
            <div className="space-y-1.5">
              <label className="text-xs font-subheading text-slate-300">Layer</label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(ORBIT_LAYERS) as OrbitLayer[]).map((id) => {
                  const m = ORBIT_LAYERS[id];
                  const active = draft.layer === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => set("layer", id)}
                      className={`relative rounded-2xl px-2 py-2.5 text-left border transition ${
                        active ? "border-transparent" : "border-white/10 hover:border-white/20"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="orbit-layer-pick"
                          className="absolute inset-0 rounded-2xl border"
                          style={{ borderColor: m.ring, boxShadow: `0 0 18px ${m.glow}`, background: `${m.glow.replace(/[\d.]+\)$/, "0.08)")}` }}
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        />
                      )}
                      <span className={`relative block text-sm font-heading ${m.text}`}>{m.label}</span>
                      <span className="relative block text-[11px] text-slate-400 leading-tight">{m.bengali}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Measure */}
            <div className="space-y-2">
              <label className="text-xs font-subheading text-slate-300">How it&apos;s measured</label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-900/80 border border-white/10">
                {([
                  { id: "count", label: "By count", icon: Hash },
                  { id: "checklist", label: "By steps", icon: ListChecks },
                ] as { id: OrbitMeasure; label: string; icon: React.ElementType }[]).map((o) => {
                  const active = draft.measure === o.id;
                  const Icon = o.icon;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => set("measure", o.id)}
                      className={`relative flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs transition ${
                        active ? "text-slate-950 font-semibold" : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="orbit-measure-pick"
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        />
                      )}
                      <Icon className="relative w-3.5 h-3.5" />
                      <span className="relative">{o.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {draft.measure === "count" ? (
                  <motion.div
                    key="count"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="grid grid-cols-2 gap-2"
                  >
                    <div>
                      <span className="text-[11px] text-slate-400">Target number</span>
                      <input
                        type="number"
                        min={1}
                        value={draft.target}
                        onChange={(e) => set("target", Math.max(0, Math.round(Number(e.target.value))))}
                        className="w-full rounded-xl bg-slate-900/80 border border-white/10 focus:border-amber-400/50 outline-none px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400">Unit (optional)</span>
                      <input
                        value={draft.unit}
                        onChange={(e) => set("unit", e.target.value)}
                        placeholder="books, pages, days"
                        className="w-full rounded-xl bg-slate-900/80 border border-white/10 focus:border-amber-400/50 outline-none px-3 py-2 text-sm text-white placeholder:text-slate-500"
                      />
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="checklist"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-2"
                  >
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      <AnimatePresence initial={false}>
                        {draft.steps.map((s, i) => (
                          <motion.div
                            key={s.id}
                            layout
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10, height: 0 }}
                            className="flex items-center gap-2 rounded-xl bg-slate-900/70 border border-white/5 px-3 py-1.5 text-sm text-slate-200"
                          >
                            <span className="text-[11px] font-mono text-amber-400/70 w-5">{i + 1}.</span>
                            <span className={`flex-1 truncate ${s.done ? "line-through text-slate-500" : ""}`}><span data-no-translate>{s.title}</span></span>
                            <button
                              type="button"
                              onClick={() => set("steps", draft.steps.filter((x) => x.id !== s.id))}
                              className="text-slate-500 hover:text-rose-300"
                              aria-label="Remove step"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={stepInput}
                        onChange={(e) => setStepInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addStep();
                          }
                        }}
                        placeholder="Type a new step and press Enter"
                        className="flex-1 rounded-xl bg-slate-900/80 border border-white/10 focus:border-amber-400/50 outline-none px-3 py-2 text-sm text-white placeholder:text-slate-500"
                      />
                      <button
                        type="button"
                        onClick={addStep}
                        className="px-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 hover:bg-amber-500/25"
                        aria-label="Add step"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Momentum weight */}
            <div className="space-y-1.5">
              <label className="text-xs font-subheading text-slate-300">Momentum Weight</label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(WEIGHT_META) as MomentumWeight[]).map((w) => {
                  const m = WEIGHT_META[w];
                  const active = draft.weight === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => set("weight", w)}
                      className={`rounded-xl py-2 border text-xs transition flex flex-col items-center gap-1 ${
                        active
                          ? "border-amber-400/50 bg-amber-500/10 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.18)]"
                          : "border-white/10 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <span className="flex gap-0.5">
                        {[1, 2, 3].map((n) => (
                          <span
                            key={n}
                            className={`w-1.5 h-1.5 rounded-full ${n <= m.factor ? (active ? "bg-amber-300" : "bg-slate-400") : "bg-slate-700"}`}
                          />
                        ))}
                      </span>
                      {m.bengali}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-subheading text-slate-300">Notes (optional)</label>
              <textarea
                value={draft.notes}
                onChange={(e) => set("notes", e.target.value)}
                rows={2}
                className="w-full rounded-2xl bg-slate-900/80 border border-white/10 focus:border-amber-400/50 outline-none px-4 py-2 text-sm text-white resize-none"
              />
            </div>

            {/* Primary focus */}
            <button
              type="button"
              onClick={() => set("isPrimary", !draft.isPrimary)}
              className={`w-full flex items-center gap-2 rounded-2xl px-4 py-2.5 border text-xs transition ${
                draft.isPrimary
                  ? "border-amber-400/50 bg-amber-500/10 text-amber-100"
                  : "border-white/10 text-slate-400 hover:text-slate-200"
              }`}
            >
              <motion.span animate={{ rotate: draft.isPrimary ? 72 : 0, scale: draft.isPrimary ? 1.15 : 1 }}>
                <Star className={`w-4 h-4 ${draft.isPrimary ? "fill-amber-400 text-amber-300" : ""}`} />
              </motion.span>
              Pin as Primary Focus
            </button>

            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0, x: [0, -4, 4, -2, 0] }}
                  exit={{ opacity: 0 }}
                  className="text-xs text-rose-300"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <div className="flex gap-2 pt-1">
              <button
                onClick={onClose}
                className="flex-1 rounded-2xl py-2.5 text-sm text-slate-300 bg-white/5 border border-white/10 hover:bg-white/10"
              >
                Cancel
              </button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={submit}
                className="flex-[2] rounded-2xl py-2.5 text-sm font-badge text-slate-950 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.35)]"
              >
                {editing ? "Save" : "Launch into Orbit"}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
