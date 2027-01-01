"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Compass,
  Star,
  Sparkles,
  Save,
  CheckCircle2,
  Calendar,
  Sun,
  Moon,
  Cloud,
  Flame,
  AlertTriangle,
  Clock,
  Heart,
  Plus,
  Trash2,
  HelpCircle,
  ShieldCheck,
  ChevronRight,
  BookOpen,
  ArrowRight,
  RefreshCw,
  Orbit,
} from "lucide-react";
import confetti from "canvas-confetti";
import {
  DailyNoteEntry,
  StateOfHeartType,
  ShukrParticleItem,
} from "@/types/milestones";
import { getTodayDateKey } from "@/lib/milestoneData";

interface DailyNotesTabProps {
  note: DailyNoteEntry; // the note of the day being viewed
  onSaveNote: (updated: DailyNoteEntry) => void;
  todayKey?: string;
  noteDates?: string[]; // days that have a saved note
  onChangeDate?: (dateKey: string) => void;
}

function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function prettyDate(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

// 5 Curated Divine Quranic Anchors for rapid selection or inspiration
const DIVINE_AYAH_PRESETS = [
  {
    text: "“And whoever relies upon Allah - then He is sufficient for him. Indeed, Allah will accomplish His purpose.”",
    source: "Surah At-Talaq: 3",
    label: "Tawakkul (Trust in Allah)",
  },
  {
    text: "“Indeed, with hardship comes ease.”",
    source: "Surah Ash-Sharh: 6",
    label: "Ease & Sabr",
  },
  {
    text: "“And be patient for the decision of your Lord, for indeed, you are in Our eyes.”",
    source: "Surah At-Tur: 48",
    label: "Steadfastness",
  },
  {
    text: "“Say: Indeed, my prayer, my rites of sacrifice, my living and my dying are for Allah, Lord of the worlds.”",
    source: "Surah Al-An'am: 162",
    label: "Ikhlas (Pure Devotion)",
  },
  {
    text: "“If you are grateful, I will surely increase you [in favor].”",
    source: "Surah Ibrahim: 7",
    label: "Shukr (Gratitude)",
  },
];

export function DailyNotesTab({ note, onSaveNote, todayKey = getTodayDateKey(), noteDates = [], onChangeDate }: DailyNotesTabProps) {
  // Every save stays on this note's own date, so another day's entry is never written over (A3)
  const noteDateKey = note.dateKey || todayKey;
  const isToday = noteDateKey === todayKey;
  // Default to 'all' so both columns are always balanced and visible with zero blank space
  const [activePhase, setActivePhase] = useState<"all" | "morning" | "evening">("all");

  // Morning Intent fields
  const [coreFocus, setCoreFocus] = useState(note.coreFocus || "");
  const [stateOfHeart, setStateOfHeart] = useState<StateOfHeartType>(
    note.stateOfHeart || "clear_sky"
  );
  const [spiritualAnchor, setSpiritualAnchor] = useState(
    note.spiritualAnchor || ""
  );

  // Evening Reflection fields
  const [realityCheckStatus, setRealityCheckStatus] = useState<
    "achieved" | "partial" | "missed"
  >(note.realityCheckStatus || "achieved");
  const [realityCheckNotes, setRealityCheckNotes] = useState(
    note.realityCheckNotes || ""
  );
  const [theEclipse, setTheEclipse] = useState(note.theEclipse || "");
  const [tomorrowsOrbit, setTomorrowsOrbit] = useState(
    note.tomorrowsOrbit || ""
  );

  // Divine Ayah companion
  const [ayahReminder, setAyahReminder] = useState(
    note.ayahReminder || DIVINE_AYAH_PRESETS[0].text
  );
  const [ayahSource, setAyahSource] = useState(
    note.ayahSource || DIVINE_AYAH_PRESETS[0].source
  );

  // Shukr & Light Particles
  const [shukrInput, setShukrInput] = useState("");
  const [shukrParticles, setShukrParticles] = useState<ShukrParticleItem[]>(() => {
    if (note.shukrParticles && note.shukrParticles.length > 0) {
      return note.shukrParticles;
    }
    if (note.shukr && note.shukr.trim()) {
      return [
        {
          id: "shukr-init-1",
          text: note.shukr.trim(),
          createdAt: Date.now(),
        },
      ];
    }
    return [];
  });

  const [isSaved, setIsSaved] = useState(false);

  // Sync state if prop changes externally
  useEffect(() => {
    setCoreFocus(note.coreFocus || "");
    if (note.stateOfHeart) setStateOfHeart(note.stateOfHeart);
    setSpiritualAnchor(note.spiritualAnchor || "");
    if (note.realityCheckStatus) setRealityCheckStatus(note.realityCheckStatus);
    setRealityCheckNotes(note.realityCheckNotes || "");
    setTheEclipse(note.theEclipse || "");
    setTomorrowsOrbit(note.tomorrowsOrbit || "");
    setAyahReminder(note.ayahReminder || DIVINE_AYAH_PRESETS[0].text);
    setAyahSource(note.ayahSource || DIVINE_AYAH_PRESETS[0].source);
    // An empty list is a real state too (the last particle was deleted), so it is synced as well
    if (Array.isArray(note.shukrParticles)) {
      setShukrParticles(note.shukrParticles);
    }
  }, [note]);

  // The whole note as it stands on screen (unsaved text included), with any changes on top.
  // Quick buttons use this too, so a tap never drops text that wasn't saved yet (A3)
  const buildNote = (overrides: Partial<DailyNoteEntry> = {}, customParticles?: ShukrParticleItem[]): DailyNoteEntry => {
    const particles = customParticles || shukrParticles;
    return {
      ...note,
      id: note.id || `note-${noteDateKey}`,
      dateKey: noteDateKey,
      coreFocus,
      stateOfHeart,
      spiritualAnchor,
      realityCheckStatus,
      realityCheckNotes,
      theEclipse,
      tomorrowsOrbit,
      ayahReminder,
      ayahSource,
      // With no particles left the old text is not brought back (A3)
      shukr: particles.map((p) => p.text).join(" • "),
      shukrParticles: particles,
      updatedAt: Date.now(),
      ...overrides,
    };
  };

  // Master Save Handler
  const handleSave = (customParticles?: ShukrParticleItem[]) => {
    onSaveNote(buildNote({}, customParticles));
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  // Add Shukr Particle with gold confetti celebration
  const handleAddShukrParticle = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!shukrInput.trim()) return;

    const newParticle: ShukrParticleItem = {
      id: `shukr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      text: shukrInput.trim(),
      createdAt: Date.now(),
    };

    const nextParticles = [newParticle, ...shukrParticles];
    setShukrParticles(nextParticles);
    setShukrInput("");

    // Trigger golden celestial particle confetti
    try {
      confetti({
        particleCount: 28,
        spread: 60,
        origin: { y: 0.7 },
        colors: ["#fbbf24", "#f59e0b", "#38bdf8", "#ffffff"],
        ticks: 200,
        gravity: 0.8,
      });
    } catch {
      // safe fallback if window/canvas not ready
    }

    handleSave(nextParticles);
  };

  // Delete a shukr particle
  const handleDeleteShukrParticle = (id: string) => {
    const filtered = shukrParticles.filter((p) => p.id !== id);
    setShukrParticles(filtered);
    handleSave(filtered);
  };

  // Quick select an Ayah preset
  const handleSelectAyahPreset = (preset: (typeof DIVINE_AYAH_PRESETS)[0]) => {
    setAyahReminder(preset.text);
    setAyahSource(preset.source);
    onSaveNote(buildNote({ ayahReminder: preset.text, ayahSource: preset.source }));
  };

  // Reusable Component: Morning Intent Card
  const renderMorningIntentCard = () => (
    <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-amber-500/25 space-y-5 shadow-[0_0_30px_rgba(245,158,11,0.08)] backdrop-blur-xl">
      <div className="flex items-center justify-between pb-3 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
            <Sun className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <h3 className="text-base font-bold font-heading text-white">
              Part 1: Morning Intent
            </h3>
            <p className="text-xs text-slate-400 font-subheading">
              Prepare the heart at the start of the day and take clear steps toward barakah.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono text-amber-300/90 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-400/20">
          3 min
        </span>
      </div>

      {/* Sub-item A: State of Heart */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold font-heading text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            State of Heart
          </label>
          <span className="text-[11px] font-subheading text-slate-400">
            How is your heart today?
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Full Moon */}
          <button
            type="button"
            onClick={() => {
              setStateOfHeart("full_moon");
              onSaveNote(buildNote({ stateOfHeart: "full_moon" }));
            }}
            className={`p-3 rounded-2xl border text-left transition flex flex-col items-center justify-center text-center gap-1.5 group ${
              stateOfHeart === "full_moon"
                ? "bg-emerald-500/20 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.25)] text-emerald-200"
                : "bg-slate-950/60 border-white/10 text-slate-400 hover:border-emerald-400/40 hover:text-slate-200"
            }`}
          >
            <span className="text-2xl group-hover:scale-110 transition-transform">
              🌕
            </span>
            <span className="text-xs font-bold font-heading">
              Full Moon
            </span>
            <span className="text-[10px] font-subheading text-slate-400">
              Calm & Steady
            </span>
          </button>

          {/* Clear Sky */}
          <button
            type="button"
            onClick={() => {
              setStateOfHeart("clear_sky");
              onSaveNote(buildNote({ stateOfHeart: "clear_sky" }));
            }}
            className={`p-3 rounded-2xl border text-left transition flex flex-col items-center justify-center text-center gap-1.5 group ${
              stateOfHeart === "clear_sky"
                ? "bg-cyan-500/20 border-cyan-400 shadow-[0_0_20px_rgba(56,189,248,0.25)] text-cyan-200"
                : "bg-slate-950/60 border-white/10 text-slate-400 hover:border-cyan-400/40 hover:text-slate-200"
            }`}
          >
            <span className="text-2xl group-hover:scale-110 transition-transform">
              🌌
            </span>
            <span className="text-xs font-bold font-heading">
              Clear Sky
            </span>
            <span className="text-[10px] font-subheading text-slate-400">
              Sharply Focused
            </span>
          </button>

          {/* Eclipse */}
          <button
            type="button"
            onClick={() => {
              setStateOfHeart("eclipse");
              onSaveNote(buildNote({ stateOfHeart: "eclipse" }));
            }}
            className={`p-3 rounded-2xl border text-left transition flex flex-col items-center justify-center text-center gap-1.5 group ${
              stateOfHeart === "eclipse"
                ? "bg-amber-500/20 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.25)] text-amber-200"
                : "bg-slate-950/60 border-white/10 text-slate-400 hover:border-amber-400/40 hover:text-slate-200"
            }`}
          >
            <span className="text-2xl group-hover:scale-110 transition-transform">
              🌑
            </span>
            <span className="text-xs font-bold font-heading">
              Eclipse
            </span>
            <span className="text-[10px] font-subheading text-slate-400">
              Scattered Mind
            </span>
          </button>

          {/* Nebula */}
          <button
            type="button"
            onClick={() => {
              setStateOfHeart("nebula");
              onSaveNote(buildNote({ stateOfHeart: "nebula" }));
            }}
            className={`p-3 rounded-2xl border text-left transition flex flex-col items-center justify-center text-center gap-1.5 group ${
              stateOfHeart === "nebula"
                ? "bg-violet-500/20 border-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.25)] text-violet-200"
                : "bg-slate-950/60 border-white/10 text-slate-400 hover:border-violet-400/40 hover:text-slate-200"
            }`}
          >
            <span className="text-2xl group-hover:scale-110 transition-transform">
              🌪️
            </span>
            <span className="text-xs font-bold font-heading">
              Nebula
            </span>
            <span className="text-[10px] font-subheading text-slate-400">
              Tired & Unsure
            </span>
          </button>
        </div>
      </div>

      {/* Sub-item B: Spiritual Anchor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold font-heading text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-emerald-400" />
            Spiritual Anchor (Preparation & Dua)
          </label>
          <span className="text-[11px] font-mono text-slate-500">
            Daily Munajat
          </span>
        </div>
        <textarea
          rows={3}
          value={spiritualAnchor}
          onChange={(e) => setSpiritualAnchor(e.target.value)}
          onBlur={() => handleSave()}
          placeholder="As I start today's work, how do I feel inside, and is there a special dua I want to ask my Creator for today?"
          className="w-full px-4 py-3 rounded-2xl bg-slate-950/70 border border-emerald-500/30 text-white placeholder-slate-500 text-xs sm:text-sm font-subheading leading-relaxed focus:outline-none focus:border-emerald-400 focus:shadow-[0_0_20px_rgba(16,185,129,0.15)] transition resize-none"
        />
      </div>
    </div>
  );

  // Reusable Component: Evening Reflection Card
  const renderEveningReflectionCard = () => (
    <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-indigo-500/25 space-y-5 shadow-[0_0_30px_rgba(99,102,241,0.08)] backdrop-blur-xl">
      <div className="flex items-center justify-between pb-3 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
            <Moon className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-base font-bold font-heading text-white">
              Part 2: Evening Muraqabah
            </h3>
            <p className="text-xs text-slate-400 font-subheading">
              Look back on the day&apos;s deeds and work with honest self-review and self-purification.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono text-indigo-300/90 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-400/20">
          5 min
        </span>
      </div>

      {/* Sub-item A: The Reality Check */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold font-heading text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            The Reality Check
          </label>
          <span className="text-[11px] font-subheading text-slate-400">
            Did I reach my North Star?
          </span>
        </div>

        {/* Status Toggle Buttons */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setRealityCheckStatus("achieved");
              onSaveNote(buildNote({ realityCheckStatus: "achieved" }));
            }}
            className={`p-2.5 rounded-xl border text-center text-xs font-bold font-heading transition flex items-center justify-center gap-1.5 ${
              realityCheckStatus === "achieved"
                ? "bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <span>🌟 Achieved</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRealityCheckStatus("partial");
              onSaveNote(buildNote({ realityCheckStatus: "partial" }));
            }}
            className={`p-2.5 rounded-xl border text-center text-xs font-bold font-heading transition flex items-center justify-center gap-1.5 ${
              realityCheckStatus === "partial"
                ? "bg-amber-500/20 border-amber-400 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.2)]"
                : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <span>⚖️ Partly</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRealityCheckStatus("missed");
              onSaveNote(buildNote({ realityCheckStatus: "missed" }));
            }}
            className={`p-2.5 rounded-xl border text-center text-xs font-bold font-heading transition flex items-center justify-center gap-1.5 ${
              realityCheckStatus === "missed"
                ? "bg-rose-500/20 border-rose-400 text-rose-200 shadow-[0_0_15px_rgba(244,63,94,0.2)]"
                : "bg-slate-950/60 border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <span>⏳ Missed / Blocked</span>
          </button>
        </div>

        <textarea
          rows={2}
          value={realityCheckNotes}
          onChange={(e) => setRealityCheckNotes(e.target.value)}
          onBlur={() => handleSave()}
          placeholder="If I didn't reach my North Star, what held me back?"
          className="w-full px-4 py-2.5 rounded-2xl bg-slate-950/70 border border-white/10 text-white placeholder-slate-500 text-xs sm:text-sm font-subheading leading-relaxed focus:outline-none focus:border-cyan-400 transition resize-none"
        />
      </div>

      {/* Sub-item B: The Eclipse */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold font-heading text-rose-300 uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            The Eclipse (Where I Stumbled)
          </label>
          <span className="text-[11px] font-subheading text-slate-400">
            Tazkiyah
          </span>
        </div>
        <textarea
          rows={2}
          value={theEclipse}
          onChange={(e) => setTheEclipse(e.target.value)}
          onBlur={() => handleSave()}
          placeholder="Where did I stumble today, in the struggle with my nafs or in my work, or where did I waste time?"
          className="w-full px-4 py-2.5 rounded-2xl bg-slate-950/70 border border-rose-500/25 text-white placeholder-slate-500 text-xs sm:text-sm font-subheading leading-relaxed focus:outline-none focus:border-rose-400 transition resize-none"
        />
      </div>

      {/* Sub-item C: Tomorrow's Orbit */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold font-heading text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
            <Orbit className="w-3.5 h-3.5 text-amber-400" />
            Tomorrow&apos;s Orbit (Pledge)
          </label>
          <span className="text-[11px] font-mono text-slate-400">
            One Promise
          </span>
        </div>
        <input
          type="text"
          value={tomorrowsOrbit}
          onChange={(e) => setTomorrowsOrbit(e.target.value)}
          onBlur={() => handleSave()}
          placeholder="Learning from today's mistakes, what is one small promise I make to myself for tomorrow?"
          className="w-full px-4 py-2.5 rounded-2xl bg-slate-950/70 border border-amber-500/25 text-white placeholder-slate-500 text-xs sm:text-sm font-subheading focus:outline-none focus:border-amber-400 transition"
        />
      </div>
    </div>
  );

  // Reusable Component: Divine Ayah Widget
  const renderAyahWidget = () => (
    <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#0c1322] to-slate-950 border border-amber-500/25 space-y-4 shadow-sm relative overflow-hidden">
      <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div>
            <h4 className="text-xs font-bold font-heading text-amber-200">
              Divine Ayah / Hadith
            </h4>
            <span className="text-[10px] text-slate-400 font-subheading">
              Today&apos;s light of inspiration
            </span>
          </div>
        </div>
        <span className="text-[11px] font-mono text-amber-400/80 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-400/20">
          {ayahSource}
        </span>
      </div>

      {/* Ayah Display / Edit */}
      <div className="relative p-4 rounded-2xl bg-black/40 border border-amber-400/20 text-center space-y-2">
        <p className="text-sm sm:text-base font-serif italic text-amber-100/90 leading-relaxed">
          {ayahReminder}
        </p>
        <p className="text-xs font-mono font-medium text-amber-400/90">
          — {ayahSource}
        </p>
      </div>

      {/* Quick Preset Selector Buttons */}
      <div className="space-y-1.5">
        <span className="text-[10px] font-mono uppercase text-slate-400 block">
          Quick Ayah Anchors:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {DIVINE_AYAH_PRESETS.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectAyahPreset(p)}
              className={`text-[11px] px-2.5 py-1 rounded-xl transition border flex items-center gap-1 ${
                ayahSource === p.source
                  ? "bg-amber-500/25 text-amber-200 border-amber-400/40 font-semibold"
                  : "bg-white/5 text-slate-400 border-white/5 hover:text-white hover:bg-white/10"
              }`}
            >
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // Reusable Component: Shukr Particles & Vault
  const renderShukrVault = () => (
    <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-b from-slate-900/90 to-slate-950/95 border border-amber-400/30 space-y-4 shadow-[0_0_35px_rgba(245,158,11,0.1)] relative overflow-hidden backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.25)]">
            <Heart className="w-4 h-4 fill-amber-400/40 text-amber-300" />
          </div>
          <div>
            <h3 className="text-base font-bold font-heading text-amber-200">
              Shukr Particles &amp; Vault
            </h3>
            <p className="text-xs text-slate-400 font-subheading">
              Each blessing you are grateful for today joins the constellation as a particle of light.
            </p>
          </div>
        </div>

        <div className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 font-mono text-xs flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>{shukrParticles.length} Light Particles</span>
        </div>
      </div>

      {/* Add Shukr Particle Input */}
      <form onSubmit={handleAddShukrParticle} className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={shukrInput}
            onChange={(e) => setShukrInput(e.target.value)}
            placeholder="Which blessing or gift are you most grateful for today?"
            className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-950/80 border border-amber-400/25 text-white placeholder-slate-500 text-xs sm:text-sm font-subheading focus:outline-none focus:border-amber-400 transition"
          />
          <button
            type="submit"
            disabled={!shukrInput.trim()}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 text-xs font-bold font-badge transition active:scale-95 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5 shadow-md shadow-amber-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Light</span>
          </button>
        </div>
      </form>

      {/* Glassmorphic Constellation Jar (Visualizing Particles) */}
      <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-2.5 max-h-56 overflow-y-auto">
        {shukrParticles.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-xs font-subheading flex flex-col items-center gap-1.5">
            <Sparkles className="w-5 h-5 text-amber-400/50" />
            <span>No light of gratitude saved yet. Write a blessing and submit it.</span>
          </div>
        ) : (
          shukrParticles.map((particle) => (
            <motion.div
              key={particle.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="p-3 rounded-xl bg-slate-900/90 border border-amber-400/20 flex items-start justify-between gap-3 group hover:border-amber-400/40 transition"
            >
              <div className="flex items-start gap-2.5 flex-1">
                <span className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 shadow-[0_0_8px_#fbbf24] flex-shrink-0 animate-pulse" />
                <p className="text-xs sm:text-sm font-subheading text-slate-200 leading-relaxed font-serif">
                  {particle.text}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteShukrParticle(particle.id)}
                className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition p-1"
                title="Delete particle"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* ========================================================
          1. HEADER BANNER & TIME-BASED HORIZON SWITCHER
         ======================================================== */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950/95 via-[#0c1427]/95 to-slate-950/95 border border-amber-500/25 p-5 sm:p-6 shadow-[0_0_40px_rgba(245,158,11,0.12)] backdrop-blur-2xl">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-52 h-52 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-10 w-44 h-44 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-medium tracking-wide bg-amber-500/15 text-amber-300 border border-amber-400/35 flex items-center gap-1.5 shadow-sm">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                DAILY LOG &amp; NOTES • SPIRITUAL NOTEBOOK
              </span>
              {/* Day switcher: earlier days' notes stay saved and can be opened here */}
              <span className="text-xs font-mono text-slate-400 flex items-center gap-1 bg-white/5 pl-1 pr-2 py-0.5 rounded-full border border-white/5">
                {onChangeDate && (
                  <button
                    type="button"
                    aria-label="Previous day"
                    onClick={() => onChangeDate(shiftDateKey(noteDateKey, -1))}
                    className="px-1.5 rounded-full hover:text-white hover:bg-white/10"
                  >
                    ‹
                  </button>
                )}
                <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                <span>{prettyDate(noteDateKey)}</span>
                {onChangeDate && !isToday && (
                  <button
                    type="button"
                    aria-label="Next day"
                    onClick={() => onChangeDate(shiftDateKey(noteDateKey, 1))}
                    className="px-1.5 rounded-full hover:text-white hover:bg-white/10"
                  >
                    ›
                  </button>
                )}
              </span>
              {onChangeDate && !isToday && (
                <button
                  type="button"
                  onClick={() => onChangeDate(todayKey)}
                  className="text-[11px] font-mono text-cyan-300 hover:text-cyan-200 px-2 py-0.5 rounded-full border border-cyan-400/30 bg-cyan-500/10"
                >
                  Today
                </button>
              )}
              {onChangeDate && noteDates.length > 0 && (
                <select
                  aria-label="Saved days"
                  value=""
                  onChange={(e) => e.target.value && onChangeDate(e.target.value)}
                  className="text-[11px] font-mono bg-slate-900/80 border border-white/10 rounded-full px-2 py-0.5 text-slate-300"
                >
                  <option value="">Saved days</option>
                  {[...noteDates].reverse().map((k) => (
                    <option key={k} value={k}>
                      {prettyDate(k)}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-white tracking-wide flex items-center gap-2.5">
              <span>The Cosmic Mirror</span>
              <span className="text-amber-400 text-lg font-normal font-sans opacity-85">
                (Spiritual Mirror)
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl font-subheading leading-relaxed">
              Set your North Star in the morning intent, check the state of your heart, and take a careful account of the nafs in a calm evening muraqabah.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Quick Phase Selector Pills */}
            <div className="p-1 rounded-2xl bg-slate-900/90 border border-white/10 flex items-center gap-1 shadow-inner">
              <button
                type="button"
                onClick={() => setActivePhase("all")}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                  activePhase === "all"
                    ? "bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 shadow-md font-bold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>All</span>
              </button>
              <button
                type="button"
                onClick={() => setActivePhase("morning")}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                  activePhase === "morning"
                    ? "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md font-bold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Morning</span>
              </button>
              <button
                type="button"
                onClick={() => setActivePhase("evening")}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                  activePhase === "evening"
                    ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-md font-bold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Evening</span>
              </button>
            </div>

            {/* Save Button */}
            <button
              onClick={() => handleSave()}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold font-badge transition active:scale-95 shadow-lg ${
                isSaved
                  ? "bg-emerald-500 text-slate-950 shadow-emerald-500/25"
                  : "bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 border border-amber-300/40 shadow-amber-500/20"
              }`}
            >
              {isSaved ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-slate-950" />
                  <span>Saved to Starlight</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 text-slate-950" />
                  <span>{isToday ? "Save Today's Log" : "Save This Day's Log"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================
          2. THE NORTH STAR (HERO FOCUS CARD)
          FIX: Moved badge to header row so it NEVER overlaps input text!
         ======================================================== */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-slate-900/90 to-slate-950/95 border-2 border-amber-400/40 p-5 sm:p-7 shadow-[0_0_35px_rgba(245,158,11,0.18)] backdrop-blur-xl group hover:border-amber-400/60 transition-all duration-300">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none group-hover:bg-amber-400/15 transition" />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {/* Pulsing Star Icon Badge */}
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.35)] relative">
                <Star className="w-6 h-6 text-amber-300 fill-amber-400 animate-pulse" />
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold font-heading text-amber-200 tracking-wide">
                    The North Star
                  </h3>
                  <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
                    Today&apos;s One Main Goal
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-subheading">
                  The single most important goal of the day, the one that moves Talha toward the final destination.
                </p>
              </div>
            </div>

            {/* Badges in the top-right header: NO OVERLAP WITH INPUT! */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-medium text-slate-400 bg-black/40 px-3 py-1 rounded-full border border-white/5 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                Non-negotiable Anchor
              </span>
              {coreFocus.trim() ? (
                <span className="text-[11px] font-mono text-amber-300 bg-amber-500/15 px-3 py-1 rounded-full border border-amber-400/30 inline-flex items-center gap-1.5 shadow-sm">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                  Locked in Starlight
                </span>
              ) : (
                <span className="text-[11px] font-mono text-slate-500 bg-white/5 px-2.5 py-1 rounded-full border border-white/5">
                  Awaiting Input
                </span>
              )}
            </div>
          </div>

          {/* North Star Input (Clear, unobstructed text area) */}
          <div className="relative">
            <input
              type="text"
              value={coreFocus}
              onChange={(e) => setCoreFocus(e.target.value)}
              onBlur={() => handleSave()}
              placeholder="What is the one most important goal that would make today a success?"
              className="w-full px-5 py-4 rounded-2xl bg-slate-950/80 border-2 border-amber-400/30 text-white placeholder-slate-500 text-sm sm:text-base font-subheading font-medium focus:outline-none focus:border-amber-400 focus:shadow-[0_0_25px_rgba(245,158,11,0.25)] transition duration-200"
            />
          </div>
        </div>
      </div>

      {/* ========================================================
          3. MAIN CONTENT 2-COLUMN BALANCED LAYOUT
          FIX: Both columns are ALWAYS populated! Zero blank spaces!
         ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* ====================================================
            COLUMN 1 (LEFT COLUMN)
           ==================================================== */}
        <div className="space-y-6">
          {activePhase === "morning" ? (
            // In Morning-only mode: Morning Intent card
            renderMorningIntentCard()
          ) : activePhase === "evening" ? (
            // In Evening-only mode: Evening Reflection on Left
            renderEveningReflectionCard()
          ) : (
            // In All mode: Morning Intent on Left + Divine Ayah
            <>
              {renderMorningIntentCard()}
              {renderAyahWidget()}
            </>
          )}
        </div>

        {/* ====================================================
            COLUMN 2 (RIGHT COLUMN)
            Always filled with rich content — NEVER BLANK!
           ==================================================== */}
        <div className="space-y-6">
          {activePhase === "morning" ? (
            // In Morning-only mode: Right column has Ayah Widget + Shukr Vault
            <>
              {renderAyahWidget()}
              {renderShukrVault()}
            </>
          ) : activePhase === "evening" ? (
            // In Evening-only mode: Right column has Shukr Vault + Ayah Widget
            <>
              {renderShukrVault()}
              {renderAyahWidget()}
            </>
          ) : (
            // In All mode: Right column has Evening Reflection + Shukr Vault
            <>
              {renderEveningReflectionCard()}
              {renderShukrVault()}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
