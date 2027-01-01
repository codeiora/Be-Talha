"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import {
  Orbit,
  Plus,
  Minus,
  Star,
  Pencil,
  Trash2,
  Clock,
  Link2,
  Check,
  Moon,
  AlertTriangle,
} from "lucide-react";
import { MonthlyOrbitGoal, WeeklySprintGoal } from "@/types/milestones";
import {
  MONTH_NAMES,
  ORBIT_LAYERS,
  WEIGHT_META,
  STALE_AFTER_MS,
  computeOrbitProgress,
  daysInMonth,
  linkedSprintsFor,
  monthElapsed,
  monthIndex,
  newId,
  overallProgress,
  relativeTimeBn,
  toBn,
  freezeOrbit,
} from "@/lib/monthlyOrbits";
import { OrbitEditorModal, OrbitDraft } from "../modals/OrbitEditorModal";
import { EclipseReviewModal, ReviewDecision } from "../modals/EclipseReviewModal";
import { YearAtAGlance } from "./YearAtAGlance";

interface MonthlyOrbitsTabProps {
  monthlyGoals: MonthlyOrbitGoal[];
  weeklyGoals: WeeklySprintGoal[];
  /** relink: old orbit id → new orbit id, so weekly sprints follow a carried orbit (E5) */
  onSaveOrbits: (orbits: MonthlyOrbitGoal[], relink?: Record<string, string>) => void;
  onToggleSprint: (sprintId: string) => void;
  /** Today's local date (YYYY-MM-DD); changes at midnight so the month rolls over on an open page (E3) */
  todayKey: string;
}

/** Days left in the month, counting today: the last day is 1 (E7) */
function daysRemaining(month: number, year: number, now: Date): number {
  return daysInMonth(month, year) - now.getDate() + 1;
}

function keyToDate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

// ---------------------------------------------------------------------------
// Thin golden progress ring
// ---------------------------------------------------------------------------
function OrbitRing({
  ratio,
  size = 64,
  stale,
  pulse,
  children,
}: {
  ratio: number;
  size?: number;
  stale?: boolean;
  pulse?: number; // a new value plays a ripple
  children?: React.ReactNode;
}) {
  const stroke = 3;
  const r = (size - stroke * 2) / 2;
  const c = 2 * Math.PI * r;
  const complete = ratio >= 1;
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <AnimatePresence>
        {pulse ? (
          <motion.span
            key={pulse}
            className="absolute inset-0 rounded-full border-2 border-amber-300"
            initial={{ scale: 0.8, opacity: 0.9 }}
            animate={{ scale: 1.7, opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
        ) : null}
      </AnimatePresence>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="orbit-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="55%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stale ? "rgba(148,163,184,0.55)" : "url(#orbit-gold)"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - ratio) }}
          transition={{ type: "spring", stiffness: 60, damping: 16 }}
          style={{ filter: complete ? "drop-shadow(0 0 6px rgba(251,191,36,0.9))" : undefined }}
        />
      </svg>
      {/* small satellite riding the end of the ring */}
      {!stale && ratio > 0 && ratio < 1 && (
        <motion.div
          className="absolute inset-0"
          initial={{ rotate: 0 }}
          animate={{ rotate: ratio * 360 }}
          transition={{ type: "spring", stiffness: 60, damping: 16 }}
        >
          <span
            className="absolute left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-amber-200 shadow-[0_0_8px_#fbbf24]"
            style={{ top: stroke / 2 - 0.5 }}
          />
        </motion.div>
      )}
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Horizon Bar (header with Orbital Drift)
// ---------------------------------------------------------------------------
function HorizonBar({
  month,
  year,
  orbits,
  sprints,
  onAdd,
  onReview,
  reviewEnabled,
  reviewHint,
  now,
}: {
  month: number;
  year: number;
  orbits: MonthlyOrbitGoal[];
  sprints: WeeklySprintGoal[];
  onAdd: () => void;
  onReview: () => void;
  reviewEnabled: boolean;
  reviewHint: string;
  now: Date;
}) {
  const daysLeft = daysRemaining(month, year, now);
  const elapsed = monthElapsed(month, year, now);
  const overall = overallProgress(orbits, sprints);
  const drift = overall - elapsed;
  const driftPct = Math.round(Math.abs(drift) * 100);
  const completed = orbits.filter((o) => computeOrbitProgress(o, sprints).ratio >= 1).length;
  const stalled = orbits.filter(
    (o) => computeOrbitProgress(o, sprints).ratio < 1 && Date.now() - (o.updatedAt ?? o.createdAt) > STALE_AFTER_MS
  ).length;

  let driftText = "Orbits are keeping pace with time";
  let driftTone = "text-amber-200";
  if (orbits.length === 0) {
    driftText = "No orbits yet";
    driftTone = "text-slate-400";
  } else if (drift >= 0.03) {
    driftText = `${toBn(driftPct)}% ahead of time`;
    driftTone = "text-emerald-300";
  } else if (drift <= -0.03) {
    driftText = `${toBn(driftPct)}% behind time`;
    driftTone = "text-rose-300";
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900/95 via-[#0d1631]/95 to-slate-950/95 border border-amber-500/25 p-5 sm:p-6 shadow-[0_0_40px_rgba(245,158,11,0.12)] backdrop-blur-xl"
    >
      {/* Ambient orbits */}
      <div className="pointer-events-none absolute -right-20 -top-24 w-72 h-72 rounded-full border border-amber-400/10 animate-spin-slow">
        <span className="absolute top-6 left-1/2 w-2 h-2 rounded-full bg-amber-300/80 shadow-[0_0_12px_#fbbf24]" />
      </div>
      <div
        className="pointer-events-none absolute -right-6 -top-10 w-44 h-44 rounded-full border border-cyan-300/10 animate-spin-slow"
        style={{ animationDirection: "reverse", animationDuration: "18s" }}
      >
        <span className="absolute bottom-3 left-1/3 w-1.5 h-1.5 rounded-full bg-cyan-200/80 shadow-[0_0_10px_#67e8f9]" />
      </div>

      <div className="relative flex flex-col lg:flex-row lg:items-center gap-5">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <OrbitRing ratio={overall} size={84}>
            <div className="text-center leading-none">
              <div className="text-lg font-badge text-amber-200">{toBn(Math.round(overall * 100))}%</div>
              <div className="text-[9px] text-slate-400 mt-0.5">Total</div>
            </div>
          </OrbitRing>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-badge tracking-wide bg-amber-500/10 text-amber-300 border border-amber-400/30">
                MONTHLY ORBITS
              </span>
              <span className="text-[11px] font-mono text-slate-400">{daysLeft <= 1 ? "Last day" : `${toBn(daysLeft)} days left`}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-heading text-white">
              {MONTH_NAMES[month]} <span className="text-amber-300/90">{year}</span>
            </h2>
            <p className="text-xs font-subheading text-slate-400">
              {toBn(orbits.length)} orbits · {toBn(completed)} complete
              {stalled > 0 && <span className="text-slate-300"> · {toBn(stalled)} stalled</span>}
            </p>
          </div>
        </div>

        <div className="flex gap-2 flex-shrink-0">
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            onClick={onAdd}
            className="flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-badge text-slate-950 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-400 shadow-[0_0_22px_rgba(245,158,11,0.35)]"
          >
            <Plus className="w-4 h-4" />
            Add Orbit
          </motion.button>
          <motion.button
            whileHover={reviewEnabled ? { y: -1 } : undefined}
            whileTap={reviewEnabled ? { scale: 0.96 } : undefined}
            onClick={reviewEnabled ? onReview : undefined}
            title={reviewHint}
            className={`flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm border transition ${
              reviewEnabled
                ? "text-amber-100 border-amber-400/40 bg-amber-500/10 hover:bg-amber-500/20"
                : "text-slate-500 border-white/10 bg-white/5 cursor-not-allowed"
            }`}
          >
            <Moon className="w-4 h-4" />
            Eclipse Review
          </motion.button>
        </div>
      </div>

      {/* Orbital Drift */}
      <div className="relative mt-5 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-badge tracking-wider text-slate-400">ORBITAL DRIFT</span>
          <motion.span
            key={driftText}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className={`font-subheading ${driftTone}`}
          >
            {driftText}
          </motion.span>
        </div>
        <div className="relative h-3 rounded-full bg-slate-950/80 border border-white/5">
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-amber-500/70 via-amber-300 to-yellow-200 shadow-[0_0_12px_rgba(251,191,36,0.5)]"
            initial={{ width: 0 }}
            animate={{ width: `${overall * 100}%` }}
            transition={{ type: "spring", stiffness: 50, damping: 15 }}
          />
          {/* where the month is now */}
          <motion.div
            className="absolute -top-1.5 -bottom-1.5 w-0.5 bg-white/80 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            initial={{ left: "0%" }}
            animate={{ left: `${elapsed * 100}%` }}
            transition={{ duration: 1.1, ease: "easeOut" }}
          >
            <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[9px] text-slate-300 whitespace-nowrap">Today</span>
          </motion.div>
        </div>
        <div className="flex justify-between text-[10px] text-slate-500">
          <span>{toBn(Math.round(elapsed * 100))}% of the month passed</span>
          <span>Progress {toBn(Math.round(overall * 100))}%</span>
        </div>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Orbit card
// ---------------------------------------------------------------------------
function OrbitCard({
  orbit,
  sprints,
  index,
  onChange,
  onEdit,
  onDelete,
  onTogglePrimary,
  onToggleSprint,
}: {
  orbit: MonthlyOrbitGoal;
  sprints: WeeklySprintGoal[];
  index: number;
  onChange: (o: MonthlyOrbitGoal) => void;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePrimary: () => void;
  onToggleSprint: (id: string) => void;
}) {
  const layer = ORBIT_LAYERS[orbit.layer ?? "anchor"];
  const weight = WEIGHT_META[orbit.weight ?? "medium"];
  const p = computeOrbitProgress(orbit, sprints);
  const linked = linkedSprintsFor(orbit.id, sprints);
  const complete = p.ratio >= 1;
  const stale = !complete && Date.now() - (orbit.updatedAt ?? orbit.createdAt) > STALE_AFTER_MS;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editingCount, setEditingCount] = useState(false);
  const [countInput, setCountInput] = useState("");
  const [floaters, setFloaters] = useState<{ id: number; text: string }[]>([]);
  const ringRef = useRef<HTMLDivElement>(null);
  const prevComplete = useRef(complete);

  // Ripple when a Gravity Link pulse happened recently (a linked weekly sprint was ticked)
  const [pulse, setPulse] = useState<number>(0);
  useEffect(() => {
    if (orbit.lastPulseAt && Date.now() - orbit.lastPulseAt < 120000) {
      const t = setTimeout(() => setPulse(orbit.lastPulseAt!), 350 + index * 80);
      return () => clearTimeout(t);
    }
  }, [orbit.lastPulseAt, index]);

  // Small golden burst when the orbit reaches 100%
  useEffect(() => {
    if (complete && !prevComplete.current && ringRef.current) {
      const rect = ringRef.current.getBoundingClientRect();
      confetti({
        particleCount: 50,
        spread: 60,
        startVelocity: 22,
        scalar: 0.7,
        colors: ["#fde68a", "#fbbf24", "#f59e0b", "#ffffff"],
        origin: {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        },
      });
    }
    prevComplete.current = complete;
  }, [complete]);

  const touch = (o: MonthlyOrbitGoal) => onChange({ ...o, updatedAt: Date.now() });

  const bump = (delta: number) => {
    const next = Math.max(0, (orbit.current ?? 0) + delta);
    if (next === orbit.current) return;
    touch({ ...orbit, current: next });
    const id = Date.now();
    setFloaters((f) => [...f, { id, text: delta > 0 ? `+${toBn(delta)}` : `−${toBn(-delta)}` }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 900);
  };

  // The box shows the same number as the card (own count + finished linked sprints),
  // so the typed total is turned back into the own count here (E4)
  const commitCount = () => {
    const typed = Math.round(Number(countInput));
    if (!Number.isNaN(typed)) {
      const n = Math.max(0, typed - p.linkedDone);
      if (n !== (orbit.current ?? 0)) touch({ ...orbit, current: n });
    }
    setEditingCount(false);
  };

  const toggleStep = (id: string) => {
    touch({
      ...orbit,
      steps: (orbit.steps ?? []).map((s) =>
        s.id === id ? { ...s, done: !s.done, doneAt: !s.done ? Date.now() : undefined } : s
      ),
    });
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 220, damping: 24, delay: index * 0.05 }}
      className={`group relative rounded-3xl p-5 space-y-4 border backdrop-blur-xl transition-colors ${
        orbit.isPrimary
          ? "md:col-span-2 bg-gradient-to-br from-amber-500/[0.08] via-slate-900/80 to-slate-950/90 border-amber-400/40 shadow-[0_0_35px_rgba(245,158,11,0.15)]"
          : complete
          ? "bg-slate-900/70 border-amber-400/30 shadow-[0_0_25px_rgba(245,158,11,0.1)]"
          : "bg-slate-900/70 border-white/10 hover:border-white/20"
      }`}
    >
      {/* Header row */}
      <div className="flex items-start gap-4">
        <div ref={ringRef}>
          <OrbitRing ratio={p.ratio} stale={stale} pulse={pulse} size={orbit.isPrimary ? 76 : 64}>
            {complete ? (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300 }}>
                <Check className="w-6 h-6 text-amber-300" />
              </motion.div>
            ) : (
              <span className={`text-sm font-badge ${stale ? "text-slate-400" : "text-amber-200"}`}>{toBn(p.percent)}%</span>
            )}
          </OrbitRing>
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-[10px] font-badge px-2 py-0.5 rounded-full border ${layer.chip}`}>
              {layer.label} · {layer.bengali}
            </span>
            <span
              className="flex items-center gap-0.5 text-[10px] px-2 py-0.5 rounded-full border border-white/10 text-slate-400"
              title={`Momentum Weight: ${weight.bengali}`}
            >
              {[1, 2, 3].map((n) => (
                <span key={n} className={`w-1 h-1 rounded-full ${n <= weight.factor ? "bg-amber-300" : "bg-slate-700"}`} />
              ))}
              <span className="ml-1">{weight.bengali}</span>
            </span>
            {orbit.isPrimary && (
              <span className="text-[10px] font-badge px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/40">
                PRIMARY FOCUS
              </span>
            )}
            {orbit.carriedFromId && (
              <span className="text-[10px] px-2 py-0.5 rounded-full border border-cyan-400/30 text-cyan-200 bg-cyan-500/10">
                Carried from last month
              </span>
            )}
            {stale && (
              <motion.span
                animate={{ opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 2.4, repeat: Infinity }}
                className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border border-slate-400/30 text-slate-300 bg-slate-500/10"
              >
                <AlertTriangle className="w-3 h-3" /> Stalled
              </motion.span>
            )}
          </div>
          <h3 className={`font-heading text-white leading-snug ${orbit.isPrimary ? "text-xl" : "text-base"}`}><span data-no-translate>{orbit.title}</span></h3>
          {orbit.notes && <p className="text-xs text-slate-400 font-subheading"><span data-no-translate>{orbit.notes}</span></p>}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition">
          <motion.button
            whileTap={{ scale: 0.8, rotate: 72 }}
            onClick={onTogglePrimary}
            title="Primary Focus"
            className="p-1.5 rounded-lg hover:bg-white/5"
          >
            <Star className={`w-4 h-4 ${orbit.isPrimary ? "fill-amber-400 text-amber-300" : "text-slate-500"}`} />
          </motion.button>
          <button onClick={onEdit} title="Edit" className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/5">
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}
            onMouseLeave={() => setConfirmDelete(false)}
            title="Delete"
            className={`p-1.5 rounded-lg transition ${
              confirmDelete ? "text-rose-200 bg-rose-500/20" : "text-slate-500 hover:text-rose-300 hover:bg-white/5"
            }`}
          >
            {confirmDelete ? <span className="text-[10px] px-0.5">Delete?</span> : <Trash2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Measure body */}
      {orbit.measure === "checklist" ? (
        <div className="space-y-1.5">
          {(orbit.steps ?? []).map((s) => (
            <motion.button
              key={s.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => toggleStep(s.id)}
              className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left bg-slate-950/50 border border-white/5 hover:border-amber-400/20 transition"
            >
              <motion.span
                animate={
                  s.done
                    ? { scale: [1, 1.25, 1], backgroundColor: "rgba(251,191,36,0.9)" }
                    : { scale: 1, backgroundColor: "rgba(0,0,0,0)" }
                }
                transition={{ duration: 0.3 }}
                className={`min-w-[18px] min-h-[18px] w-[18px] h-[18px] rounded-full border flex items-center justify-center ${
                  s.done ? "border-amber-300" : "border-slate-500"
                }`}
              >
                {s.done && <Check className="w-3 h-3 text-slate-950" strokeWidth={3} />}
              </motion.span>
              <span className={`text-sm transition ${s.done ? "text-slate-500 line-through" : "text-slate-200"}`}><span data-no-translate>{s.title}</span></span>
            </motion.button>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => bump(-1)}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/5 border border-white/10 text-slate-300 hover:text-white"
            aria-label="Decrease"
          >
            <Minus className="w-4 h-4" />
          </motion.button>
          <div className="relative flex-1 text-center">
            {editingCount ? (
              <input
                autoFocus
                type="number"
                value={countInput}
                onChange={(e) => setCountInput(e.target.value)}
                onBlur={commitCount}
                onKeyDown={(e) => e.key === "Enter" && commitCount()}
                className="w-24 mx-auto text-center rounded-xl bg-slate-950 border border-amber-400/40 outline-none py-1 text-lg font-badge text-amber-100"
              />
            ) : (
              <button
                onClick={() => {
                  setCountInput(String(p.done));
                  setEditingCount(true);
                }}
                title="Click to type the number"
                className="font-badge text-2xl text-white"
              >
                <motion.span key={p.done} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block">
                  {toBn(p.done)}
                </motion.span>
                <span className="text-slate-500 text-lg"> / {toBn(p.total)}</span>
                {orbit.unit && <span className="text-xs text-slate-400 font-subheading ml-1.5">{orbit.unit}</span>}
              </button>
            )}
            <AnimatePresence>
              {floaters.map((f) => (
                <motion.span
                  key={f.id}
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 0, y: -28 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.85 }}
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-1 text-sm font-badge text-amber-300"
                >
                  {f.text}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => bump(1)}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25 shadow-[0_0_12px_rgba(245,158,11,0.2)]"
            aria-label="Increase"
          >
            <Plus className="w-4 h-4" />
          </motion.button>
        </div>
      )}

      {/* Gravity Links */}
      {linked.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-badge tracking-wider text-indigo-300/80">
            <Link2 className="w-3 h-3" /> GRAVITY LINK · {toBn(p.linkedDone)}/{toBn(p.linkedTotal)} weekly sprints
          </div>
          <div className="flex flex-wrap gap-1.5">
            {linked.map((s) => (
              <motion.button
                key={s.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => onToggleSprint(s.id)}
                title="Tick the weekly sprint"
                className={`flex items-center gap-1.5 max-w-full rounded-full px-2.5 py-1 text-[11px] border transition ${
                  s.completed
                    ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-100"
                    : "border-white/10 text-slate-400 hover:text-slate-200"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    s.completed ? "bg-indigo-300 shadow-[0_0_6px_#a5b4fc]" : "bg-slate-600"
                  }`}
                />
                <span className={`truncate ${s.completed ? "line-through decoration-indigo-300/50" : ""}`}><span data-no-translate>{s.title}</span></span>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Telemetry footer */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-white/5">
        <span className={`flex items-center gap-1 ${stale ? "text-slate-300" : ""}`}>
          <Clock className="w-3 h-3" />
          {relativeTimeBn(orbit.updatedAt)}
        </span>
        {orbit.measure === "checklist" && (
          <span>
            {toBn(p.done)}/{toBn(p.total)} steps
          </span>
        )}
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Main tab
// ---------------------------------------------------------------------------
export function MonthlyOrbitsTab({ monthlyGoals, weeklyGoals, onSaveOrbits, onToggleSprint, todayKey }: MonthlyOrbitsTabProps) {
  const now = useMemo(() => keyToDate(todayKey), [todayKey]);
  const curMonth = now.getMonth();
  const curYear = now.getFullYear();
  const curIdx = monthIndex(curMonth, curYear);
  const daysLeft = daysRemaining(curMonth, curYear, now);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<MonthlyOrbitGoal | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);

  const active = useMemo(
    () =>
      monthlyGoals
        .filter((o) => monthIndex(o.month, o.year) === curIdx && !o.reviewStatus)
        .sort((a, b) => Number(!!b.isPrimary) - Number(!!a.isPrimary) || a.createdAt - b.createdAt),
    [monthlyGoals, curIdx]
  );
  const pendingPast = useMemo(
    () => monthlyGoals.filter((o) => monthIndex(o.month, o.year) < curIdx && !o.reviewStatus),
    [monthlyGoals, curIdx]
  );
  const currentRef = useRef<HTMLDivElement>(null);

  // The Eclipse Review covers the oldest unreviewed past month, or this month during its last 3 days
  const reviewTarget = useMemo(() => {
    if (pendingPast.length > 0) {
      const k = Math.min(...pendingPast.map((o) => monthIndex(o.month, o.year)));
      return { idx: k, orbits: pendingPast.filter((o) => monthIndex(o.month, o.year) === k) };
    }
    if (daysLeft <= 3 && active.length > 0) return { idx: curIdx, orbits: active };
    return null;
  }, [pendingPast, active, daysLeft, curIdx]);

  const carryIdx = reviewTarget ? Math.max(reviewTarget.idx + 1, curIdx) : curIdx;
  const carryLabel = `${MONTH_NAMES[carryIdx % 12]} ${Math.floor(carryIdx / 12)}`;

  // Only one Primary Focus per month: making one primary clears it on the others of that month (E5)
  const withSinglePrimary = (list: MonthlyOrbitGoal[], keep: MonthlyOrbitGoal) =>
    keep.isPrimary
      ? list.map((g) =>
          g.id !== keep.id && g.isPrimary && !g.reviewStatus && g.month === keep.month && g.year === keep.year
            ? { ...g, isPrimary: false }
            : g
        )
      : list;
  const replace = (o: MonthlyOrbitGoal) =>
    onSaveOrbits(withSinglePrimary(monthlyGoals.map((g) => (g.id === o.id ? o : g)), o));

  const openNew = () => {
    setEditing(null);
    setEditorOpen(true);
  };

  const handleSave = (d: OrbitDraft) => {
    const layerCat = ORBIT_LAYERS[d.layer].category;
    if (editing) {
      replace({
        ...editing,
        title: d.title,
        notes: d.notes || undefined,
        layer: d.layer,
        category: layerCat,
        measure: d.measure,
        target: d.measure === "count" ? d.target : editing.target,
        current: editing.current ?? 0,
        unit: d.unit || undefined,
        steps: d.steps,
        weight: d.weight,
        isPrimary: d.isPrimary,
        updatedAt: Date.now(),
      });
    } else {
      const fresh: MonthlyOrbitGoal = {
        id: newId("orbit"),
        title: d.title,
        notes: d.notes || undefined,
        category: layerCat,
        layer: d.layer,
        month: curMonth,
        year: curYear,
        completed: false,
        progress: 0,
        measure: d.measure,
        target: d.measure === "count" ? d.target : undefined,
        current: 0,
        unit: d.unit || undefined,
        steps: d.steps,
        weight: d.weight,
        isPrimary: d.isPrimary,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      onSaveOrbits(withSinglePrimary([...monthlyGoals, fresh], fresh));
    }
    setEditorOpen(false);
    setEditing(null);
  };

  const handleReview = (decisions: Record<string, ReviewDecision>) => {
    if (!reviewTarget) return;
    const ts = Date.now();
    const carryMonth = carryIdx % 12;
    const carryYear = Math.floor(carryIdx / 12);
    const targetIds = new Set(reviewTarget.orbits.map((r) => r.id));
    const additions: MonthlyOrbitGoal[] = [];
    const relink: Record<string, string> = {};
    // A month can keep one Primary Focus; a carried primary stays primary only if that month has none yet (E5)
    let carryHasPrimary = monthlyGoals.some(
      (g) => g.isPrimary && !g.reviewStatus && g.month === carryMonth && g.year === carryYear
    );
    const updated = monthlyGoals.map((o) => {
      const d = decisions[o.id];
      if (!d || !targetIds.has(o.id)) return o;
      // The reviewed month keeps the result it had now, so later sprint ticks don't change it (E8)
      const frozenOrbit = freezeOrbit(o, weeklyGoals);
      if (d.status === "carried") {
        const newOrbitId = newId("orbit");
        relink[o.id] = newOrbitId;
        const primary = !!o.isPrimary && !carryHasPrimary;
        if (primary) carryHasPrimary = true;
        additions.push({
          ...o,
          isPrimary: primary,
          frozen: undefined,
          id: newOrbitId,
          month: carryMonth,
          year: carryYear,
          carriedFromId: o.id,
          reviewStatus: undefined,
          reviewedAt: undefined,
          lesson: undefined,
          lastPulseAt: undefined,
          createdAt: ts,
          updatedAt: ts,
        });
      }
      return { ...frozenOrbit, reviewStatus: d.status, reviewedAt: ts, lesson: d.lesson?.trim() || undefined, isPrimary: false };
    });
    // Weekly sprints linked to a carried orbit move with it, so their links aren't lost (E5/E11)
    onSaveOrbits([...updated, ...additions], relink);
    setReviewOpen(false);
  };

  const reviewHint = reviewTarget
    ? "Open the month-end review"
    : "Opens in the last 3 days of the month, or when last month's review is pending";

  return (
    <div className="space-y-6">
      <YearAtAGlance
        orbits={monthlyGoals}
        sprints={weeklyGoals}
        currentIdx={curIdx}
        reviewIdx={reviewTarget ? reviewTarget.idx : null}
        onOpenReview={() => setReviewOpen(true)}
        onJumpToCurrent={() => currentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
        onDeleteOrbit={(id) => onSaveOrbits(monthlyGoals.filter((g) => g.id !== id))}
      />

      <div ref={currentRef} className="scroll-mt-24">
      <HorizonBar
        month={curMonth}
        year={curYear}
        orbits={active}
        sprints={weeklyGoals}
        onAdd={openNew}
        onReview={() => setReviewOpen(true)}
        reviewEnabled={!!reviewTarget}
        reviewHint={reviewHint}
        now={now}
      />
      </div>

      {/* Pending review banner */}
      <AnimatePresence>
        {pendingPast.length > 0 && reviewTarget && (
          <motion.button
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onClick={() => setReviewOpen(true)}
            className="w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-left bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-400/30 hover:border-amber-400/50"
          >
            <motion.span animate={{ rotate: [0, -12, 12, 0] }} transition={{ duration: 2.5, repeat: Infinity }}>
              <Moon className="w-5 h-5 text-amber-300" />
            </motion.span>
            <span className="flex-1 text-sm text-amber-100 font-subheading">
              Eclipse Review pending for {toBn(reviewTarget.orbits.length)} orbits of {MONTH_NAMES[reviewTarget.idx % 12]}
            </span>
            <span className="text-xs font-badge text-amber-300">Open</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Active orbits */}
      {active.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-3xl border border-dashed border-amber-400/25 bg-slate-900/40 p-10 text-center space-y-4"
        >
          <div className="relative w-20 h-20 mx-auto">
            <div className="absolute inset-0 rounded-full border border-amber-400/30 animate-spin-slow">
              <span className="absolute -top-1 left-1/2 w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_10px_#fbbf24]" />
            </div>
            <Orbit className="absolute inset-0 m-auto w-8 h-8 text-amber-300/80" />
          </div>
          <div>
            <h3 className="text-lg font-heading text-white">This month&apos;s orbit is still empty</h3>
            <p className="text-xs text-slate-400 font-subheading mt-1">Add what you want to achieve this month, one at a time.</p>
          </div>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-badge text-slate-950 bg-gradient-to-r from-amber-300 to-yellow-400"
          >
            <Plus className="w-4 h-4" /> Add Your First Orbit
          </motion.button>
        </motion.div>
      ) : (
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence mode="popLayout">
            {active.map((o, i) => (
              <OrbitCard
                key={o.id}
                orbit={o}
                sprints={weeklyGoals}
                index={i}
                onChange={replace}
                onEdit={() => {
                  setEditing(o);
                  setEditorOpen(true);
                }}
                onDelete={() => onSaveOrbits(monthlyGoals.filter((g) => g.id !== o.id))}
                onTogglePrimary={() => replace({ ...o, isPrimary: !o.isPrimary })}
                onToggleSprint={onToggleSprint}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <OrbitEditorModal
        open={editorOpen}
        editing={editing}
        onClose={() => {
          setEditorOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />

      {reviewTarget && (
        <EclipseReviewModal
          open={reviewOpen}
          month={reviewTarget.idx % 12}
          year={Math.floor(reviewTarget.idx / 12)}
          orbits={reviewTarget.orbits}
          sprints={weeklyGoals}
          carryLabel={carryLabel}
          onClose={() => setReviewOpen(false)}
          onConfirm={handleReview}
        />
      )}
    </div>
  );
}
