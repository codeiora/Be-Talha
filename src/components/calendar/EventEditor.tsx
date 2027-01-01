"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { X, CalendarPlus, Repeat, BellRing, MapPin, StickyNote } from "lucide-react";
import { EVENT_COLORS, EventColor, REMINDER_OPTIONS, Recurrence, RepeatFreq, minutesOf, pad, parseKey } from "@/lib/calendar/events";
import { WEEKDAYS_SHORT } from "./shared";

export interface EventDraft {
  title: string;
  date: string;
  allDay: boolean;
  start: string;
  end: string;
  location: string;
  notes: string;
  color: EventColor;
  recurrence?: Recurrence;
  reminders: number[];
}

interface Props {
  heading: "New event" | "Edit event" | "Edit this occurrence";
  initial: EventDraft;
  /** "this": one occurrence of a repeating event, so repeat and reminders belong to the series */
  scope: "all" | "this";
  onSave: (d: EventDraft) => void;
  onClose: () => void;
}

const addHour = (hm: string) => {
  const m = Math.min(23 * 60 + 59, minutesOf(hm) + 60);
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};

export function EventEditor({ heading, initial, scope, onSave, onClose }: Props) {
  const [d, setD] = useState<EventDraft>(initial);
  const [endMode, setEndMode] = useState<"never" | "until" | "count">(initial.recurrence?.until ? "until" : initial.recurrence?.count ? "count" : "never");
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (patch: Partial<EventDraft>) => setD((x) => ({ ...x, ...patch }));
  const freq = d.recurrence?.freq ?? "none";

  const setFreq = (f: RepeatFreq | "none") => {
    if (f === "none") return set({ recurrence: undefined });
    const r: Recurrence = { ...(d.recurrence ?? {}), freq: f };
    if (f === "weekly" && !r.byWeekday?.length) r.byWeekday = [parseKey(d.date).getDay()];
    if (f !== "weekly") delete r.byWeekday;
    set({ recurrence: r });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.title.trim()) return setError("Add a title.");
    if (!d.allDay && minutesOf(d.end) <= minutesOf(d.start)) return setError("The end time has to be after the start time.");
    let recurrence = d.recurrence;
    if (recurrence) {
      recurrence = { ...recurrence };
      if (endMode !== "until") delete recurrence.until;
      if (endMode !== "count") delete recurrence.count;
      if (endMode === "until" && (!recurrence.until || recurrence.until < d.date)) return setError("The repeat end date has to be on or after the event's date.");
      if (endMode === "count" && (!recurrence.count || recurrence.count < 1)) return setError("Enter how many times it repeats.");
    }
    onSave({ ...d, title: d.title.trim(), location: d.location.trim(), notes: d.notes.trim(), recurrence });
  };

  if (!mounted) return null;
  const input = "w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-sm text-slate-100 focus:outline-none focus:border-cyan-400";
  const small = "px-2.5 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-slate-100 focus:outline-none focus:border-cyan-400";

  return createPortal(
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-3 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <motion.form
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-slate-950/95 border border-cyan-500/30 shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarPlus className="w-4 h-4 text-cyan-300" />
            <h3 className="font-heading text-lg text-white">{heading}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-white/5">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <input autoFocus placeholder="Add a title" value={d.title} onChange={(e) => set({ title: e.target.value })} className={`${input} text-base`} aria-label="Title" />

          <div className="flex flex-wrap items-center gap-2">
            <input type="date" value={d.date} onChange={(e) => e.target.value && set({ date: e.target.value })} className={small} aria-label="Date" />
            {!d.allDay && (
              <>
                <input
                  type="time"
                  value={d.start}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (!v) return;
                    // keep the same length when the start moves
                    const len = Math.max(15, minutesOf(d.end) - minutesOf(d.start));
                    const endM = Math.min(23 * 60 + 59, minutesOf(v) + len);
                    set({ start: v, end: `${pad(Math.floor(endM / 60))}:${pad(endM % 60)}` });
                  }}
                  className={small}
                  aria-label="Start time"
                />
                <span className="text-slate-500">–</span>
                <input type="time" value={d.end} onChange={(e) => e.target.value && set({ end: e.target.value })} className={small} aria-label="End time" />
              </>
            )}
            <label className="flex items-center gap-2 text-sm text-slate-300 ml-1 cursor-pointer">
              <input
                type="checkbox"
                checked={d.allDay}
                onChange={(e) => set({ allDay: e.target.checked, end: e.target.checked ? d.end : d.end > d.start ? d.end : addHour(d.start) })}
                className="accent-cyan-400 w-4 h-4"
              />
              All day
            </label>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-slate-500 flex-shrink-0" />
            <input placeholder="Add a place" value={d.location} onChange={(e) => set({ location: e.target.value })} className={input} aria-label="Place" />
          </div>
          <div className="flex items-start gap-2">
            <StickyNote className="w-4 h-4 text-slate-500 flex-shrink-0 mt-2.5" />
            <textarea placeholder="Add a note" rows={2} value={d.notes} onChange={(e) => set({ notes: e.target.value })} className={input} aria-label="Note" />
          </div>

          <div>
            <p className="text-[11px] font-badge tracking-wider text-slate-400 mb-1.5">COLOUR</p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(EVENT_COLORS) as EventColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set({ color: c })}
                  aria-pressed={d.color === c}
                  className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${EVENT_COLORS[c].chip} ${d.color === c ? "ring-2 ring-white/60" : "opacity-70 hover:opacity-100"}`}
                >
                  <span className={`w-2 h-2 rounded-full ${EVENT_COLORS[c].dot}`} />
                  {EVENT_COLORS[c].label}
                </button>
              ))}
            </div>
          </div>

          {scope === "all" && (
            <div className="space-y-2">
              <p className="text-[11px] font-badge tracking-wider text-slate-400 flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5" /> REPEAT
              </p>
              <select value={freq} onChange={(e) => setFreq(e.target.value as RepeatFreq | "none")} className={small} aria-label="Repeat">
                <option value="none">Does not repeat</option>
                <option value="daily">Every day</option>
                <option value="weekly">Every week</option>
                <option value="monthly">Every month</option>
                <option value="yearly">Every year</option>
              </select>
              {freq === "weekly" && (
                <div className="flex flex-wrap gap-1">
                  {WEEKDAYS_SHORT.map((w, i) => {
                    const on = d.recurrence?.byWeekday?.includes(i);
                    return (
                      <button
                        key={w}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          const cur = new Set(d.recurrence?.byWeekday ?? []);
                          if (cur.has(i)) cur.delete(i);
                          else cur.add(i);
                          if (cur.size === 0) cur.add(parseKey(d.date).getDay());
                          set({ recurrence: { ...(d.recurrence as Recurrence), byWeekday: Array.from(cur).sort() } });
                        }}
                        className={`w-10 py-1 rounded-lg text-xs border ${on ? "bg-cyan-500/25 border-cyan-300/60 text-cyan-50" : "border-white/10 text-slate-400"}`}
                      >
                        {w}
                      </button>
                    );
                  })}
                </div>
              )}
              {freq !== "none" && (
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
                  <span>Ends</span>
                  <select value={endMode} onChange={(e) => setEndMode(e.target.value as typeof endMode)} className={small} aria-label="Ends">
                    <option value="never">Never</option>
                    <option value="until">On a date</option>
                    <option value="count">After a number of times</option>
                  </select>
                  {endMode === "until" && (
                    <input
                      type="date"
                      value={d.recurrence?.until ?? ""}
                      min={d.date}
                      onChange={(e) => set({ recurrence: { ...(d.recurrence as Recurrence), until: e.target.value } })}
                      className={small}
                      aria-label="End date"
                    />
                  )}
                  {endMode === "count" && (
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={d.recurrence?.count ?? 10}
                      onChange={(e) => set({ recurrence: { ...(d.recurrence as Recurrence), count: Math.max(1, Number(e.target.value) || 1) } })}
                      className={`${small} w-20`}
                      aria-label="Number of times"
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {scope === "all" && (
            <div>
              <p className="text-[11px] font-badge tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <BellRing className="w-3.5 h-3.5" /> REMINDERS
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {REMINDER_OPTIONS.map((r) => (
                  <label key={r.minutes} className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      className="accent-cyan-400 w-4 h-4"
                      checked={d.reminders.includes(r.minutes)}
                      onChange={(e) =>
                        set({ reminders: e.target.checked ? [...d.reminders, r.minutes].sort((a, b) => a - b) : d.reminders.filter((m) => m !== r.minutes) })
                      }
                    />
                    {r.label}
                  </label>
                ))}
              </div>
            </div>
          )}
          {scope === "this" && <p className="text-xs text-slate-500">Repeat and reminders belong to the whole series. Edit all occurrences to change them.</p>}

          {error && <p className="text-sm text-rose-300">{error}</p>}
        </div>

        <div className="px-5 py-4 border-t border-white/10 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-white/5">
            Cancel
          </button>
          <button type="submit" className="px-5 py-2 rounded-xl text-sm font-badge text-slate-950 bg-gradient-to-r from-cyan-300 to-sky-400">
            Save
          </button>
        </div>
      </motion.form>
    </div>,
    document.body
  );
}
