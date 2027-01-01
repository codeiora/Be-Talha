"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Anchor,
  Compass,
  Star,
  Sparkles,
  BookOpen,
  Layers,
  Orbit,
  Telescope,
  Eye,
  Trophy,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutDashboard,
  Flame,
} from "lucide-react";
import {
  MilestonePanelSection,
  TodaySparkGoal,
  DailyNoteEntry,
  WeeklySprintGoal,
  MonthlyOrbitGoal,
  YearlyHorizonGoal,
  MurakabaEntry,
  GoalCategory,
} from "@/types/milestones";
import {
  MILESTONES_STORAGE_KEY_TODAY,
  MILESTONES_STORAGE_KEY_NOTES,
  MILESTONES_STORAGE_KEY_NOTES_BY_DATE,
  MILESTONES_STORAGE_KEY_WEEKLY,
  MILESTONES_STORAGE_KEY_MONTHLY,
  MILESTONES_STORAGE_KEY_YEARLY,
  MILESTONES_STORAGE_KEY_MURAKABA,
  MILESTONES_STORAGE_KEY_ARCHIVED_XP,
  MILESTONES_STORAGE_KEY_ARCHIVED_MINUTES,
  MILESTONES_STORAGE_KEY_ARCHIVED_COUNT,
  cleanupOlderTasks,
  DEFAULT_TODAY_SPARKS,
  DEFAULT_DAILY_NOTE,
  DEFAULT_WEEKLY_SPRINTS,
  DEFAULT_MONTHLY_ORBITS,
  DEFAULT_YEARLY_HORIZONS,
  DEFAULT_MURAKABA_ENTRIES,
  getTodayDateKey,
  getCurrentWeekNumber,
} from "@/lib/milestoneData";
import { normalizeOrbit, withDerived, freezeOrbit, monthIndex } from "@/lib/monthlyOrbits";
import { readJSON, writeJSON, isArray, isObject, DATA_CHANGED_EVENT } from "@/lib/safeStorage";
import { useTodayKey } from "@/hooks/useTodayKey";
import { yearlyProgress } from "@/lib/yearlyConstellation";
import { DailyHorizonDashboard } from "./tabs/DailyHorizonDashboard";
import { TodaySparksTab } from "./tabs/TodaySparksTab";
import { DailyNotesTab } from "./tabs/DailyNotesTab";
import { WeeklySprintsTab } from "./tabs/WeeklySprintsTab";
import { MonthlyOrbitsTab } from "./tabs/MonthlyOrbitsTab";
import { YearlyHorizonTab, YearlyGoalInput } from "./tabs/YearlyHorizonTab";
import { MurakabaReviewTab } from "./tabs/MurakabaReviewTab";
import { StarlightVaultTab } from "./tabs/StarlightVaultTab";
import { DivineConstellationTab } from "./tabs/DivineConstellationTab";

interface MenuItem {
  id: MilestonePanelSection;
  label: string;
  icon: React.ElementType;
  badge?: string | number;
  badgeColor?: string;
}

export function MilestonesContainer() {
  const [activeSection, setActiveSection] = useState<MilestonePanelSection>("overview");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // A "Done" in the notification panel saves straight to storage; pick it up here (Notification module)
  useEffect(() => {
    const onData = (e: Event) => {
      if ((e as CustomEvent).detail?.key !== MILESTONES_STORAGE_KEY_TODAY) return;
      const r = readJSON<TodaySparkGoal[]>(MILESTONES_STORAGE_KEY_TODAY, [], isArray);
      if (r.status !== "ok") return;
      tasksRef.current = r.value;
      setTodayTasks(r.value);
    };
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, onData);
  }, []);

  // Open a section straight from a link, e.g. /milestones?section=yearly (used by the Constellation page)
  useEffect(() => {
    try {
      const section = new URLSearchParams(window.location.search).get("section");
      // any tab can be opened this way (the calendar and the notification panel link straight to one)
      const allowed: MilestonePanelSection[] = ["overview", "daily", "daily_notes", "weekly", "monthly", "yearly", "murakaba_review", "starlight_vault"];
      if (section && (allowed as string[]).includes(section)) setActiveSection(section as MilestonePanelSection);
    } catch {
      /* ignore */
    }
  }, []);

  // States
  const [todayTasks, setTodayTasks] = useState<TodaySparkGoal[]>([]);
  const [notesByDate, setNotesByDate] = useState<Record<string, DailyNoteEntry>>({});
  const [weeklyGoals, setWeeklyGoals] = useState<WeeklySprintGoal[]>([]);
  const [monthlyGoals, setMonthlyGoals] = useState<MonthlyOrbitGoal[]>([]);
  const [yearlyGoals, setYearlyGoals] = useState<YearlyHorizonGoal[]>([]);
  const [murakabaEntries, setMurakabaEntries] = useState<MurakabaEntry[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Latest values, so handlers called several times in a row (or from old closures) never overwrite each other
  const tasksRef = useRef<TodaySparkGoal[]>([]);
  const notesRef = useRef<Record<string, DailyNoteEntry>>({});
  const weeklyRef = useRef<WeeklySprintGoal[]>([]);
  const monthlyRef = useRef<MonthlyOrbitGoal[]>([]);
  const yearlyRef = useRef<YearlyHorizonGoal[]>([]);
  const muraRef = useRef<MurakabaEntry[]>([]);

  // The device's date, kept current while the app stays open (E3)
  const todayKey = useTodayKey();
  const [noteDate, setNoteDate] = useState<string>(todayKey);
  const lastTodayRef = useRef(todayKey);

  // ---- Persisting helpers (each updates ref, React state and storage together) ----
  const commitTasks = (next: TodaySparkGoal[]) => {
    tasksRef.current = next;
    setTodayTasks(next);
    writeJSON(MILESTONES_STORAGE_KEY_TODAY, next);
  };
  const commitNotes = (next: Record<string, DailyNoteEntry>) => {
    notesRef.current = next;
    setNotesByDate(next);
    writeJSON(MILESTONES_STORAGE_KEY_NOTES_BY_DATE, next);
  };
  const commitWeekly = (next: WeeklySprintGoal[]) => {
    weeklyRef.current = next;
    setWeeklyGoals(next);
    writeJSON(MILESTONES_STORAGE_KEY_WEEKLY, next);
  };
  const commitMonthly = (orbits: MonthlyOrbitGoal[], sprints: WeeklySprintGoal[] = weeklyRef.current) => {
    const derived = orbits.map((o) => withDerived(o, sprints));
    monthlyRef.current = derived;
    setMonthlyGoals(derived);
    writeJSON(MILESTONES_STORAGE_KEY_MONTHLY, derived);
  };
  const commitYearly = (next: YearlyHorizonGoal[]) => {
    yearlyRef.current = next;
    setYearlyGoals(next);
    writeJSON(MILESTONES_STORAGE_KEY_YEARLY, next);
  };
  const commitMura = (next: MurakabaEntry[]) => {
    muraRef.current = next;
    setMurakabaEntries(next);
    writeJSON(MILESTONES_STORAGE_KEY_MURAKABA, next);
  };

  // Completed sparks older than 7 days move into the archived totals (same XP rule as everywhere else)
  const archiveOldTasks = (tasks: TodaySparkGoal[]): TodaySparkGoal[] => {
    const { remainingTasks, archivedXP, archivedMinutes, archivedCount } = cleanupOlderTasks(tasks);
    if (archivedCount === 0) return tasks;
    const num = (k: string) => {
      const r = readJSON<number>(k, 0, (v) => typeof v === "number" && Number.isFinite(v));
      return r.value;
    };
    writeJSON(MILESTONES_STORAGE_KEY_ARCHIVED_XP, num(MILESTONES_STORAGE_KEY_ARCHIVED_XP) + archivedXP);
    writeJSON(MILESTONES_STORAGE_KEY_ARCHIVED_MINUTES, num(MILESTONES_STORAGE_KEY_ARCHIVED_MINUTES) + archivedMinutes);
    writeJSON(MILESTONES_STORAGE_KEY_ARCHIVED_COUNT, num(MILESTONES_STORAGE_KEY_ARCHIVED_COUNT) + archivedCount);
    return remainingTasks;
  };

  // 1. Load from localStorage — each key on its own, so one broken key never hides the rest (A6)
  useEffect(() => {
    // Today's sparks
    const today = readJSON<TodaySparkGoal[]>(MILESTONES_STORAGE_KEY_TODAY, DEFAULT_TODAY_SPARKS, isArray);
    let tasks = today.status === "corrupt" ? [] : today.value;
    if (today.status === "ok") {
      // Seamlessly migrate any legacy Bengali task titles to clean English
      const LEGACY_TITLE_MIGRATION: Record<string, string> = {
        "সান্ধ্যকালীন আত্মপর্যালোচনা, মুহাসাবা ও তাজকিয়াহ": "Evening Murakaba — Self-examination & Tazkiyah Check",
        "সুবহে সাদিক — সালাতুল ফজর ও গভীর কুরআন তিলাওয়াত": "Subhe Sadik — Dawn Prayer & Sacred Quran Contemplation",
        "কুরআন রিভিশন — ১০ পৃষ্ঠা আমুক্তা নিখুঁত দাওর": "Quran Revision — 10 Pages Amukhta Precision Flow",
        "ডিপ ওয়ার্ক — মাস্টার সিস্টেমস আর্কিটেকচার ও কমান্ড হাব": "Deep Work — Master Systems Architecture & Command Center",
        "শরীরচর্চা ও শক্তি সাধনা — স্ট্রেংথ ও মোবিলিটি ড্রিল": "Physical Mastery — Strength Conditioning & Mobility",
      };
      tasks = tasks.map((t) => ({ ...t, title: LEGACY_TITLE_MIGRATION[t.title] || t.title }));
      tasks = archiveOldTasks(tasks);
    }
    tasksRef.current = tasks;
    setTodayTasks(tasks);
    // Only write back when there is something real to keep: a missing key gets the first-run seed,
    // a broken key is left for the user (a copy was set aside) until they make a change.
    if (today.status !== "corrupt") writeJSON(MILESTONES_STORAGE_KEY_TODAY, tasks);

    // Daily notes, one per date (A3). Older single-note data is moved into the by-date store.
    const byDate = readJSON<Record<string, DailyNoteEntry>>(MILESTONES_STORAGE_KEY_NOTES_BY_DATE, {}, isObject);
    let notes = byDate.value;
    if (byDate.status === "missing") {
      const legacy = readJSON<DailyNoteEntry | null>(MILESTONES_STORAGE_KEY_NOTES, null, isObject);
      if (legacy.status === "ok" && legacy.value) {
        notes = { [legacy.value.dateKey || getTodayDateKey()]: legacy.value };
      } else if (legacy.status === "missing") {
        notes = { [DEFAULT_DAILY_NOTE.dateKey]: DEFAULT_DAILY_NOTE };
      }
      writeJSON(MILESTONES_STORAGE_KEY_NOTES_BY_DATE, notes);
    }
    notesRef.current = notes;
    setNotesByDate(notes);

    // Weekly sprints
    const weekly = readJSON<WeeklySprintGoal[]>(MILESTONES_STORAGE_KEY_WEEKLY, DEFAULT_WEEKLY_SPRINTS, isArray);
    if (weekly.status === "corrupt") weekly.value = [];
    weeklyRef.current = weekly.value;
    setWeeklyGoals(weekly.value);
    if (weekly.status === "missing") writeJSON(MILESTONES_STORAGE_KEY_WEEKLY, weekly.value);

    // Monthly orbits: older goals are migrated to the v2 shape (their % is kept);
    // months already reviewed get their result frozen once (E8)
    const monthly = readJSON<MonthlyOrbitGoal[]>(MILESTONES_STORAGE_KEY_MONTHLY, DEFAULT_MONTHLY_ORBITS, isArray);
    if (monthly.status === "corrupt") monthly.value = [];
    const migrated = monthly.value.map((g) => {
      const n = normalizeOrbit(g);
      return n.reviewStatus && !n.frozen ? freezeOrbit(n, weekly.value) : withDerived(n, weekly.value);
    });
    monthlyRef.current = migrated;
    setMonthlyGoals(migrated);
    if (monthly.status !== "corrupt") writeJSON(MILESTONES_STORAGE_KEY_MONTHLY, migrated);

    // Yearly pillars
    const yearly = readJSON<YearlyHorizonGoal[]>(MILESTONES_STORAGE_KEY_YEARLY, DEFAULT_YEARLY_HORIZONS, isArray);
    if (yearly.status === "corrupt") yearly.value = [];
    yearlyRef.current = yearly.value;
    setYearlyGoals(yearly.value);
    if (yearly.status === "missing") writeJSON(MILESTONES_STORAGE_KEY_YEARLY, yearly.value);

    // Murakaba reviews
    const mura = readJSON<MurakabaEntry[]>(MILESTONES_STORAGE_KEY_MURAKABA, DEFAULT_MURAKABA_ENTRIES, isArray);
    if (mura.status === "corrupt") mura.value = [];
    muraRef.current = mura.value;
    setMurakabaEntries(mura.value);
    if (mura.status === "missing") writeJSON(MILESTONES_STORAGE_KEY_MURAKABA, mura.value);

    try {
      const storedCollapsed = localStorage.getItem("milestones_left_panel_collapsed");
      if (storedCollapsed !== null) setIsCollapsed(storedCollapsed === "true");
    } catch {
      /* ignore */
    }
    setIsLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When the date changes while the app is open: archive old sparks and move the notebook to the new day (E3)
  useEffect(() => {
    if (!isLoaded) return;
    if (lastTodayRef.current === todayKey) return;
    const prev = lastTodayRef.current;
    lastTodayRef.current = todayKey;
    const next = archiveOldTasks(tasksRef.current);
    if (next !== tasksRef.current) commitTasks(next);
    setNoteDate((d) => (d === prev ? todayKey : d));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayKey, isLoaded]);

  // Collapse toggle helper
  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("milestones_left_panel_collapsed", String(next));
      } catch (e) {
        console.error(e);
      }
      return next;
    });
  };

  // ---- Today's sparks ----
  const makeTask = (taskData: Omit<TodaySparkGoal, "id" | "createdAt" | "dateKey">): TodaySparkGoal => ({
    ...taskData,
    id: `spark-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    createdAt: Date.now(),
    dateKey: getTodayDateKey(),
  });

  const handleAddTask = (taskData: Omit<TodaySparkGoal, "id" | "createdAt" | "dateKey">) => {
    commitTasks([makeTask(taskData), ...tasksRef.current]);
  };

  // Several sparks at once (Load Routine), written in one save (A1)
  const handleAddTasks = (list: Omit<TodaySparkGoal, "id" | "createdAt" | "dateKey">[]) => {
    if (list.length === 0) return;
    const created = list.map((d) => makeTask(d));
    commitTasks([...created, ...tasksRef.current]);
  };

  const handleToggleTask = (id: string) => {
    commitTasks(
      tasksRef.current.map((t) => {
        if (t.id !== id) return t;
        const nextCompleted = !t.completed;
        return { ...t, completed: nextCompleted, completedAt: nextCompleted ? Date.now() : undefined };
      })
    );
  };

  const handleDeleteTask = (id: string) => {
    commitTasks(tasksRef.current.filter((t) => t.id !== id));
  };

  // Carry over unfinished sparks: the original planned day is kept, so lateness still counts (E2)
  const handleCarryOverTasks = () => {
    const key = getTodayDateKey();
    commitTasks(
      tasksRef.current.map((t) =>
        !t.completed && t.dateKey < key
          ? {
              ...t,
              originalDateKey: t.originalDateKey || t.dateKey,
              dateKey: key,
              isCarriedOver: true,
              daysCarriedOver: (t.daysCarriedOver || 0) + 1,
            }
          : t
      )
    );
  };

  const handleUpdateTask = (updatedTask: TodaySparkGoal) => {
    commitTasks(tasksRef.current.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
  };

  const handleReorderTasks = (newTasks: TodaySparkGoal[]) => {
    commitTasks(newTasks);
  };

  // ---- Daily notes (one per date) ----
  const blankNote = (dateKey: string): DailyNoteEntry => ({
    id: `note-${dateKey}`,
    dateKey,
    coreFocus: "",
    ayahReminder: "",
    shukr: "",
    shukrParticles: [],
    updatedAt: 0,
  });
  const dailyNote: DailyNoteEntry = notesByDate[noteDate] ?? blankNote(noteDate);
  const todayNote: DailyNoteEntry = notesByDate[todayKey] ?? blankNote(todayKey);
  const noteDates = Object.keys(notesByDate).sort();

  // Saves under the note's own date, never over another day's entry
  const handleSaveNote = (updatedNote: DailyNoteEntry) => {
    const key = updatedNote.dateKey || noteDate;
    commitNotes({ ...notesRef.current, [key]: { ...updatedNote, dateKey: key, id: updatedNote.id || `note-${key}` } });
  };

  // ---- Murakaba ----
  const handleAddReview = (review: Omit<MurakabaEntry, "id" | "reviewedAt">) => {
    const newEntry: MurakabaEntry = { ...review, id: `mura-${Date.now()}`, reviewedAt: Date.now() };
    commitMura([newEntry, ...muraRef.current]);
  };

  // ---- Monthly Orbits & Gravity Link ----
  // `relink` moves sprint links from an orbit to its carried copy, so the link and its progress survive (E5)
  const handleSaveOrbits = (orbits: MonthlyOrbitGoal[], relink?: Record<string, string>) => {
    let sprints = weeklyRef.current;
    if (relink && Object.keys(relink).length > 0) {
      sprints = sprints.map((w) =>
        w.linkedMonthlyGoalId && relink[w.linkedMonthlyGoalId] ? { ...w, linkedMonthlyGoalId: relink[w.linkedMonthlyGoalId] } : w
      );
      commitWeekly(sprints);
    }
    commitMonthly(orbits, sprints);
  };

  // Ticking a weekly sprint advances any monthly orbit it is linked to and sends it a pulse
  const handleToggleSprint = (id: string) => {
    const sprint = weeklyRef.current.find((w) => w.id === id);
    if (!sprint) return;
    const nextSprints = weeklyRef.current.map((w) => (w.id === id ? { ...w, completed: !w.completed } : w));
    commitWeekly(nextSprints);
    const now = Date.now();
    commitMonthly(
      monthlyRef.current.map((o) =>
        o.id === sprint.linkedMonthlyGoalId && !o.reviewStatus
          ? { ...o, updatedAt: now, lastPulseAt: !sprint.completed ? now : o.lastPulseAt }
          : o
      ),
      nextSprints
    );
  };

  const handleLinkSprint = (id: string, orbitId: string | undefined) => {
    const nextSprints = weeklyRef.current.map((w) => (w.id === id ? { ...w, linkedMonthlyGoalId: orbitId } : w));
    commitWeekly(nextSprints);
    commitMonthly(monthlyRef.current, nextSprints);
  };

  // Add a new weekly sprint goal (Weekly Sprints page)
  const handleAddSprint = (data: { title: string; category: GoalCategory; linkedMonthlyGoalId?: string }) => {
    const now = Date.now();
    const sprint: WeeklySprintGoal = {
      id: `ws-${now}-${Math.random().toString(36).slice(2, 7)}`,
      title: data.title,
      category: data.category,
      weekNumber: getCurrentWeekNumber(),
      year: new Date().getFullYear(),
      completed: false,
      progress: 0,
      linkedMonthlyGoalId: data.linkedMonthlyGoalId,
      createdAt: now,
    };
    const nextSprints = [...weeklyRef.current, sprint];
    commitWeekly(nextSprints);
    commitMonthly(monthlyRef.current, nextSprints);
  };

  // Delete a weekly sprint: linked sparks just lose the link, orbit progress is recomputed
  const handleDeleteSprint = (id: string) => {
    const nextSprints = weeklyRef.current.filter((w) => w.id !== id);
    commitWeekly(nextSprints);
    commitMonthly(monthlyRef.current, nextSprints);
    if (tasksRef.current.some((t) => t.linkedWeeklyGoalId === id)) {
      commitTasks(tasksRef.current.map((t) => (t.linkedWeeklyGoalId === id ? { ...t, linkedWeeklyGoalId: undefined } : t)));
    }
  };

  // ---- Yearly Pillars (stars of the Constellation) ----
  // Point the picked monthly orbits at this yearly pillar (and unlink the ones no longer picked)
  const applyOrbitLinks = (yearlyId: string, orbitIds?: string[]) => {
    if (!orbitIds) return;
    let changed = false;
    const next = monthlyRef.current.map((o) => {
      const want = orbitIds.includes(o.id);
      if (want && o.linkedYearlyGoalId !== yearlyId) {
        changed = true;
        return { ...o, linkedYearlyGoalId: yearlyId };
      }
      if (!want && o.linkedYearlyGoalId === yearlyId) {
        changed = true;
        return { ...o, linkedYearlyGoalId: undefined };
      }
      return o;
    });
    if (changed) commitMonthly(next);
  };

  // The % saved is the % shown: with linked orbits it comes from them, otherwise from the slider (E9)
  const savedYearlyProgress = (goalId: string, data: YearlyGoalInput) => {
    if (data.completed) return 100;
    const ids = data.linkedOrbitIds ?? [];
    const linked = monthlyRef.current.filter((o) => ids.includes(o.id));
    const pseudo = { id: goalId, progress: data.progress, completed: false } as YearlyHorizonGoal;
    if (linked.length === 0) return data.progress;
    return yearlyProgress(pseudo, linked.map((o) => ({ ...o, linkedYearlyGoalId: goalId }))).progress;
  };

  const handleAddYearly = (data: YearlyGoalInput, year?: number) => {
    const now = Date.now();
    const id = `yearly-${now}-${Math.random().toString(36).slice(2, 7)}`;
    const goal: YearlyHorizonGoal = {
      id,
      title: data.title,
      vision: data.vision,
      category: data.category,
      pillar: data.pillar,
      year: year ?? new Date().getFullYear(),
      completed: data.completed,
      progress: savedYearlyProgress(id, data),
      targetQuarter: "All Year",
      createdAt: now,
    };
    commitYearly([...yearlyRef.current, goal]);
    applyOrbitLinks(goal.id, data.linkedOrbitIds);
  };

  const handleUpdateYearly = (id: string, data: YearlyGoalInput) => {
    const { linkedOrbitIds, ...fields } = data;
    const progress = savedYearlyProgress(id, data);
    commitYearly(yearlyRef.current.map((g) => (g.id === id ? { ...g, ...fields, progress } : g)));
    applyOrbitLinks(id, linkedOrbitIds);
  };

  // Deleting a yearly pillar unlinks any monthly orbits that pointed to it
  const handleDeleteYearly = (id: string) => {
    commitYearly(yearlyRef.current.filter((g) => g.id !== id));
    if (monthlyRef.current.some((o) => o.linkedYearlyGoalId === id)) {
      commitMonthly(monthlyRef.current.map((o) => (o.linkedYearlyGoalId === id ? { ...o, linkedYearlyGoalId: undefined } : o)));
    }
  };

  const [ty, tm] = todayKey.split("-").map(Number);
  const curMonthIdx = monthIndex(tm - 1, ty);
  const currentMonthOrbits = monthlyGoals.filter((o) => monthIndex(o.month, o.year) === curMonthIdx && !o.reviewStatus);
  // Sprints can link to this month's open orbits; an orbit a sprint is already linked to stays listed
  // after the month turns, so the link is never hidden (E11)
  const linkableOrbitsForSprints = monthlyGoals.filter(
    (o) => (monthIndex(o.month, o.year) === curMonthIdx && !o.reviewStatus) || weeklyGoals.some((w) => w.linkedMonthlyGoalId === o.id)
  );

  const pendingTodayCount = todayTasks.filter((t) => !t.completed).length;

  // Sidebar Menu Groupings (The Anchor, The Horizon, The Crucible, Divine Constellation)
  const MENU_GROUPS: { groupTitle: string; items: MenuItem[] }[] = [
    {
      groupTitle: "The Anchor",
      items: [
        {
          id: "overview",
          label: "Horizon Overview",
                    icon: LayoutDashboard,
        },
        {
          id: "daily",
          label: "Daily Sparks",
                    icon: Flame,
          badge: pendingTodayCount > 0 ? `${pendingTodayCount} left` : "Done",
          badgeColor: pendingTodayCount > 0 ? "text-amber-300 bg-amber-500/20 border border-amber-400/30" : "text-emerald-300 bg-emerald-500/20 border border-emerald-400/30",
        },
        {
          id: "daily_notes",
          label: "Daily Log & Notes",
                    icon: BookOpen,
        },
      ],
    },
    {
      groupTitle: "The Horizon",
      items: [
        {
          id: "weekly",
          label: "Weekly Sprints",
                    icon: Layers,
          badge: `${weeklyGoals.length} Sprints`,
          badgeColor: "text-amber-300 bg-amber-500/15 border border-amber-400/30",
        },
        {
          id: "monthly",
          label: "Monthly Orbits",
                    icon: Orbit,
          badge: currentMonthOrbits.length > 0 ? `${currentMonthOrbits.length} Orbits` : undefined,
          badgeColor: "text-amber-300 bg-amber-500/15 border border-amber-400/30",
        },
        {
          id: "yearly",
          label: "Yearly Pillars",
                    icon: Telescope,
        },
      ],
    },
    {
      groupTitle: "The Crucible",
      items: [
        {
          id: "murakaba_review",
          label: "Weekly Murakaba",
                    icon: Eye,
        },
        {
          id: "starlight_vault",
          label: "Starlight Vault",
                    icon: Trophy,
        },
      ],
    },
  ];

  if (!isLoaded) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-amber-300/60 font-mono text-xs">
        <span className="animate-pulse flex items-center gap-2">
          <Compass className="w-4 h-4 text-amber-400 animate-spin" />
          Synchronizing celestial command center...
        </span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto pb-24">
      {/* Mobile Top Toggle Bar */}
      <div className="lg:hidden mb-4 p-3 rounded-2xl bg-slate-950/95 border border-amber-500/25 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Anchor className="w-4 h-4 text-amber-400" />
          <span className="text-amber-200">Talha&apos;s Command Deck</span>
        </div>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-1.5 rounded-xl bg-white/5 border border-amber-500/20 text-slate-300 hover:text-white"
        >
          {isMobileMenuOpen ? <X className="w-4 h-4 text-amber-400" /> : <Menu className="w-4 h-4 text-amber-400" />}
        </button>
      </div>

      {/* Main 2-Panel Layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* ========================================================
            LEFT PANEL: Command Deck Navigation (Gold & Obsidian)
           ======================================================== */}
        <div
          className={`transition-[width] duration-300 ease-in-out w-full flex-shrink-0 lg:sticky lg:top-6 lg:self-start z-20 ${
            isCollapsed ? "lg:w-20" : "lg:w-80 xl:w-96"
          } ${isMobileMenuOpen ? "block" : "hidden lg:block"}`}
        >
          <div
            className={`rounded-3xl bg-slate-950/90 border border-amber-500/30 shadow-[0_0_40px_rgba(245,158,11,0.12),0_20px_40px_rgba(0,0,0,0.8)] backdrop-blur-2xl transition-all duration-300 max-h-[calc(100vh-3rem)] overflow-y-auto ${
              isCollapsed ? "p-3 sm:p-3 lg:space-y-4 space-y-5" : "p-4 sm:p-5 space-y-5"
            }`}
            style={{
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(245, 158, 11, 0.25) transparent",
            }}
          >
            {/* User Profile & Momentum Header */}
            {isCollapsed ? (
              <div className="pb-3 border-b border-amber-500/20">
                {/* Collapsed Desktop View */}
                <div className="hidden lg:flex flex-col items-center gap-2.5">
                  <button
                    type="button"
                    onClick={toggleCollapse}
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-amber-300 bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/40 shadow-[0_0_15px_rgba(245,158,11,0.2)] transition group"
                    title="Expand sidebar"
                    aria-label="Expand sidebar"
                  >
                    <PanelLeftOpen className="w-4 h-4 transition-transform group-hover:scale-110" />
                  </button>
                  <div
                    className="w-7 h-7 rounded-full bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300 cursor-default"
                    title="5d Streak Active"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-300 animate-pulse" />
                  </div>
                </div>

                {/* Mobile View if opened when collapsed */}
                <div className="flex lg:hidden items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-xs font-badge text-amber-400/90 flex items-center gap-1.5">
                      <Anchor className="w-3.5 h-3.5 text-amber-400" />
                      <span>COMMAND DECK</span>
                    </div>
                    <h3 className="text-base font-heading text-white">Talha&apos;s Roots</h3>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-yellow-500/15 text-amber-300 border border-amber-400/40 text-xs font-badge shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                    <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)] animate-pulse" />
                    <span>5d Streak</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="pb-4 border-b border-amber-500/20 flex items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-badge text-amber-400/90 flex items-center gap-1.5">
                    <Anchor className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                    <span className="truncate">COMMAND DECK</span>
                  </div>
                  <h3 className="text-base font-heading text-white truncate">Talha&apos;s Roots</h3>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* 3D Golden Star Streak Badge */}
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-yellow-500/15 text-amber-300 border border-amber-400/40 text-xs font-badge shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                    <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)] animate-pulse" />
                    <span>5d Streak</span>
                  </div>

                  {/* Collapse Toggle Button (Visible on lg+) */}
                  <button
                    type="button"
                    onClick={toggleCollapse}
                    className="hidden lg:flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-amber-200 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 hover:border-amber-400/40 transition group"
                    title="Collapse sidebar"
                    aria-label="Collapse sidebar"
                  >
                    <PanelLeftClose className="w-4 h-4 transition-transform group-hover:scale-110" />
                  </button>
                </div>
              </div>
            )}

            {/* Navigation Groups */}
            <div className={isCollapsed ? "lg:space-y-3 space-y-5" : "space-y-5"}>
              {MENU_GROUPS.map((group, idx) => (
                <div key={idx} className="space-y-1.5">
                  {/* Group Title (hidden on collapsed desktop) */}
                  <div
                    className={`text-xs font-subheading uppercase tracking-wider text-amber-400/80 px-2 font-semibold ${
                      isCollapsed ? "lg:hidden" : "block"
                    }`}
                  >
                    {group.groupTitle}
                  </div>

                  {/* Group Divider on collapsed desktop */}
                  {isCollapsed && idx > 0 && (
                    <div className="hidden lg:block my-2 border-t border-amber-500/20 mx-1" />
                  )}

                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const isActive =
                        activeSection === item.id ||
                        (item.id === "daily" && activeSection === "today_sparks") ||
                        (item.id === "weekly" && activeSection === "weekly_sprints") ||
                        (item.id === "monthly" && activeSection === "monthly_orbits") ||
                        (item.id === "yearly" && activeSection === "yearly_horizon");
                      const Icon = item.icon;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveSection(item.id);
                            setIsMobileMenuOpen(false);
                          }}
                          aria-label={item.label}
                          className={`w-full relative flex items-center transition group ${
                            isCollapsed
                              ? "lg:w-11 lg:h-11 lg:mx-auto lg:justify-center lg:p-0 lg:rounded-xl justify-between p-2.5 px-3 rounded-2xl"
                              : "justify-between p-2.5 px-3 rounded-2xl"
                          } text-xs font-medium text-left ${
                            isActive
                              ? "bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-transparent text-amber-100 border border-amber-400/40 shadow-[0_0_25px_rgba(245,158,11,0.2)]"
                              : "text-slate-400 hover:text-amber-200 hover:bg-amber-500/5 hover:border hover:border-amber-500/15"
                          }`}
                        >
                          {/* Active Indicator Glow Bar */}
                          {isActive && (
                            <motion.div
                              layoutId="active-deck-glow"
                              className={`absolute bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-500 rounded-full shadow-[0_0_12px_#f59e0b] ${
                                isCollapsed
                                  ? "left-0 top-1.5 bottom-1.5 w-1 lg:left-0.5 lg:top-2 lg:bottom-2 lg:w-1"
                                  : "left-0 top-1.5 bottom-1.5 w-1"
                              }`}
                            />
                          )}

                          <div
                            className={`flex items-center gap-3 min-w-0 ${
                              isCollapsed ? "lg:gap-0 lg:justify-center" : ""
                            }`}
                          >
                            <Icon
                              className={`flex-shrink-0 transition ${
                                isCollapsed ? "w-4.5 h-4.5 lg:w-5 lg:h-5" : "w-4.5 h-4.5"
                              } ${
                                isActive
                                  ? "text-amber-300 drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]"
                                  : "text-slate-500 group-hover:text-amber-300/80"
                              }`}
                            />
                            <div className={`min-w-0 ${isCollapsed ? "lg:hidden" : "block"}`}>
                              <span className={`font-subheading text-[13.5px] sm:text-sm tracking-wide truncate ${isActive ? "text-amber-100 font-semibold drop-shadow-[0_0_8px_rgba(251,191,36,0.25)]" : "text-slate-200 font-medium group-hover:text-amber-200"}`}>{item.label}</span>



                            </div>
                          </div>

                          {item.badge && (
                            <span
                              className={`text-[11px] font-badge px-2 py-0.5 rounded-full ml-2 flex-shrink-0 ${
                                isCollapsed ? "lg:hidden" : "inline-block"
                              } ${
                                item.badgeColor || "text-slate-400 bg-slate-900 border border-white/5"
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}

                          {/* Collapsed mini indicator dot when badge exists */}
                          {item.badge && isCollapsed && (
                            <span className="hidden lg:block absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_6px_#f59e0b] ring-2 ring-slate-950" />
                          )}

                          {/* Desktop Floating Tooltip when collapsed */}
                          {isCollapsed && (
                            <div className="hidden lg:flex pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute left-full ml-3.5 top-1/2 -translate-y-1/2 z-50 flex-col whitespace-nowrap bg-slate-950/95 border border-amber-500/40 px-3 py-1.5 rounded-xl shadow-[0_0_25px_rgba(0,0,0,0.8)] backdrop-blur-xl">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-white tracking-wide">{item.label}</span>
                                {item.badge && (
                                  <span
                                    className={`text-[9px] font-badge px-1.5 py-0.5 rounded-full ${
                                      item.badgeColor || "text-amber-300 bg-amber-500/20 border border-amber-400/30"
                                    }`}
                                  >
                                    {item.badge}
                                  </span>
                                )}

                              </div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Anchor Quote (From the Sacred Letter of Roots) */}
            <div className="pt-3 border-t border-amber-500/20">
              {/* Full Quote (hidden on desktop if collapsed) */}
              <div className={`space-y-1 ${isCollapsed ? "lg:hidden" : "block"}`}>
                <p className="text-xs text-amber-200/80 italic leading-relaxed text-center font-subheading">
                  &ldquo;Never step away from the center of the circle merely to widen your circumference... This anchor point is your roots.&rdquo;
                </p>
                <div className="text-[10px] text-amber-400/70 font-badge text-center font-semibold">
                  — The Letter of Roots
                </div>
              </div>

              {/* Compact Anchor Icon (visible only on desktop if collapsed) */}
              {isCollapsed && (
                <div className="hidden lg:flex justify-center">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-amber-400/60 hover:text-amber-300 hover:bg-amber-500/10 cursor-help transition"
                    title="&ldquo;Never step away from the center of the circle merely to widen your circumference... This anchor point is your roots.&rdquo; — The Letter of Roots"
                  >
                    <Anchor className="w-4 h-4" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ========================================================
            RIGHT PANEL: Dynamic Stage & Interactive Canvas
           ======================================================== */}
        <div className="flex-1 min-w-0 transition-all duration-300 space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              {activeSection === "overview" && (
                <DailyHorizonDashboard
                  tasks={todayTasks}
                  weeklyGoals={weeklyGoals}
                  onAddTask={handleAddTask}
                  onCarryOverTasks={handleCarryOverTasks}
                  dailyNote={todayNote}
                  onSaveNote={handleSaveNote}
                  onNavigateToWeekly={() => setActiveSection("weekly")}
                  onNavigateToDaily={() => setActiveSection("daily")}
                />
              )}

              {(activeSection === "daily" || activeSection === "today_sparks") && (
                <TodaySparksTab
                  tasks={todayTasks}
                  weeklyGoals={weeklyGoals}
                  onAddTask={handleAddTask}
                  onAddTasks={handleAddTasks}
                  onToggleTask={handleToggleTask}
                  onDeleteTask={handleDeleteTask}
                  onCarryOverTasks={handleCarryOverTasks}
                  onUpdateTask={handleUpdateTask}
                  onReorderTasks={handleReorderTasks}
                />
              )}

              {activeSection === "daily_notes" && (
                <DailyNotesTab
                  key={noteDate}
                  note={dailyNote}
                  onSaveNote={handleSaveNote}
                  todayKey={todayKey}
                  noteDates={noteDates}
                  onChangeDate={setNoteDate}
                />
              )}

              {(activeSection === "weekly" || activeSection === "weekly_sprints") && (
                <WeeklySprintsTab
                  weeklyGoals={weeklyGoals}
                  monthlyOrbits={linkableOrbitsForSprints}
                  onToggleSprint={handleToggleSprint}
                  onLinkSprint={handleLinkSprint}
                  onAddSprint={handleAddSprint}
                  onDeleteSprint={handleDeleteSprint}
                  onNavigateToToday={() => setActiveSection("daily")}
                />
              )}

              {(activeSection === "monthly" || activeSection === "monthly_orbits") && (
                <MonthlyOrbitsTab
                  todayKey={todayKey}
                  monthlyGoals={monthlyGoals}
                  weeklyGoals={weeklyGoals}
                  onSaveOrbits={handleSaveOrbits}
                  onToggleSprint={handleToggleSprint}
                />
              )}

              {(activeSection === "yearly" || activeSection === "yearly_horizon") && (
                <YearlyHorizonTab
                  yearlyGoals={yearlyGoals}
                  monthlyOrbits={monthlyGoals}
                  onAddYearly={handleAddYearly}
                  onUpdateYearly={handleUpdateYearly}
                  onDeleteYearly={handleDeleteYearly}
                />
              )}

              {activeSection === "murakaba_review" && (
                <MurakabaReviewTab
                  entries={murakabaEntries}
                  onAddReview={handleAddReview}
                />
              )}

              {activeSection === "starlight_vault" && (
                <StarlightVaultTab
                  tasks={todayTasks}
                  weeklyGoals={weeklyGoals}
                  monthlyGoals={monthlyGoals}
                  yearlyGoals={yearlyGoals}
                />
              )}

              {activeSection === "divine_constellation" && (
                <DivineConstellationTab />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
