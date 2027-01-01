"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Lock, Unlock } from "lucide-react";
import type { ForgeColor, ForgeGoal, ForgeIcon, ForgeKind } from "@/types/nebulaForge";
import { addDays, daysBetween, gateOpen } from "@/lib/nebulaForge/store";
import { COLOR_KEYS, COLOR_META, ICONS, ICON_KEYS, KINDS, KIND_META, SECTORS } from "./meta";

export interface GoalDraft {
  name: string;
  kind: ForgeKind;
  customKind: string;
  color: ForgeColor;
  icon: ForgeIcon;
  what: string;
  why: string;
  how: string;
  then: string;
  startDate: string;
  endDate: string;
  dailyMinutes: number | null;
}

function emptyDraft(today: string): GoalDraft {
  return {
    name: "",
    kind: "study",
    customKind: "",
    color: "amber",
    icon: "book",
    what: "",
    why: "",
    how: "",
    then: "",
    startDate: today,
    endDate: addDays(today, 29),
    dailyMinutes: null,
  };
}

const field =
  "w-full rounded-xl bg-slate-950/60 border border-white/10 focus:border-amber-300/50 focus:outline-none px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500";
const label = "text-[11px] font-subheading tracking-wide text-slate-400";

export function GoalEditorModal({
  open,
  editing,
  today,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: ForgeGoal | null;
  today: string;
  onClose: () => void;
  onSave: (d: GoalDraft) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [d, setD] = useState<GoalDraft>(() => emptyDraft(today));
  const [dailyValue, setDailyValue] = useState("");
  const [dailyUnit, setDailyUnit] = useState<"min" | "hr">("min");
  const [error, setError] = useState("");

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editing) {
      const { name, kind, customKind, color, icon, what, why, how, then, startDate, endDate, dailyMinutes } = editing;
      setD({ name, kind, customKind, color, icon, what, why, how, then, startDate, endDate, dailyMinutes });
      if (dailyMinutes && dailyMinutes % 60 === 0) {
        setDailyValue(String(dailyMinutes / 60));
        setDailyUnit("hr");
      } else {
        setDailyValue(dailyMinutes ? String(dailyMinutes) : "");
        setDailyUnit("min");
      }
    } else {
      setD(emptyDraft(today));
      setDailyValue("");
      setDailyUnit("min");
    }
  }, [open, editing, today]);

  const set = <K extends keyof GoalDraft>(k: K, v: GoalDraft[K]) => setD((x) => ({ ...x, [k]: v }));

  const pickKind = (k: ForgeKind) =>
    setD((x) => ({
      ...x,
      kind: k,
      // follow the type's icon unless the user already picked a different one
      icon: !editing && x.icon === KIND_META[x.kind].icon ? KIND_META[k].icon : x.icon,
    }));

  const submit = () => {
    if (!d.name.trim()) return setError("Give the goal a name.");
    if (d.kind === "custom" && !d.customKind.trim()) return setError("Write your own type, or pick one of the others.");
    if (!d.startDate || !d.endDate) return setError("Set both the start and the end date.");
    if (d.endDate < d.startDate) return setError("The end date comes before the start date.");
    const n = parseFloat(dailyValue);
    const dailyMinutes = dailyValue.trim() && n > 0 ? Math.round(dailyUnit === "hr" ? n * 60 : n) : null;
    onSave({
      ...d,
      name: d.name.trim(),
      customKind: d.kind === "custom" ? d.customKind.trim() : "",
      what: d.what.trim(),
      why: d.why.trim(),
      how: d.how.trim(),
      then: d.then.trim(),
      dailyMinutes,
    });
  };

  if (!mounted) return null;
  const span = d.startDate && d.endDate && d.endDate >= d.startDate ? daysBetween(d.startDate, d.endDate) + 1 : 0;
  const gate = gateOpen(d);
  const Sel = ICONS[d.icon];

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
            className="relative w-full max-w-2xl my-auto rounded-3xl bg-gradient-to-b from-[#0c1224] to-[#060914] border border-amber-200/15 shadow-[0_0_60px_rgba(245,181,68,0.08)] p-5 sm:p-7 space-y-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-badge tracking-[0.2em] text-amber-300/80">NEBULA FORGE</div>
                <h3 className="text-xl font-heading text-white mt-1">{editing ? "Edit goal" : "New goal"}</h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-white/5 border border-white/10"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* name */}
            <div className="space-y-1.5">
              <label className={label} htmlFor="nf-name">Name</label>
              <input
                id="nf-name"
                autoFocus
                value={d.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Finish the tafsir notes of Juz 30"
                className={field}
              />
            </div>

            {/* type */}
            <div className="space-y-2">
              <span className={label}>Type</span>
              <div className="flex flex-wrap gap-2">
                {KINDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => pickKind(k)}
                    className={`px-3 py-1.5 rounded-full text-xs border transition ${
                      d.kind === k
                        ? "border-amber-300/60 bg-amber-300/10 text-amber-100"
                        : "border-white/10 text-slate-300 hover:border-white/25"
                    }`}
                  >
                    {KIND_META[k].label}
                  </button>
                ))}
              </div>
              {d.kind === "custom" && (
                <input
                  value={d.customKind}
                  onChange={(e) => set("customKind", e.target.value)}
                  placeholder="Your own type, e.g. Writing, Family, Craft"
                  className={field}
                  maxLength={40}
                />
              )}
            </div>

            {/* colour and icon */}
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <span className={label}>Colour</span>
                <div className="flex flex-wrap gap-2.5">
                  {COLOR_KEYS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      title={COLOR_META[c].label}
                      aria-label={COLOR_META[c].label}
                      onClick={() => set("color", c)}
                      className={`w-8 h-8 rounded-full border transition ${
                        d.color === c ? "border-white/80 scale-110" : "border-white/10 hover:border-white/40"
                      }`}
                      style={{ background: `radial-gradient(circle at 35% 30%, ${COLOR_META[c].hex}, ${COLOR_META[c].hex}55)` }}
                    />
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <span className={label}>Icon</span>
                <div className="flex flex-wrap gap-2">
                  {ICON_KEYS.map((k) => {
                    const I = ICONS[k];
                    return (
                      <button
                        key={k}
                        type="button"
                        aria-label={k}
                        onClick={() => set("icon", k)}
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center transition ${
                          d.icon === k ? "border-white/60 bg-white/10" : "border-white/10 hover:border-white/30"
                        }`}
                        style={{ color: d.icon === k ? COLOR_META[d.color].hex : undefined }}
                      >
                        <I className="w-4 h-4" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* the four sectors */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Sel className="w-4 h-4" style={{ color: COLOR_META[d.color].hex }} />
                <span className={label}>Description</span>
              </div>
              <div className="grid sm:grid-cols-2 rounded-2xl border border-white/[0.09] overflow-hidden divide-y sm:divide-y-0 divide-white/[0.09]">
                {SECTORS.map((s, i) => (
                  <label
                    key={s.key}
                    className={`block p-3.5 space-y-1.5 ${i % 2 === 0 ? "sm:border-r sm:border-white/[0.09]" : ""} ${
                      i < 2 ? "sm:border-b sm:border-white/[0.09]" : ""
                    }`}
                  >
                    <span className="flex items-center justify-between">
                      <span className="text-[11px] tracking-[0.18em] uppercase text-slate-300 font-subheading">{s.label}</span>
                      {(s.key === "why" || s.key === "how") &&
                        (d[s.key].trim() ? (
                          <Unlock className="w-3 h-3 text-amber-300/80" aria-hidden />
                        ) : (
                          <Lock className="w-3 h-3 text-slate-500" aria-hidden />
                        ))}
                    </span>
                    <textarea
                      value={d[s.key]}
                      onChange={(e) => set(s.key, e.target.value)}
                      rows={3}
                      placeholder={s.hint}
                      className="w-full resize-y bg-transparent text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none leading-relaxed"
                    />
                  </label>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 font-subheading">
                {gate
                  ? "Why and How are written. The Ignition Gate can open."
                  : "The goal can be ignited once Why and How are written. You can save it as a draft until then."}
              </p>
            </div>

            {/* timeline */}
            <div className="space-y-2">
              <span className={label}>Timeline</span>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-500">Starts</span>
                  <input type="date" value={d.startDate} onChange={(e) => set("startDate", e.target.value)} className={field} />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-500">Ends</span>
                  <input type="date" value={d.endDate} min={d.startDate} onChange={(e) => set("endDate", e.target.value)} className={field} />
                </label>
              </div>
              {span > 0 && <p className="text-[11px] text-slate-400 font-mono">{`${span} days`}</p>}
              <div className="pt-1 space-y-1">
                <span className="text-[11px] text-slate-500">Time you can give it on a day (optional)</span>
                <div className="flex gap-2 max-w-xs">
                  <input
                    type="number"
                    min={0}
                    step="any"
                    inputMode="decimal"
                    value={dailyValue}
                    onChange={(e) => setDailyValue(e.target.value)}
                    className={field}
                    placeholder="e.g. 45"
                  />
                  <select
                    value={dailyUnit}
                    onChange={(e) => setDailyUnit(e.target.value as "min" | "hr")}
                    className={`${field} w-28`}
                  >
                    <option value="min">minutes</option>
                    <option value="hr">hours</option>
                  </select>
                </div>
                <p className="text-[11px] text-slate-500 font-subheading">Used to check whether the steps fit in the timeline.</p>
              </div>
            </div>

            {error && <p className="text-xs text-amber-200/90 font-subheading">{error}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm text-slate-300 border border-white/10 hover:border-white/25">
                Cancel
              </button>
              <button
                onClick={submit}
                className="px-5 py-2 rounded-xl text-sm font-medium text-slate-950 bg-amber-200 hover:bg-amber-100 transition"
              >
                {editing ? "Save changes" : "Create goal"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
