"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  YearlyHorizonGoal,
  MonthlyOrbitGoal,
  GoalCategory,
  CATEGORY_MAP,
} from "@/types/milestones";
import { Star, Sparkles, Plus, Pencil, Trash2, X, Check, Orbit, CircleDot } from "lucide-react";
import { yearlyProgress } from "@/lib/yearlyConstellation";

export interface YearlyGoalInput {
  title: string;
  vision: string;
  category: GoalCategory;
  pillar: string;
  progress: number;
  completed: boolean;
  linkedOrbitIds?: string[];
}

interface YearlyHorizonTabProps {
  yearlyGoals: YearlyHorizonGoal[];
  monthlyOrbits?: MonthlyOrbitGoal[];
  onAddYearly?: (data: YearlyGoalInput, year?: number) => void;
  onUpdateYearly?: (id: string, data: YearlyGoalInput) => void;
  onDeleteYearly?: (id: string) => void;
}

// Categories offered for a yearly pillar (the Crucible is a monthly-review state, not a pillar)
const PILLAR_CATEGORIES: GoalCategory[] = ["deen", "tazkiyah", "intellect", "body", "other"];

interface FormState {
  title: string;
  vision: string;
  category: GoalCategory;
  pillar: string;
  progress: number;
  completed: boolean;
  linkedOrbitIds: string[];
}

const EMPTY_FORM: FormState = {
  title: "",
  vision: "",
  category: "deen",
  pillar: "",
  progress: 0,
  completed: false,
  linkedOrbitIds: [],
};

export function YearlyHorizonTab({
  yearlyGoals: allYearlyGoals,
  monthlyOrbits = [],
  onAddYearly,
  onUpdateYearly,
  onDeleteYearly,
}: YearlyHorizonTabProps) {
  const canEdit = Boolean(onAddYearly || onUpdateYearly);
  const [formMode, setFormMode] = useState<string>("closed"); // "closed" | "add" | goal id
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // When the add/edit form opens, bring it into view
  useEffect(() => {
    if (formMode === "closed") return;
    const t = setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
    return () => clearTimeout(t);
  }, [formMode]);

  // Orbits that can be linked: not released in a month-end review
  // Each year's pillars are shown under that year (E9)
  const thisYear = new Date().getFullYear();
  const years = Array.from(new Set([thisYear, ...allYearlyGoals.map((g) => g.year ?? thisYear)])).sort();
  const [viewYear, setViewYear] = useState(thisYear);
  const yearlyGoals = allYearlyGoals.filter((g) => (g.year ?? thisYear) === viewYear);

  // Orbits that can be linked: not released in a month-end review, and not the old half of a carried orbit (E9)
  const linkableOrbits = monthlyOrbits.filter((o) => o.reviewStatus !== "released" && o.reviewStatus !== "carried");

  const selectedGoal = yearlyGoals.find((g) => g.id === selectedId) || null;
  const linkedMoonsFor = (id: string) => linkableOrbits.filter((o) => o.linkedYearlyGoalId === id);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setFormMode("add");
  };

  const openEdit = (goal: YearlyHorizonGoal) => {
    setForm({
      title: goal.title,
      vision: goal.vision || "",
      category: goal.category,
      pillar: goal.pillar || "",
      progress: Math.round(goal.progress || 0),
      completed: goal.completed,
      linkedOrbitIds: monthlyOrbits.filter((o) => o.linkedYearlyGoalId === goal.id).map((o) => o.id),
    });
    setFormMode(goal.id);
  };

  const closeForm = () => {
    setFormMode("closed");
    setForm(EMPTY_FORM);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) return;
    const data: YearlyGoalInput = {
      title,
      vision: form.vision.trim(),
      category: form.category,
      pillar: form.pillar.trim() || CATEGORY_MAP[form.category].label,
      progress: Math.max(0, Math.min(100, Math.round(form.progress))),
      completed: form.completed,
      linkedOrbitIds: form.linkedOrbitIds,
    };
    if (formMode === "add") onAddYearly?.(data, viewYear);
    else onUpdateYearly?.(formMode, data);
    setConfirmDeleteId(null);
    closeForm();
  };

  const toggleOrbit = (id: string) =>
    setForm((f) => ({
      ...f,
      linkedOrbitIds: f.linkedOrbitIds.includes(id)
        ? f.linkedOrbitIds.filter((x) => x !== id)
        : [...f.linkedOrbitIds, id],
    }));

  // Linked orbits decide the progress when any are picked
  const linkedPicked = linkableOrbits.filter((o) => form.linkedOrbitIds.includes(o.id));
  const autoPct =
    linkedPicked.length > 0
      ? Math.round(linkedPicked.reduce((a, o) => a + (o.completed ? 100 : o.progress || 0), 0) / linkedPicked.length)
      : null;

  const isEditing = formMode !== "closed" && formMode !== "add";

  const formEl = (
    <motion.form
      ref={formRef}
      key="yearly-form"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      onSubmit={handleSubmit}
      className="p-5 rounded-2xl bg-slate-950/90 border border-violet-400/40 shadow-[0_0_24px_rgba(139,92,246,0.15)] space-y-3"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-heading text-white flex items-center gap-2">
          <Star className="w-4 h-4 text-violet-300" />
          {isEditing ? "Edit Yearly Pillar" : "New Yearly Pillar"}
        </span>
        <button
          type="button"
          onClick={closeForm}
          aria-label="Close"
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <input
        type="text"
        autoFocus
        placeholder="What do you want to reach this year?"
        value={form.title}
        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-sm font-subheading text-white placeholder-slate-500 focus:outline-none focus:border-violet-400 transition"
      />

      <textarea
        rows={2}
        placeholder="Vision: what will it look like when it's done?"
        value={form.vision}
        onChange={(e) => setForm((f) => ({ ...f, vision: e.target.value }))}
        className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-sm font-subheading text-white placeholder-slate-500 focus:outline-none focus:border-violet-400 transition resize-none"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div>
          <label className="text-[11px] font-subheading text-slate-400 block mb-1">Category</label>
          <select
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as GoalCategory }))}
            className="w-full bg-slate-900 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-subheading text-slate-200 focus:outline-none focus:border-violet-400"
          >
            {PILLAR_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_MAP[c].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-subheading text-slate-400 block mb-1">Pillar name (optional)</label>
          <input
            type="text"
            placeholder={CATEGORY_MAP[form.category].label}
            value={form.pillar}
            onChange={(e) => setForm((f) => ({ ...f, pillar: e.target.value }))}
            className="w-full bg-slate-900 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-subheading text-slate-200 placeholder-slate-500 focus:outline-none focus:border-violet-400"
          />
        </div>
      </div>

      {linkableOrbits.length > 0 && (
        <div>
          <label className="text-[11px] font-subheading text-slate-400 block mb-1.5">
            Linked monthly orbits (optional)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {linkableOrbits.map((o) => {
              const on = form.linkedOrbitIds.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => toggleOrbit(o.id)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-subheading transition ${
                    on
                      ? "bg-violet-500/20 border-violet-400/50 text-violet-100"
                      : "bg-slate-900 border-white/10 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {on ? <Check className="w-3 h-3" /> : <Orbit className="w-3 h-3" />}
                  <span className="max-w-[220px] truncate"><span data-no-translate>{o.title}</span></span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between text-[11px] font-subheading text-slate-400 mb-1">
          <span>Yearly Progress</span>
          <span className="font-mono text-violet-300">{form.completed ? 100 : autoPct ?? form.progress}%</span>
        </div>
        {autoPct === null ? (
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={form.completed ? 100 : form.progress}
            disabled={form.completed}
            onChange={(e) => setForm((f) => ({ ...f, progress: Number(e.target.value) }))}
            className="w-full accent-violet-400 disabled:opacity-40"
          />
        ) : (
          <div className="text-[11px] text-slate-500 font-subheading">From linked monthly orbits</div>
        )}
      </div>

      <label className="flex items-center gap-2 text-xs font-subheading text-slate-300 cursor-pointer select-none w-fit">
        <input
          type="checkbox"
          checked={form.completed}
          onChange={(e) => setForm((f) => ({ ...f, completed: e.target.checked }))}
          className="accent-amber-400"
        />
        Reached this year
      </label>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button type="button" onClick={closeForm} className="px-3 py-1.5 rounded-xl text-xs font-subheading text-slate-400 hover:text-white">
          Cancel
        </button>
        <button
          type="submit"
          disabled={!form.title.trim()}
          className="px-4 py-1.5 rounded-xl bg-violet-400 hover:bg-violet-300 disabled:opacity-40 text-slate-950 font-badge text-xs shadow-md transition active:scale-95"
        >
          {isEditing ? "Save Changes" : "Add Pillar"}
        </button>
      </div>
    </motion.form>
  );

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900/90 via-[#0e172a]/95 to-slate-900/90 border border-violet-500/20 p-5 sm:p-6 shadow-[0_0_30px_rgba(139,92,246,0.1)] backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium tracking-wide bg-violet-500/10 text-violet-300 border border-violet-400/30">
                CELESTIAL HORIZON
              </span>
              <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                {years.length > 1 && (
                  <button
                    type="button"
                    aria-label="Previous year"
                    disabled={viewYear <= years[0]}
                    onClick={() => { setViewYear((y) => y - 1); setSelectedId(null); }}
                    className="px-1 rounded hover:text-white disabled:opacity-25"
                  >
                    ‹
                  </button>
                )}
                <span>{`The ${viewYear} Horizon`}</span>
                {years.length > 1 && (
                  <button
                    type="button"
                    aria-label="Next year"
                    disabled={viewYear >= Math.max(thisYear, years[years.length - 1])}
                    onClick={() => { setViewYear((y) => y + 1); setSelectedId(null); }}
                    className="px-1 rounded hover:text-white disabled:opacity-25"
                  >
                    ›
                  </button>
                )}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-white flex items-center gap-2">
              Yearly Horizons &amp; Life Pillars
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              The grand celestial landmarks that define your lifelong character and destiny.
            </p>
          </div>

          {canEdit ? (
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={openAdd}
              className="flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-badge text-slate-950 bg-gradient-to-r from-violet-300 via-violet-400 to-indigo-300 shadow-[0_0_22px_rgba(139,92,246,0.35)] flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Pillar
            </motion.button>
          ) : (
            <div className="px-4 py-2 rounded-2xl bg-violet-500/10 border border-violet-400/30 text-violet-200 text-xs font-mono flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span>Lifelong Blueprint</span>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>{formMode !== "closed" && formEl}</AnimatePresence>

      {yearlyGoals.length === 0 && formMode === "closed" && (
        <div className="p-8 rounded-2xl bg-slate-900/50 border border-dashed border-white/10 text-center space-y-3">
          <p className="text-sm text-slate-300 font-subheading">No yearly pillars yet.</p>
          {canEdit && (
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-badge text-slate-950 bg-gradient-to-r from-violet-300 to-indigo-300"
            >
              <Plus className="w-4 h-4" /> Add Your First Pillar
            </button>
          )}
        </div>
      )}

      {yearlyGoals.length > 0 && (
        <div className="relative overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_top,rgba(76,29,149,0.18),transparent_60%),radial-gradient(ellipse_at_bottom,rgba(8,47,73,0.25),transparent_55%)] bg-slate-950/70 border border-white/10 px-2 py-5 sm:px-4 sm:py-6">
          <div className="flex flex-wrap justify-center gap-y-5 sm:gap-y-7">
            {yearlyGoals.map((horizon) => (
              <PlanetSystem
                key={horizon.id}
                goal={horizon}
                moons={linkedMoonsFor(horizon.id)}
                info={yearlyProgress(horizon, monthlyOrbits)}
                selected={selectedId === horizon.id}
                onSelect={() => setSelectedId((cur) => (cur === horizon.id ? null : horizon.id))}
              />
            ))}
          </div>
        </div>
      )}

      {/* Details of the selected planet */}
      <AnimatePresence>
        {selectedGoal && formMode !== selectedGoal.id && (
          <PlanetDetails
            key={selectedGoal.id}
            goal={selectedGoal}
            moons={linkedMoonsFor(selectedGoal.id)}
            info={yearlyProgress(selectedGoal, monthlyOrbits)}
            confirmDelete={confirmDeleteId === selectedGoal.id}
            onClose={() => setSelectedId(null)}
            onEdit={onUpdateYearly ? () => openEdit(selectedGoal) : undefined}
            onDelete={
              onDeleteYearly
                ? () => {
                    if (confirmDeleteId === selectedGoal.id) {
                      onDeleteYearly(selectedGoal.id);
                      setConfirmDeleteId(null);
                      setSelectedId(null);
                    } else {
                      setConfirmDeleteId(selectedGoal.id);
                    }
                  }
                : undefined
            }
            onCancelDelete={() => setConfirmDeleteId(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ---- Planets & orbits -------------------------------------------------------

const PLANET_COLORS: Record<GoalCategory, { light: string; mid: string; dark: string; ring: string }> = {
  deen: { light: "#fde68a", mid: "#f59e0b", dark: "#78350f", ring: "#fbbf24" },
  tazkiyah: { light: "#fecdd3", mid: "#fb7185", dark: "#881337", ring: "#fb7185" },
  crucible: { light: "#fecdd3", mid: "#fb7185", dark: "#881337", ring: "#fb7185" },
  intellect: { light: "#a5f3fc", mid: "#22d3ee", dark: "#164e63", ring: "#38bdf8" },
  body: { light: "#a7f3d0", mid: "#34d399", dark: "#064e3b", ring: "#34d399" },
  other: { light: "#ddd6fe", mid: "#a78bfa", dark: "#4c1d95", ring: "#a78bfa" },
};

const GOLD = "#fbbf24";

function moonDone(o: MonthlyOrbitGoal) {
  return o.completed || (o.progress || 0) >= 100;
}

function PlanetSystem({
  goal,
  moons,
  info,
  selected,
  onSelect,
}: {
  goal: YearlyHorizonGoal;
  moons: MonthlyOrbitGoal[];
  info: { progress: number; completed: boolean };
  selected: boolean;
  onSelect: () => void;
}) {
  const c = PLANET_COLORS[goal.category] || PLANET_COLORS.other;
  const uid = goal.id.replace(/[^a-zA-Z0-9_-]/g, "");
  const size = 200;
  const cx = size / 2;
  const planetR = 30;
  const ringR = 38;
  const orbitR = 74;
  const circ = 2 * Math.PI * ringR;
  const pct = info.progress / 100;
  // Moons spaced evenly round the orbit; the whole orbit turns slowly
  const duration = 50 + moons.length * 6;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group w-1/2 lg:w-1/3 flex flex-col items-center rounded-3xl px-1 pb-3 pt-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60 ${
        selected ? "bg-white/[0.04] ring-1 ring-violet-400/40" : "hover:bg-white/[0.03]"
      }`}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[200px] aspect-square overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`pl-${uid}`} cx="35%" cy="32%" r="75%">
            <stop offset="0%" stopColor={c.light} />
            <stop offset="45%" stopColor={c.mid} />
            <stop offset="100%" stopColor={c.dark} />
          </radialGradient>
          <radialGradient id={`gl-${uid}`}>
            <stop offset="0%" stopColor={info.completed ? GOLD : c.mid} stopOpacity={info.completed ? 0.55 : 0.18 + pct * 0.25} />
            <stop offset="100%" stopColor={info.completed ? GOLD : c.mid} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Glow */}
        <circle cx={cx} cy={cx} r={info.completed ? 70 : 58} fill={`url(#gl-${uid})`} />

        {/* Orbit path */}
        {moons.length > 0 && (
          <circle cx={cx} cy={cx} r={orbitR} fill="none" stroke="rgba(148,163,184,0.25)" strokeWidth="1" strokeDasharray="2 5" />
        )}

        {/* Progress ring */}
        <circle cx={cx} cy={cx} r={ringR} fill="none" stroke="rgba(148,163,184,0.15)" strokeWidth="3" />
        <circle
          cx={cx}
          cy={cx}
          r={ringR}
          fill="none"
          stroke={info.completed ? GOLD : c.ring}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${circ * pct} ${circ}`}
          transform={`rotate(-90 ${cx} ${cx})`}
          style={{ filter: info.completed ? "drop-shadow(0 0 6px rgba(251,191,36,0.9))" : undefined }}
        />

        {/* Planet */}
        <circle
          cx={cx}
          cy={cx}
          r={planetR}
          fill={`url(#pl-${uid})`}
          stroke={info.completed ? GOLD : "rgba(255,255,255,0.15)"}
          strokeWidth={info.completed ? 1.5 : 1}
          className="transition-transform duration-300 origin-center group-hover:scale-105"
          style={{ transformBox: "fill-box" }}
        />
        <ellipse cx={cx - 9} cy={cx - 11} rx="9" ry="5" fill="white" opacity="0.18" transform={`rotate(-30 ${cx - 9} ${cx - 11})`} />

        {/* Moons */}
        {moons.length > 0 && (
          <g
            className="motion-safe:animate-[spin_var(--orbit-dur)_linear_infinite]"
            style={{ transformOrigin: `${cx}px ${cx}px`, ["--orbit-dur" as string]: `${duration}s` } as React.CSSProperties}
          >
            {moons.map((m, i) => {
              const angle = (i / moons.length) * Math.PI * 2 - Math.PI / 2;
              const x = cx + orbitR * Math.cos(angle);
              const y = cx + orbitR * Math.sin(angle);
              const done = moonDone(m);
              const p = Math.max(0, Math.min(100, m.progress || 0)) / 100;
              return (
                <g key={m.id}>
                  <title data-no-translate>{m.title}</title>
                  {done && <circle cx={x} cy={y} r="11" fill={GOLD} opacity="0.18" />}
                  <circle
                    cx={x}
                    cy={y}
                    r={done ? 6.5 : 5.5}
                    fill={done ? "#fde68a" : "#cbd5e1"}
                    fillOpacity={done ? 1 : 0.25 + p * 0.55}
                    stroke={done ? GOLD : "rgba(203,213,225,0.7)"}
                    strokeWidth="1"
                  />
                </g>
              );
            })}
          </g>
        )}
      </svg>

      <div className="mt-1 w-full px-1 text-center">
        <div
          className={`text-xs sm:text-sm font-semibold leading-snug line-clamp-2 ${
            info.completed ? "text-amber-200" : "text-slate-100 group-hover:text-violet-100"
          }`}
        >
          <span data-no-translate>{goal.title}</span>
        </div>
        <div className={`mt-0.5 text-[11px] font-mono ${info.completed ? "text-amber-300" : "text-slate-400"}`}>
          {info.progress}%
        </div>
      </div>
    </button>
  );
}

function PlanetDetails({
  goal,
  moons,
  info,
  confirmDelete,
  onClose,
  onEdit,
  onDelete,
  onCancelDelete,
}: {
  goal: YearlyHorizonGoal;
  moons: MonthlyOrbitGoal[];
  info: { progress: number; completed: boolean; linkedCount: number };
  confirmDelete: boolean;
  onClose: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onCancelDelete: () => void;
}) {
  const catMeta = CATEGORY_MAP[goal.category] || CATEGORY_MAP.other;
  const panelRef = useRef<HTMLDivElement>(null);
  // Bring the details into view (on a phone the planet can be far above them)
  useEffect(() => {
    const t = setTimeout(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
    return () => clearTimeout(t);
  }, [goal.id]);
  return (
    <motion.div
      ref={panelRef}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.2 }}
      className={`p-5 sm:p-6 rounded-2xl bg-slate-900/85 border backdrop-blur-md space-y-4 ${
        info.completed ? "border-amber-400/40" : "border-violet-400/30"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-lg leading-tight border ${catMeta.bgLight} ${catMeta.color} ${catMeta.borderColor}`}>
              {goal.pillar || catMeta.label}
            </span>
            {info.completed && (
              <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-lg border bg-amber-500/15 text-amber-300 border-amber-400/30">
                <Star className="w-3 h-3 fill-amber-300" />
                Reached this year
              </span>
            )}
          </div>
          <h3 className="text-lg sm:text-xl font-semibold text-white leading-snug"><span data-no-translate>{goal.title}</span></h3>
          {goal.vision && <p className="text-sm text-slate-400 leading-relaxed">{goal.vision}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 flex-shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div>
        <div className="flex justify-between text-xs font-mono text-slate-400 mb-1.5">
          <span>Yearly Progress</span>
          <span className={info.completed ? "text-amber-300 font-bold" : "text-violet-300 font-bold"}>{info.progress}%</span>
        </div>
        <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-white/5">
          <div
            className={`h-full rounded-full ${
              info.completed ? "bg-gradient-to-r from-amber-400 to-yellow-300" : "bg-gradient-to-r from-violet-500 to-indigo-400"
            }`}
            style={{ width: `${info.progress}%` }}
          />
        </div>
      </div>

      {moons.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500">Linked Monthly Orbits</div>
          {moons.map((m) => {
            const done = moonDone(m);
            const p = done ? 100 : Math.round(m.progress || 0);
            return (
              <div key={m.id} className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-950/60 border border-white/5">
                {done ? (
                  <Check className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
                ) : (
                  <CircleDot className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                )}
                <span className={`flex-1 min-w-0 text-xs sm:text-sm truncate ${done ? "text-amber-100" : "text-slate-200"}`}><span data-no-translate>{m.title}</span></span>
                <span className={`text-[11px] font-mono ${done ? "text-amber-300" : "text-slate-400"}`}>{p}%</span>
              </div>
            );
          })}
        </div>
      )}

      {(onEdit || onDelete) && (
        <div className="flex items-center justify-end gap-2 pt-1">
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              onMouseLeave={onCancelDelete}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-subheading transition ${
                confirmDelete ? "text-rose-100 bg-rose-500/25 border border-rose-400/40" : "text-slate-400 hover:text-rose-300 hover:bg-white/5"
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              {confirmDelete ? "Delete?" : "Delete"}
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-100 text-xs font-badge transition"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}
