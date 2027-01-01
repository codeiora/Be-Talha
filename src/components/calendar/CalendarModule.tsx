"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus, Search, CalendarDays, Filter, X } from "lucide-react";
import {
  CalendarEvent,
  Occurrence,
  addDays,
  keyOf,
  loadEvents,
  newEventId,
  occurrencesBetween,
  overrideOccurrence,
  pad,
  parseKey,
  saveEvents,
  skipOccurrence,
} from "@/lib/calendar/events";
import { OVERLAY_META, OverlayKind, OverlayMarker, overlaysBetween } from "@/lib/calendar/overlays";
import { DATA_CHANGED_EVENT, peekJSON, writeJSON, isArray } from "@/lib/safeStorage";
import { useTodayKey } from "@/hooks/useTodayKey";
import { MonthView } from "./MonthView";
import { TimeGridView } from "./TimeGridView";
import { EventEditor, EventDraft } from "./EventEditor";
import { EventDetails, ScopeDialog } from "./EventDetails";
import { CalView, Selected, longDate, monthGrid, rangeTitle, weekStart } from "./shared";

const FILTER_KEY = "be_talha_calendar_filters_v1";
const ALL_KINDS: OverlayKind[] = ["prayer", "hifz", "orbit", "sprint", "forge"];
// which kinds existed when the filters were last saved; a kind added later starts switched on
const FILTER_SEEN_KEY = "be_talha_calendar_filter_kinds_v1";
const FIRST_KINDS: OverlayKind[] = ["prayer", "hifz", "orbit", "sprint"];

type EditorState = { heading: "New event" | "Edit event" | "Edit this occurrence"; initial: EventDraft; scope: "all" | "this"; target?: { ev: CalendarEvent; occ: Occurrence } };

function blankDraft(date: string, hour?: number): EventDraft {
  const h = hour ?? 9;
  return {
    title: "",
    date,
    allDay: false,
    start: `${pad(h)}:00`,
    end: `${pad(Math.min(23, h + 1))}:${h >= 23 ? "59" : "00"}`,
    location: "",
    notes: "",
    color: "sky",
    reminders: [10],
  };
}

export function CalendarModule() {
  const router = useRouter();
  const today = useTodayKey();
  const [view, setView] = useState<CalView>("month");
  const [cursor, setCursor] = useState(today);
  const [selectedDay, setSelectedDay] = useState(today);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [filters, setFilters] = useState<Set<OverlayKind>>(new Set(ALL_KINDS));
  const [tick, setTick] = useState(0);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [scopeAsk, setScopeAsk] = useState<{ action: "edit" | "delete"; ev: CalendarEvent; occ: Occurrence } | null>(null);
  const [query, setQuery] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    setEvents(loadEvents());
    const saved = peekJSON<OverlayKind[]>(FILTER_KEY, isArray);
    if (saved) {
      const seen = peekJSON<OverlayKind[]>(FILTER_SEEN_KEY, isArray) ?? FIRST_KINDS;
      const added = ALL_KINDS.filter((k) => !seen.includes(k));
      setFilters(new Set([...saved.filter((k) => ALL_KINDS.includes(k)), ...added]));
    }
    // a link like /calendar?date=2027-01-05 opens that day
    try {
      const d = new URLSearchParams(window.location.search).get("date");
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
        setCursor(d);
        setSelectedDay(d);
        setView("day");
      }
    } catch {
      /* ignore */
    }
    // other modules' dates change while the page is open
    const onData = () => setTick((t) => t + 1);
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    window.addEventListener("focus", onData);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, onData);
      window.removeEventListener("focus", onData);
    };
  }, []);

  const commit = useCallback((next: CalendarEvent[]) => {
    setEvents(next);
    saveEvents(next);
  }, []);

  const toggleFilter = (k: OverlayKind) => {
    const next = new Set(filters);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    setFilters(next);
    writeJSON(FILTER_KEY, Array.from(next));
    writeJSON(FILTER_SEEN_KEY, ALL_KINDS);
  };

  // the visible range
  const range = useMemo(() => {
    if (view === "month") {
      const g = monthGrid(cursor);
      return { from: g[0], to: g[g.length - 1], days: g };
    }
    if (view === "week") {
      const s = weekStart(cursor);
      const days = Array.from({ length: 7 }, (_, i) => addDays(s, i));
      return { from: days[0], to: days[6], days };
    }
    return { from: cursor, to: cursor, days: [cursor] };
  }, [view, cursor]);

  const occurrences = useMemo(() => occurrencesBetween(events, range.from, range.to), [events, range]);
  const markers = useMemo<OverlayMarker[]>(
    () => overlaysBetween(range.from, range.to, filters),
    // tick: refresh when other modules change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [range, filters, tick]
  );

  const step = (dir: 1 | -1) => {
    if (view === "month") {
      const d = parseKey(cursor);
      const n = new Date(d.getFullYear(), d.getMonth() + dir, 1);
      const k = keyOf(n);
      setCursor(k);
      setSelectedDay(k);
    } else setCursor(addDays(cursor, view === "week" ? 7 * dir : dir));
  };
  const goToday = () => {
    setCursor(today);
    setSelectedDay(today);
  };
  const openDay = (k: string) => {
    setCursor(k);
    setSelectedDay(k);
    setView("day");
  };

  /* -------- create / edit / delete -------- */

  const newAt = (k: string, hour?: number) => setEditor({ heading: "New event", initial: blankDraft(k, hour), scope: "all" });

  const selectOcc = (occ: Occurrence) => {
    const ev = events.find((e) => e.id === occ.eventId);
    if (ev) setSelected({ type: "event", occ, ev });
  };

  const startEdit = (ev: CalendarEvent, occ: Occurrence, scope: "this" | "all") => {
    const src = scope === "this" ? occ : { ...ev };
    setEditor({
      heading: scope === "this" ? "Edit this occurrence" : "Edit event",
      scope,
      target: { ev, occ },
      initial: {
        title: src.title,
        date: scope === "this" ? occ.date : ev.date,
        allDay: src.allDay,
        start: src.start,
        end: src.end,
        location: src.location ?? "",
        notes: src.notes ?? "",
        color: src.color,
        recurrence: ev.recurrence,
        reminders: ev.reminders,
      },
    });
  };

  const onEditClick = () => {
    if (selected?.type !== "event") return;
    const { ev, occ } = selected;
    setSelected(null);
    if (ev.recurrence) setScopeAsk({ action: "edit", ev, occ });
    else startEdit(ev, occ, "all");
  };

  const onDeleteClick = () => {
    if (selected?.type !== "event") return;
    const { ev, occ } = selected;
    setSelected(null);
    if (ev.recurrence) setScopeAsk({ action: "delete", ev, occ });
    else commit(events.filter((e) => e.id !== ev.id));
  };

  const onScope = (s: "this" | "all") => {
    if (!scopeAsk) return;
    const { action, ev, occ } = scopeAsk;
    setScopeAsk(null);
    if (action === "edit") return startEdit(ev, occ, s);
    if (s === "all") commit(events.filter((e) => e.id !== ev.id));
    else commit(events.map((e) => (e.id === ev.id ? skipOccurrence(e, occ.seriesDate) : e)));
  };

  const onSave = (d: EventDraft) => {
    if (!editor) return;
    const now = Date.now();
    const fields = { title: d.title, date: d.date, allDay: d.allDay, start: d.start, end: d.end, location: d.location || undefined, notes: d.notes || undefined, color: d.color };
    if (!editor.target) {
      commit([...events, { id: newEventId(), ...fields, recurrence: d.recurrence, reminders: d.reminders, createdAt: now, updatedAt: now }]);
    } else if (editor.scope === "this") {
      const { ev, occ } = editor.target;
      commit(events.map((e) => (e.id === ev.id ? overrideOccurrence(e, occ.seriesDate, fields) : e)));
    } else {
      const { ev } = editor.target;
      // a new start date or a new repeat rule starts the series afresh, so old single-occurrence changes no longer fit
      const reset = ev.date !== d.date || JSON.stringify(ev.recurrence ?? null) !== JSON.stringify(d.recurrence ?? null);
      commit(
        events.map((e) =>
          e.id === ev.id
            ? { ...e, ...fields, recurrence: d.recurrence, reminders: d.reminders, exceptions: reset ? undefined : e.exceptions, overrides: reset ? undefined : e.overrides, updatedAt: now }
            : e
        )
      );
    }
    setEditor(null);
    setSelectedDay(d.date);
  };

  /* -------- search -------- */

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const far = addDays(today, 730);
    return events
      .filter((e) => e.title.toLowerCase().includes(q) || Object.values(e.overrides ?? {}).some((o) => o.title?.toLowerCase().includes(q)))
      .map((e) => {
        const occ = occurrencesBetween([e], addDays(today, -3650), far);
        const next = occ.find((o) => o.date >= today) ?? occ[occ.length - 1];
        return next ? { e, occ: next } : null;
      })
      .filter((x): x is { e: CalendarEvent; occ: Occurrence } => !!x)
      .sort((a, b) => (a.occ.date < b.occ.date ? -1 : 1))
      .slice(0, 8);
  }, [query, events, today]);

  const viewBtn = (v: CalView, label: string) => (
    <button
      key={v}
      type="button"
      onClick={() => setView(v)}
      aria-pressed={view === v}
      className={`px-3 py-1.5 text-xs font-badge rounded-lg transition ${view === v ? "bg-cyan-500/25 text-cyan-50" : "text-slate-400 hover:text-slate-100"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-4">
      {/* toolbar */}
      <div className="rounded-3xl p-4 bg-slate-950/80 border border-white/10 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 mr-auto min-w-0">
          <CalendarDays className="w-5 h-5 text-sky-300 flex-shrink-0" />
          <button type="button" onClick={goToday} className="px-3 py-1.5 rounded-xl text-xs font-badge border border-white/15 text-slate-100 hover:bg-white/5">
            Today
          </button>
          <button type="button" onClick={() => step(-1)} aria-label="Previous" className="p-1.5 rounded-xl text-slate-300 hover:bg-white/5">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next" className="p-1.5 rounded-xl text-slate-300 hover:bg-white/5">
            <ChevronRight className="w-4 h-4" />
          </button>
          <h2 className="text-base sm:text-lg font-heading text-white truncate">{rangeTitle(view, cursor)}</h2>
        </div>

        <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-900 border border-white/10">
          {viewBtn("month", "Month")}
          {viewBtn("week", "Week")}
          {viewBtn("day", "Day")}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setFilterOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-badge border border-white/10 text-slate-300 hover:bg-white/5"
          >
            <Filter className="w-3.5 h-3.5" /> Show
          </button>
          {filterOpen && (
            <div className="absolute right-0 top-full mt-1.5 z-20 w-56 rounded-2xl bg-slate-950 border border-white/10 shadow-xl p-2 space-y-1">
              <p className="px-2 pt-1 text-[10px] font-badge tracking-wider text-slate-500">FROM OTHER PARTS OF THE APP</p>
              {ALL_KINDS.map((k) => (
                <label key={k} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 cursor-pointer text-sm text-slate-200">
                  <input type="checkbox" checked={filters.has(k)} onChange={() => toggleFilter(k)} className="accent-cyan-400 w-4 h-4" />
                  <span className={`w-2 h-2 rounded-full ${OVERLAY_META[k].dot}`} />
                  {OVERLAY_META[k].label}
                </label>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => newAt(view === "month" ? selectedDay : cursor)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-badge text-slate-950 bg-gradient-to-r from-cyan-300 to-sky-400"
        >
          <Plus className="w-4 h-4" /> New event
        </button>

        {/* search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events"
            aria-label="Search events"
            className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-200">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {query.trim() && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-20 rounded-2xl bg-slate-950 border border-white/10 shadow-xl p-1.5 max-h-72 overflow-y-auto">
              {results.length === 0 ? (
                <p className="px-2.5 py-2 text-xs text-slate-500">No events match.</p>
              ) : (
                results.map(({ e, occ }) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => {
                      setQuery("");
                      openDay(occ.date);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-white/5"
                  >
                    <span className="block text-sm text-slate-100 truncate" data-no-translate>
                      {occ.title}
                    </span>
                    <span className="block text-[11px] text-slate-500">{longDate(occ.date)}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {view === "month" ? (
        <MonthView
          cursor={cursor}
          today={today}
          selectedDay={selectedDay}
          occurrences={occurrences}
          markers={markers}
          onPickDay={setSelectedDay}
          onNewAt={(k) => {
            setSelectedDay(k);
            newAt(k);
          }}
          onOpenDay={openDay}
          onSelectOcc={selectOcc}
          onSelectMarker={(m) => setSelected({ type: "marker", marker: m })}
        />
      ) : (
        <TimeGridView
          days={range.days}
          today={today}
          occurrences={occurrences}
          markers={markers}
          onNewAt={newAt}
          onOpenDay={openDay}
          onSelectOcc={selectOcc}
          onSelectMarker={(m) => setSelected({ type: "marker", marker: m })}
        />
      )}

      {selected && (
        <EventDetails
          selected={selected}
          onClose={() => setSelected(null)}
          onEdit={onEditClick}
          onDelete={onDeleteClick}
          onOpenModule={(href) => router.push(href)}
        />
      )}
      {scopeAsk && <ScopeDialog action={scopeAsk.action} onPick={onScope} onClose={() => setScopeAsk(null)} />}
      {editor && <EventEditor heading={editor.heading} initial={editor.initial} scope={editor.scope} onSave={onSave} onClose={() => setEditor(null)} />}
    </div>
  );
}
