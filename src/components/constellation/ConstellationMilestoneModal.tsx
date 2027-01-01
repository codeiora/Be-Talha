"use client";

import React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ConstellationMilestone } from "@/types/constellation";
import { X, Star, Sparkles, Calendar, ArrowUpRight } from "lucide-react";

interface ConstellationMilestoneModalProps {
  milestone: ConstellationMilestone | null;
  isOpen: boolean;
  onClose: () => void;
  yearlyHref?: string;
}

export function ConstellationMilestoneModal({
  milestone,
  isOpen,
  onClose,
  yearlyHref,
}: ConstellationMilestoneModalProps) {
  if (!isOpen || !milestone) return null;

  const pct = Math.round(milestone.progress ?? (milestone.completed ? 100 : 0));
  const isApex = milestone.wingSection === "apex";

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          transition={{ type: "spring", damping: 24, stiffness: 280 }}
          className="relative w-full max-w-xl bg-slate-900/95 border border-cyan-500/30 rounded-3xl p-6 sm:p-7 shadow-2xl shadow-cyan-950/60 z-10 overflow-hidden"
        >
          {/* Ambient Glow */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-[10px] font-mono tracking-widest uppercase px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                  {milestone.wingLabel}
                </span>
                <span className="text-[10px] font-mono tracking-wider text-slate-400">
                  {milestone.categoryLabel}
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-100 leading-snug">
                <span data-no-translate>{milestone.title}</span>
              </h3>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Description */}
          <p className="text-sm text-slate-300 leading-relaxed mb-6 bg-slate-950/50 p-4 rounded-2xl border border-white/5">
            <span data-no-translate>{milestone.description}</span>
          </p>

          {/* Progress */}
          <div className="mb-5">
            <div className="flex items-center justify-between text-xs font-mono mb-1.5">
              <span className="text-slate-400">{isApex ? "Overall Radiance" : "Yearly Progress"}</span>
              <span className={milestone.completed ? "text-amber-300 font-bold" : "text-cyan-300 font-bold"}>{pct}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-950 border border-white/5 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className={`h-full rounded-full ${
                  milestone.completed
                    ? "bg-gradient-to-r from-amber-400 to-yellow-300"
                    : "bg-gradient-to-r from-cyan-500 via-sky-400 to-amber-300"
                }`}
              />
            </div>
          </div>

          {/* Meta Info Pill Row */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/60 border border-white/5 text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              <span>{milestone.targetHorizon}</span>
            </div>

            {milestone.targetQuarter && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/60 border border-white/5 text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{milestone.targetQuarter}</span>
              </div>
            )}

            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
                milestone.completed
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                  : "bg-slate-950/60 border-white/5 text-slate-400"
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${milestone.completed ? "fill-amber-300" : ""}`} />
              <span>{milestone.completed ? "★ Ignited Star" : pct > 0 ? "Rising Star" : "○ Dormant Star"}</span>
            </div>
          </div>

          {yearlyHref && (
            <div className="mt-5 flex justify-end">
              <Link
                href={yearlyHref}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 hover:text-cyan-300 transition"
              >
                <span>Yearly Pillars</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
