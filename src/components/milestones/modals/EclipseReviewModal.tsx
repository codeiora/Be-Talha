"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRightCircle, Flame, Archive, CheckCircle2 } from "lucide-react";
import { MonthlyOrbitGoal, OrbitReviewStatus, WeeklySprintGoal } from "@/types/milestones";
import { MONTH_NAMES, MONTH_NAMES_BN, ORBIT_LAYERS, computeOrbitProgress, toBn } from "@/lib/monthlyOrbits";

export interface ReviewDecision {
  status: OrbitReviewStatus;
  lesson?: string;
}

interface EclipseReviewModalProps {
  open: boolean;
  month: number;
  year: number;
  orbits: MonthlyOrbitGoal[];
  sprints: WeeklySprintGoal[];
  carryLabel: string; // e.g. "January 2027"
  onClose: () => void;
  onConfirm: (decisions: Record<string, ReviewDecision>) => void;
}

const ACTIONS: { id: OrbitReviewStatus; label: string; sub: string; icon: React.ElementType; tone: string }[] = [
  {
    id: "carried",
    label: "Carry into Next Orbit",
    sub: "Moved to next month",
    icon: ArrowRightCircle,
    tone: "border-cyan-400/50 bg-cyan-500/10 text-cyan-100",
  },
  {
    id: "released",
    label: "Release to Crucible",
    sub: "Archived as a lesson",
    icon: Flame,
    tone: "border-rose-400/50 bg-rose-500/10 text-rose-100",
  },
  {
    id: "archived",
    label: "Archive Completed",
    sub: "Kept as complete",
    icon: Archive,
    tone: "border-amber-400/50 bg-amber-500/10 text-amber-100",
  },
];

export function EclipseReviewModal({
  open,
  month,
  year,
  orbits,
  sprints,
  carryLabel,
  onClose,
  onConfirm,
}: EclipseReviewModalProps) {
  const [mounted, setMounted] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, ReviewDecision>>({});

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    // Finished orbits default to "Archive Completed"; unfinished ones wait for a choice.
    const init: Record<string, ReviewDecision> = {};
    orbits.forEach((o) => {
      if (computeOrbitProgress(o, sprints).ratio >= 1) init[o.id] = { status: "archived" };
    });
    setDecisions(init);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const allChosen = orbits.every((o) => decisions[o.id]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6 bg-slate-950/90 backdrop-blur-xl overflow-y-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 240, damping: 24 }}
            className="relative w-full max-w-2xl my-auto rounded-3xl bg-gradient-to-b from-[#0b1128] to-slate-950 border border-amber-400/25 shadow-[0_0_60px_rgba(245,158,11,0.15)] p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                {/* Eclipse: a dark disc drifting across a golden sun */}
                <div className="relative w-12 h-12 flex-shrink-0">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-200 to-amber-500 shadow-[0_0_25px_rgba(251,191,36,0.7)]" />
                  <motion.div
                    className="absolute inset-0 rounded-full bg-slate-950 border border-slate-800"
                    animate={{ x: [-18, 0, 18] }}
                    transition={{ duration: 6, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
                  />
                </div>
                <div>
                  <div className="text-[11px] font-badge tracking-wider text-amber-400/90">ECLIPSE REVIEW</div>
                  <h3 className="text-xl font-heading text-white">
                    {MONTH_NAMES[month]} {year}
                    <span className="text-sm text-slate-400 font-subheading ml-2">({MONTH_NAMES_BN[month]})</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Choose a path for each orbit. Leaving one unfinished isn&apos;t failure, it&apos;s a lesson.
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-white/5 border border-white/10"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {orbits.map((o, i) => {
                const p = computeOrbitProgress(o, sprints);
                const complete = p.ratio >= 1;
                const layer = ORBIT_LAYERS[o.layer ?? "anchor"];
                const d = decisions[o.id];
                const actions = complete ? ACTIONS.filter((a) => a.id === "archived") : ACTIONS.filter((a) => a.id !== "archived");
                return (
                  <motion.div
                    key={o.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * i }}
                    className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className={`text-[10px] font-badge px-2 py-0.5 rounded-full border ${layer.chip}`}>
                          {layer.label} · {layer.bengali}
                        </span>
                        <h4 className="text-sm font-semibold text-white mt-1.5 truncate"><span data-no-translate>{o.title}</span></h4>
                      </div>
                      <div className={`text-sm font-badge flex items-center gap-1 ${complete ? "text-amber-300" : "text-slate-300"}`}>
                        {complete && <CheckCircle2 className="w-4 h-4" />}
                        {toBn(p.percent)}%
                      </div>
                    </div>

                    <div className={`grid gap-2 ${actions.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                      {actions.map((a) => {
                        const Icon = a.icon;
                        const active = d?.status === a.id;
                        return (
                          <motion.button
                            key={a.id}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => setDecisions((prev) => ({ ...prev, [o.id]: { status: a.id, lesson: prev[o.id]?.lesson } }))}
                            className={`flex items-center gap-2 rounded-xl px-3 py-2 border text-left transition ${
                              active ? a.tone : "border-white/10 text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            <Icon className="w-4 h-4 flex-shrink-0" />
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold">{a.label}</span>
                              <span className="block text-[11px] opacity-80">
                                {a.id === "carried" ? `${a.sub} (${carryLabel})` : a.sub}
                              </span>
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>

                    <AnimatePresence>
                      {d?.status === "released" && (
                        <motion.textarea
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          value={d.lesson ?? ""}
                          onChange={(e) =>
                            setDecisions((prev) => ({ ...prev, [o.id]: { status: "released", lesson: e.target.value } }))
                          }
                          rows={2}
                          placeholder="What did you learn from this? (optional)"
                          className="w-full rounded-xl bg-slate-950/70 border border-rose-400/20 focus:border-rose-400/50 outline-none px-3 py-2 text-sm text-white placeholder:text-slate-500 resize-none"
                        />
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-400">
                {toBn(Object.keys(decisions).filter((k) => orbits.some((o) => o.id === k)).length)} / {toBn(orbits.length)} decided
              </span>
              <motion.button
                whileTap={{ scale: allChosen ? 0.97 : 1 }}
                disabled={!allChosen}
                onClick={() => onConfirm(decisions)}
                className={`rounded-2xl px-5 py-2.5 text-sm font-badge transition ${
                  allChosen
                    ? "text-slate-950 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.35)]"
                    : "text-slate-500 bg-white/5 border border-white/10 cursor-not-allowed"
                }`}
              >
                Close the Month
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
