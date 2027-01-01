"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { X, Pencil, Trash2, MapPin, StickyNote, Repeat, BellRing, ArrowRight, Lock } from "lucide-react";
import { EVENT_COLORS, REMINDER_OPTIONS } from "@/lib/calendar/events";
import { OVERLAY_META, markerStyle } from "@/lib/calendar/overlays";
import { Selected, clock, longDate, repeatText } from "./shared";

interface Props {
  selected: Selected;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onOpenModule: (href: string) => void;
}

function Shell({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[54] flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-slate-950/95 border border-white/15 shadow-2xl p-5"
      >
        {children}
      </motion.div>
    </div>,
    document.body
  );
}

export function EventDetails({ selected, onClose, onEdit, onDelete, onOpenModule }: Props) {
  if (selected.type === "marker") {
    const m = selected.marker;
    const meta = OVERLAY_META[m.kind];
    return (
      <Shell onClose={onClose}>
        <div className="flex items-start justify-between gap-3">
          <span className={`text-[11px] font-badge px-2 py-0.5 rounded-md border border-dashed ${meta.chip}`} style={markerStyle(m)}>{meta.label}</span>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-white/5">
            <X className="w-4 h-4" />
          </button>
        </div>
        <h3 className="mt-3 text-lg font-heading text-white">
          <span>{m.title}</span>
          {m.subject && (
            <>
              {": "}
              <span {...(m.subjectIsUser ? { "data-no-translate": "" } : {})}>{m.subject}</span>
            </>
          )}
          {m.extra && (
            <span className="ml-1.5 text-slate-300" {...(m.kind === "forge" ? { "data-no-translate": "" } : {})}>
              {m.kind === "forge" ? `· ${m.extra}` : m.extra}
            </span>
          )}
        </h3>
        <p className="mt-1 text-sm text-slate-400">
          {longDate(m.date)}
          {m.time && ` · ${clock(m.time)}`}
        </p>
        <p className="mt-3 text-xs text-slate-500 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" /> This comes from another part of the app and can be changed only there.
        </p>
        <button
          type="button"
          onClick={() => onOpenModule(m.href)}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-badge px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-100 hover:bg-cyan-500/30"
        >
          Open it <ArrowRight className="w-4 h-4" />
        </button>
      </Shell>
    );
  }

  const { occ, ev } = selected;
  const color = EVENT_COLORS[occ.color] ?? EVENT_COLORS.sky;
  return (
    <Shell onClose={onClose}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className={`mt-1.5 w-3 h-3 rounded-full flex-shrink-0 ${color.dot}`} />
          <div className="min-w-0">
            <h3 className="text-lg font-heading text-white break-words" data-no-translate>
              {occ.title}
            </h3>
            <p className="text-sm text-slate-400">
              {longDate(occ.date)}
              {" · "}
              {occ.allDay ? "All day" : `${clock(occ.start)} – ${clock(occ.end)}`}
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-white/5 flex-shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-4 space-y-2 text-sm text-slate-300">
        {occ.location && (
          <p className="flex items-start gap-2">
            <MapPin className="w-4 h-4 mt-0.5 text-slate-500" />
            <span data-no-translate>{occ.location}</span>
          </p>
        )}
        {occ.notes && (
          <p className="flex items-start gap-2 whitespace-pre-wrap">
            <StickyNote className="w-4 h-4 mt-0.5 text-slate-500" />
            <span data-no-translate>{occ.notes}</span>
          </p>
        )}
        {ev.recurrence && (
          <p className="flex items-start gap-2">
            <Repeat className="w-4 h-4 mt-0.5 text-slate-500" />
            <span>{repeatText(ev.recurrence)}</span>
          </p>
        )}
        <p className="flex items-start gap-2">
          <BellRing className="w-4 h-4 mt-0.5 text-slate-500" />
          <span>
            {ev.reminders.length === 0
              ? "No reminder"
              : ev.reminders.map((m) => REMINDER_OPTIONS.find((r) => r.minutes === m)?.label ?? `${m} minutes before`).join(" · ")}
          </span>
        </p>
        <p className="flex items-center gap-2">
          <span className={`text-[11px] px-2 py-0.5 rounded-full border ${color.chip}`}>{color.label}</span>
        </p>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onDelete} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm text-rose-200 hover:bg-rose-500/15">
          <Trash2 className="w-4 h-4" /> Delete
        </button>
        <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-badge bg-cyan-500/20 border border-cyan-400/40 text-cyan-100 hover:bg-cyan-500/30">
          <Pencil className="w-4 h-4" /> Edit
        </button>
      </div>
    </Shell>
  );
}

/** Asked when one occurrence of a repeating event is edited or deleted */
export function ScopeDialog({ action, onPick, onClose }: { action: "edit" | "delete"; onPick: (s: "this" | "all") => void; onClose: () => void }) {
  return (
    <Shell onClose={onClose}>
      <h3 className="text-base font-heading text-white">{action === "edit" ? "Edit a repeating event" : "Delete a repeating event"}</h3>
      <p className="mt-1 text-sm text-slate-400">{action === "edit" ? "Change only this occurrence, or every occurrence?" : "Delete only this occurrence, or every occurrence?"}</p>
      <div className="mt-4 grid gap-2">
        <button type="button" onClick={() => onPick("this")} className="w-full text-left px-4 py-2.5 rounded-xl border border-white/10 text-sm text-slate-100 hover:bg-white/5">
          Only this one
        </button>
        <button
          type="button"
          onClick={() => onPick("all")}
          className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm ${action === "delete" ? "border-rose-400/40 text-rose-100 hover:bg-rose-500/15" : "border-white/10 text-slate-100 hover:bg-white/5"}`}
        >
          All occurrences
        </button>
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm text-slate-400 hover:bg-white/5">
          Cancel
        </button>
      </div>
    </Shell>
  );
}
