"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { WeeklySprintGoal, MonthlyOrbitGoal, GoalCategory } from "@/types/milestones";
import { EditCategoriesButton } from "@/components/milestones/modals/CategoryManagerModal";
import { Layers, Sparkles, ArrowRight, Calendar, Check, Link2, Orbit, Plus, Trash2, X } from "lucide-react";
import { useMilestoneCategories } from "@/lib/milestoneCategories";

interface WeeklySprintsTabProps {
  weeklyGoals: WeeklySprintGoal[];
  monthlyOrbits?: MonthlyOrbitGoal[]; // this month's open orbits, for Gravity Link
  onToggleSprint?: (id: string) => void;
  onLinkSprint?: (id: string, orbitId: string | undefined) => void;
  onAddSprint?: (data: { title: string; category: GoalCategory; linkedMonthlyGoalId?: string }) => void;
  onDeleteSprint?: (id: string) => void;
  onNavigateToToday?: () => void;
}

export function WeeklySprintsTab({
  weeklyGoals,
  monthlyOrbits = [],
  onToggleSprint,
  onLinkSprint,
  onAddSprint,
  onDeleteSprint,
  onNavigateToToday,
}: WeeklySprintsTabProps) {
  const cats = useMilestoneCategories();
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<GoalCategory>("deen");
  const [newOrbitId, setNewOrbitId] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const closeAdd = () => {
    setIsAdding(false);
    setNewTitle("");
    setNewOrbitId("");
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || !onAddSprint) return;
    onAddSprint({ title, category: newCategory, linkedMonthlyGoalId: newOrbitId || undefined });
    closeAdd();
  };

  const handleToggle = (goal: WeeklySprintGoal) => {
    onToggleSprint?.(goal.id);
    const orbit = monthlyOrbits.find((o) => o.id === goal.linkedMonthlyGoalId);
    if (orbit && !goal.completed) {
      const id = Date.now();
      setToast({ id, text: orbit.title });
      setTimeout(() => setToast((t) => (t && t.id === id ? null : t)), 2600);
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900/90 via-[#0e172a]/95 to-slate-900/90 border border-indigo-500/20 p-5 sm:p-6 shadow-[0_0_30px_rgba(99,102,241,0.1)] backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium tracking-wide bg-indigo-500/10 text-indigo-300 border border-indigo-400/30">
                WEEKLY SPRINT HORIZON
              </span>
              <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Phase 2 Core Module
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-white flex items-center gap-2">
              Weekly Sprints &amp; Objectives
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Transform high-level monthly orbits into 7-day tactical commitments.
            </p>
          </div>

          {onAddSprint ? (
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-badge text-slate-950 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-400 shadow-[0_0_22px_rgba(245,158,11,0.35)] flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Sprint
            </motion.button>
          ) : (
            <div className="px-4 py-2 rounded-2xl bg-indigo-500/10 border border-indigo-400/30 text-indigo-200 text-xs font-mono flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span>Connected to Daily Sparks</span>
            </div>
          )}
        </div>
      </div>

      {/* Add Sprint form */}
      <AnimatePresence>
        {isAdding && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={handleAdd}
            className="p-5 rounded-2xl bg-slate-950/90 border border-amber-400/40 shadow-[0_0_24px_rgba(245,158,11,0.12)] space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-heading text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-300" />
                New Weekly Sprint
              </span>
              <button type="button" onClick={closeAdd} aria-label="Close" className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              autoFocus
              placeholder="What's the goal for this week?"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-sm font-subheading text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[11px] font-subheading text-slate-400 mb-1 flex items-center justify-between gap-1">
                  <span>Category</span>
                  <EditCategoriesButton className="!px-1.5 !py-0" />
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as GoalCategory)}
                  className="w-full bg-slate-900 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-subheading text-slate-200 focus:outline-none focus:border-amber-400"
                >
                  {cats.active.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              {monthlyOrbits.length > 0 && (
                <div>
                  <label className="text-[11px] font-subheading text-slate-400 block mb-1">Gravity Link (optional)</label>
                  <select
                    value={newOrbitId}
                    onChange={(e) => setNewOrbitId(e.target.value)}
                    className="w-full bg-slate-900 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-subheading text-slate-200 focus:outline-none focus:border-amber-400"
                  >
                    <option value="">Not linked to a monthly orbit</option>
                    {monthlyOrbits.filter((o) => !o.reviewStatus).map((o) => (
                      <option data-no-translate key={o.id} value={o.id}>
                        {o.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button type="button" onClick={closeAdd} className="px-3 py-1.5 rounded-xl text-xs font-subheading text-slate-400 hover:text-white">
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-badge text-xs shadow-md transition active:scale-95"
              >
                Add Sprint
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Weekly Goals */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
            Current Week Active Sprints ({weeklyGoals.length})
          </span>
          <span className="text-xs text-indigo-400">Connected to Daily Sparks</span>
        </div>

        {weeklyGoals.length === 0 && (
          <div className="p-8 rounded-2xl bg-slate-900/50 border border-dashed border-white/10 text-center space-y-3">
            <p className="text-sm text-slate-300 font-subheading">No sprints for this week yet.</p>
            {onAddSprint && (
              <button
                onClick={() => setIsAdding(true)}
                className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-badge text-slate-950 bg-gradient-to-r from-amber-300 to-yellow-400"
              >
                <Plus className="w-4 h-4" /> Add Your First Sprint
              </button>
            )}
          </div>
        )}

        {weeklyGoals.map((goal) => {
          const catMeta = cats.meta(goal.category);
          const shownProgress = goal.completed ? 100 : goal.progress;
          const linkedOrbit = monthlyOrbits.find((o) => o.id === goal.linkedMonthlyGoalId);
          return (
            <div
              key={goal.id}
              className={`p-5 rounded-2xl bg-slate-900/70 border transition space-y-3 ${
                goal.completed ? "border-indigo-400/30" : "border-white/10 hover:border-indigo-400/30"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                {onToggleSprint && (
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={() => handleToggle(goal)}
                    aria-label={goal.completed ? "Mark not done" : "Mark done"}
                    className={`mt-0.5 w-6 h-6 min-w-[24px] rounded-full border flex items-center justify-center transition ${
                      goal.completed
                        ? "bg-indigo-400 border-indigo-300 shadow-[0_0_12px_rgba(129,140,248,0.6)]"
                        : "border-slate-500 hover:border-indigo-300"
                    }`}
                  >
                    <AnimatePresence>
                      {goal.completed && (
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                          <Check className="w-3.5 h-3.5 text-slate-950" strokeWidth={3} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                )}
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${catMeta.bgLight} ${catMeta.color} ${catMeta.borderColor}`}
                    >
                      {catMeta.label}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      Week {goal.weekNumber} • {goal.year}
                    </span>
                  </div>
                  <h3 className={`text-base font-semibold transition ${goal.completed ? "text-slate-400 line-through" : "text-white"}`}>
                    <span data-no-translate>{goal.title}</span>
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className="text-xs font-mono font-bold text-indigo-300 px-2.5 py-1 rounded-xl bg-indigo-500/10 border border-indigo-400/30">
                    {shownProgress}%
                  </span>
                  {onDeleteSprint && (
                    <button
                      onClick={() => {
                        if (confirmDeleteId === goal.id) {
                          onDeleteSprint(goal.id);
                          setConfirmDeleteId(null);
                        } else {
                          setConfirmDeleteId(goal.id);
                        }
                      }}
                      onMouseLeave={() => setConfirmDeleteId((c) => (c === goal.id ? null : c))}
                      title="Delete"
                      className={`p-1.5 rounded-lg transition ${
                        confirmDeleteId === goal.id ? "text-rose-200 bg-rose-500/20" : "text-slate-500 hover:text-rose-300 hover:bg-white/5"
                      }`}
                    >
                      {confirmDeleteId === goal.id ? <span className="text-[10px] px-0.5">Delete?</span> : <Trash2 className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-white/5">
                <motion.div
                  className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full"
                  initial={false}
                  animate={{ width: `${shownProgress}%` }}
                  transition={{ type: "spring", stiffness: 70, damping: 16 }}
                />
              </div>

              {/* Gravity Link to a monthly orbit */}
              {onLinkSprint && (
                <div className="flex items-center gap-2 text-xs">
                  <Link2 className={`w-3.5 h-3.5 flex-shrink-0 ${linkedOrbit ? "text-amber-300" : "text-slate-500"}`} />
                  <span className="text-slate-400 flex-shrink-0">Gravity Link:</span>
                  <select
                    value={linkedOrbit ? linkedOrbit.id : ""}
                    onChange={(e) => onLinkSprint(goal.id, e.target.value || undefined)}
                    className="flex-1 min-w-0 truncate rounded-lg bg-slate-950/80 border border-white/10 focus:border-amber-400/40 outline-none px-2 py-1 text-slate-200"
                  >
                    <option value="">Not linked to a monthly orbit</option>
                    {monthlyOrbits.filter((o) => !o.reviewStatus).map((o) => (
                      <option data-no-translate key={o.id} value={o.id}>
                        {o.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Gravity pulse toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-3 rounded-2xl px-4 py-3 bg-slate-950/95 border border-amber-400/40 shadow-[0_0_30px_rgba(245,158,11,0.25)] backdrop-blur-xl max-w-[90vw]"
          >
            <span className="relative flex items-center justify-center w-8 h-8">
              <motion.span
                className="absolute inset-0 rounded-full border-2 border-amber-300"
                initial={{ scale: 0.6, opacity: 1 }}
                animate={{ scale: 1.6, opacity: 0 }}
                transition={{ duration: 1.1, repeat: 1 }}
              />
              <Orbit className="w-4 h-4 text-amber-300" />
            </span>
            <span className="text-xs text-amber-100 font-subheading truncate">
              Pulse sent to monthly orbit: <span className="text-white">{toast.text}</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Action to return to Today */}
      {onNavigateToToday && (
        <div className="p-4 rounded-2xl bg-slate-900/50 border border-white/5 flex items-center justify-between text-xs text-slate-400">
          <span>Manage today&apos;s linked actions in the Daily tab:</span>
          <button
            onClick={onNavigateToToday}
            className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-semibold transition"
          >
            Go to Today&apos;s Sparks
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
