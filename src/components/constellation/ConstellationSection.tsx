"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  Star,
  Compass,
  Layers,
  Award,
  BookOpen,
  ArrowUpRight,
} from "lucide-react";
import { ConstellationMilestone } from "@/types/constellation";
import { YearlyHorizonGoal, MonthlyOrbitGoal } from "@/types/milestones";
import {
  MILESTONES_STORAGE_KEY_YEARLY,
  MILESTONES_STORAGE_KEY_MONTHLY,
} from "@/lib/milestoneData";
import { buildYearlyConstellation, loadYearlyAndOrbits } from "@/lib/yearlyConstellation";
import { ConstellationSkyCanvas } from "./ConstellationSkyCanvas";
import { ConstellationMilestoneModal } from "./ConstellationMilestoneModal";

type ActiveTab = "canvas" | "codex";

export const YEARLY_PILLARS_HREF = "/milestones?section=yearly";

export function ConstellationSection() {
  const [goals, setGoals] = useState<YearlyHorizonGoal[]>([]);
  const [orbits, setOrbits] = useState<MonthlyOrbitGoal[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>("canvas");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Stars come from the Yearly Pillars in Celestial Milestones (read here, edited there)
  useEffect(() => {
    const read = () => {
      const data = loadYearlyAndOrbits();
      setGoals(data.goals);
      setOrbits(data.orbits);
    };
    read();
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === MILESTONES_STORAGE_KEY_YEARLY || e.key === MILESTONES_STORAGE_KEY_MONTHLY) read();
    };
    const onFocus = () => read();
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  // This year's pillars only; earlier years stay in Yearly Pillars under their own year (E9)
  const thisYear = new Date().getFullYear();
  const constellation = useMemo(
    () => buildYearlyConstellation(goals.filter((g) => (g.year ?? thisYear) === thisYear), orbits),
    [goals, orbits, thisYear]
  );
  const milestones = constellation.stars;
  const connections = constellation.connections;
  const selectedMilestone = milestones.find((m) => m.id === selectedId) || null;

  const completedMilestones = constellation.completedCount;
  const totalMilestones = constellation.goalsCount;
  const wingExpansionPct = constellation.overallPct;

  const openDetails = (m: ConstellationMilestone) => {
    setSelectedId(m.id);
    setIsMilestoneModalOpen(true);
  };

  // Group milestones by wing section for Codex view
  const groupedMilestones = useMemo(() => {
    return {
      apex: milestones.filter((m) => m.wingSection === "apex"),
      leftWing: milestones.filter((m) => m.wingSection === "left-wing"),
      rightWing: milestones.filter((m) => m.wingSection === "right-wing"),
      anchor: milestones.filter((m) => m.wingSection === "anchor"),
    };
  }, [milestones]);

  return (
    <section className="relative w-full max-w-5xl mx-auto px-4 sm:px-6 py-10 selection:bg-cyan-500/30">
      {/* 1. Header with Concept & Wing Expansion HUD */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-badge tracking-wider uppercase text-cyan-400 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span>Evolution of Goals • The Winged Morning Star</span>
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading text-slate-100 font-medium">
            The Constellation
          </h2>

          <p className="text-sm sm:text-base text-slate-300 mt-2 font-subheading max-w-2xl leading-relaxed">
            <strong className="text-cyan-300 font-medium">Concept:</strong>{" "}
            Transcending limitations to radiate one&apos;s own singular light across the cosmos.
            Rather than ordinary checklists, long-term aspirations are plotted across a celestial canvas.
            Each major breakthrough ignites a new star, gradually weaving your personal constellation.
          </p>
        </div>

        {/* HUD Card: Wing Expansion & Star Radiance */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="flex items-center gap-4 px-5 py-3.5 rounded-2xl bg-slate-900/90 border border-cyan-500/30 backdrop-blur-md shadow-xl shadow-cyan-950/40 self-start md:self-auto"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-950 to-slate-900 border border-cyan-400/40 flex items-center justify-center">
            <Star className="w-6 h-6 text-amber-300 fill-amber-300/40 animate-pulse" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-mono tracking-widest text-slate-400">
              Constellation Span
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-badge font-bold text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]">
                {wingExpansionPct}%
              </span>
              <span className="text-xs text-slate-400 font-mono">
                ({completedMilestones}/{totalMilestones} Stars)
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 2. Mode Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center p-1 rounded-2xl bg-slate-950/80 border border-white/10 backdrop-blur-md">
          <button
            onClick={() => setActiveTab("canvas")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition ${
              activeTab === "canvas"
                ? "bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-200 border border-cyan-400/40 shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Compass className="w-4 h-4 text-cyan-400" />
            <span>Sky Canvas</span>
          </button>

          <button
            onClick={() => setActiveTab("codex")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition ${
              activeTab === "codex"
                ? "bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-200 border border-cyan-400/40 shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Layers className="w-4 h-4 text-amber-400" />
            <span>Milestone Codex</span>
          </button>
        </div>

        <Link
          href={YEARLY_PILLARS_HREF}
          className="flex items-center gap-1 text-[11px] font-mono text-slate-500 hover:text-cyan-300 transition"
        >
          <span>Yearly Pillars</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 3. TAB CONTENT */}

      {/* 3.1 CANVAS MODE */}
      {activeTab === "canvas" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="w-full"
        >
          <ConstellationSkyCanvas
            milestones={milestones}
            connections={connections}
            selectedMilestoneId={selectedMilestone?.id || null}
            onSelectMilestone={openDetails}
            starCount={totalMilestones}
            ignitedCount={completedMilestones}
            radiance={wingExpansionPct}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((v) => !v)}
          />

          {/* Quick Guide & Concept footer */}
          <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-950/60 border border-white/5 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping opacity-75" />
              <span>
                Click a star to see its details. Drag and scroll to explore the cosmos.
              </span>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-300" /> Ignited Star
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full border border-slate-500" />{" "}
                Dormant Star
              </span>
            </div>
          </div>
        </motion.div>
      )}

      {/* 3.2 CODEX MODE: Grouped by Wing Structure */}
      {activeTab === "codex" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-8"
        >
          {/* APEX BEACON */}
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-amber-300 mb-3">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Beacon of Dawn • The Apex Shuktara</span>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {groupedMilestones.apex.map((m) => (
                <MilestoneCard
                  key={m.id}
                  milestone={m}
                  onSelect={() => openDetails(m)}
                />
              ))}
            </div>
          </div>

          {/* TWO WINGS SIDE BY SIDE */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* LEFT WING: Mind, Intellect & Creation */}
            <div>
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-300 mb-3">
                <BookOpen className="w-4 h-4 text-cyan-400" />
                <span>Left Wing: Mind, Intellect & Creation</span>
              </div>
              <div className="space-y-3">
                {groupedMilestones.leftWing.length === 0 && <EmptyWing />}
                {groupedMilestones.leftWing.map((m) => (
                  <MilestoneCard
                    key={m.id}
                    milestone={m}
                    onSelect={() => openDetails(m)}
                  />
                ))}
              </div>
            </div>

            {/* RIGHT WING: Discipline, Vitality & Character */}
            <div>
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-emerald-300 mb-3">
                <Award className="w-4 h-4 text-emerald-400" />
                <span>Right Wing: Discipline, Vitality & Character</span>
              </div>
              <div className="space-y-3">
                {groupedMilestones.rightWing.length === 0 && <EmptyWing />}
                {groupedMilestones.rightWing.map((m) => (
                  <MilestoneCard
                    key={m.id}
                    milestone={m}
                    onSelect={() => openDetails(m)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* ANCHOR & ROOTS */}
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-sky-400 mb-3">
              <Compass className="w-4 h-4 text-sky-400" />
              <span>The Root Foundation • Ground & Reference Point</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {groupedMilestones.anchor.length === 0 && <EmptyWing />}
              {groupedMilestones.anchor.map((m) => (
                <MilestoneCard
                  key={m.id}
                  milestone={m}
                  onSelect={() => openDetails(m)}
                />
              ))}
            </div>
          </div>
        </motion.div>
      )}
      {/* 4. DETAILS */}
      <ConstellationMilestoneModal
        milestone={selectedMilestone}
        isOpen={isMilestoneModalOpen}
        onClose={() => setIsMilestoneModalOpen(false)}
        yearlyHref={YEARLY_PILLARS_HREF}
      />
    </section>
  );
}

function EmptyWing() {
  return (
    <div className="p-4 rounded-2xl border border-dashed border-white/10 text-xs text-slate-500 font-mono">
      No stars here yet
    </div>
  );
}

/**
 * Card for Milestone Codex mode (details only)
 */
function MilestoneCard({
  milestone,
  onSelect,
}: {
  milestone: ConstellationMilestone;
  onSelect: () => void;
}) {
  const pct = Math.round(milestone.progress ?? (milestone.completed ? 100 : 0));
  return (
    <div
      onClick={onSelect}
      className={`group relative p-4 sm:p-5 rounded-2xl border backdrop-blur-md cursor-pointer transition-all duration-200 ${
        milestone.completed
          ? "bg-slate-950/60 border-amber-500/30 shadow-lg shadow-amber-950/20"
          : "bg-slate-900/50 border-white/5 hover:border-cyan-500/30 hover:bg-slate-900/80"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
              {milestone.categoryLabel}
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {milestone.targetHorizon}
            </span>
          </div>

          <h4
            className={`text-sm sm:text-base font-semibold transition ${
              milestone.completed
                ? "text-amber-200"
                : "text-slate-100 group-hover:text-cyan-200"
            }`}
          >
            <span data-no-translate>{milestone.title}</span>
          </h4>

          {milestone.description && (
            <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
              <span data-no-translate>{milestone.description}</span>
            </p>
          )}

          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-slate-950 border border-white/5 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  milestone.completed
                    ? "bg-gradient-to-r from-amber-400 to-yellow-300"
                    : "bg-gradient-to-r from-cyan-500 to-sky-400"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className={`text-[11px] font-mono ${milestone.completed ? "text-amber-300" : "text-slate-400"}`}>
              {pct}%
            </span>
          </div>
        </div>

        <div
          className={`p-2 rounded-xl ${
            milestone.completed
              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
              : "bg-slate-950/60 text-slate-500 border border-white/5"
          }`}
        >
          <Star
            className={`w-5 h-5 ${
              milestone.completed
                ? "fill-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]"
                : ""
            }`}
            style={!milestone.completed && pct > 0 ? { color: `rgba(103, 232, 249, ${0.35 + (pct / 100) * 0.6})` } : undefined}
          />
        </div>
      </div>
    </div>
  );
}
