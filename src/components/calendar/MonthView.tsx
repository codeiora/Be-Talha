"use client";

import React from "react";
import { EVENT_COLORS, Occurrence, parseKey } from "@/lib/calendar/events";
import { OVERLAY_META, OverlayMarker, markerStyle } from "@/lib/calendar/overlays";
import { WEEKDAYS_SHORT, clock, monthGrid, longDate } from "./shared";

interface Props {
  cursor: string;
  today: string;
  selectedDay: string;
  occurrences: Occurrence[];
  markers: OverlayMarker[];
  onPickDay: (k: string) => void;
  onNewAt: (k: string) => void;
  onOpenDay: (k: string) => void;
  onSelectOcc: (o: Occurrence) => void;
  onSelectMarker: (m: OverlayMarker) => void;
}

const MAX_CHIPS = 3;

export function MonthView({ cursor, today, selectedDay, occurrences, markers, onPickDay, onNewAt, onOpenDay, onSelectOcc, onSelectMarker }: Props) {
  const days = monthGrid(cursor);
  const month = parseKey(cursor).getMonth();
  const byDay = (k: string) => ({
    occ: occurrences.filter((o) => o.date === k),
    // prayer times would fill every day, so the month view shows them only in the day list below
    mk: markers.filter((m) => m.date === k && m.kind !== "prayer"),
    prayers: markers.filter((m) => m.date === k && m.kind === "prayer"),
  });
  const sel = byDay(selectedDay);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl overflow-hidden border border-white/10 bg-slate-950/70">
        <div className="grid grid-cols-7 border-b border-white/10">
          {WEEKDAYS_SHORT.map((w) => (
            <div key={w} className="py-2 text-center text-[11px] font-badge tracking-wider text-slate-400">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((k) => {
            const d = parseKey(k);
            const inMonth = d.getMonth() === month;
            const isToday = k === today;
            const { occ, mk } = byDay(k);
            const all = [...occ.map((o) => ({ t: "o" as const, o })), ...mk.map((m) => ({ t: "m" as const, m }))];
            const more = all.length - MAX_CHIPS;
            return (
              <div
                key={k}
                role="gridcell"
                onClick={() => (window.matchMedia("(min-width: 640px)").matches ? onNewAt(k) : onPickDay(k))}
                className={`relative min-h-[64px] sm:min-h-[112px] p-1 sm:p-1.5 border-b border-r border-white/5 cursor-pointer transition ${
                  inMonth ? "bg-transparent hover:bg-white/[0.03]" : "bg-black/20 text-slate-600"
                } ${selectedDay === k ? "sm:bg-transparent bg-cyan-500/[0.07]" : ""}`}
              >
                <div className="flex justify-center sm:justify-start">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-badge ${
                      isToday ? "bg-cyan-400 text-slate-950 font-bold shadow-[0_0_14px_rgba(34,211,238,0.6)]" : inMonth ? "text-slate-200" : "text-slate-600"
                    }`}
                  >
                    {d.getDate()}
                  </span>
                </div>
                {/* wide screens: names */}
                <div className="hidden sm:block mt-1 space-y-0.5">
                  {all.slice(0, MAX_CHIPS).map((x) =>
                    x.t === "o" ? (
                      <button
                        key={`${x.o.eventId}-${x.o.seriesDate}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectOcc(x.o);
                        }}
                        className={`w-full text-left truncate text-[11px] px-1.5 py-0.5 rounded-md border ${EVENT_COLORS[x.o.color]?.chip ?? EVENT_COLORS.sky.chip}`}
                      >
                        {!x.o.allDay && <span className="opacity-70 mr-1">{clock(x.o.start)}</span>}
                        <span data-no-translate>{x.o.title}</span>
                      </button>
                    ) : (
                      <button
                        key={x.m.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectMarker(x.m);
                        }}
                        className={`w-full text-left truncate text-[10px] px-1.5 py-0.5 rounded-md border border-dashed ${OVERLAY_META[x.m.kind].chip}`}
                        style={markerStyle(x.m)}
                      >
                        <span>{x.m.title}</span>
                        {x.m.subject && (
                          <>
                            {": "}
                            <span {...(x.m.subjectIsUser ? { "data-no-translate": "" } : {})}>{x.m.subject}</span>
                          </>
                        )}
                      </button>
                    )
                  )}
                  {more > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDay(k);
                      }}
                      className="text-[10px] text-slate-400 hover:text-cyan-200 px-1.5"
                    >
                      {`+${more} more`}
                    </button>
                  )}
                </div>
                {/* phones: coloured dots */}
                {all.length > 0 && (
                  <div className="sm:hidden mt-1 flex flex-wrap justify-center gap-0.5">
                    {all.slice(0, 4).map((x, i) => (
                      <span key={i} className={`w-1.5 h-1.5 rounded-full ${x.t === "o" ? EVENT_COLORS[x.o.color]?.dot ?? "bg-sky-400" : OVERLAY_META[x.m.kind].dot}`} style={x.t === "o" || !x.m.color ? undefined : { background: x.m.color }} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* phones: the tapped day's list */}
      <div className="sm:hidden rounded-3xl border border-white/10 bg-slate-950/70 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-heading text-white">{longDate(selectedDay)}</h3>
          <button type="button" onClick={() => onNewAt(selectedDay)} className="text-xs font-badge px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-100">
            New event
          </button>
        </div>
        {sel.occ.length + sel.mk.length + sel.prayers.length === 0 ? (
          <p className="text-xs text-slate-500">Nothing on this day.</p>
        ) : (
          <ul className="space-y-1.5">
            {sel.occ.map((o) => (
              <li key={`${o.eventId}-${o.seriesDate}`}>
                <button type="button" onClick={() => onSelectOcc(o)} className={`w-full text-left text-xs px-2.5 py-2 rounded-xl border ${EVENT_COLORS[o.color]?.chip}`}>
                  <span className="opacity-75 mr-1.5">{o.allDay ? "All day" : `${clock(o.start)} – ${clock(o.end)}`}</span>
                  <span data-no-translate>{o.title}</span>
                </button>
              </li>
            ))}
            {[...sel.mk, ...sel.prayers].map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => onSelectMarker(m)} className={`w-full text-left text-xs px-2.5 py-2 rounded-xl border border-dashed ${OVERLAY_META[m.kind].chip}`} style={markerStyle(m)}>
                  {m.time && <span className="opacity-75 mr-1.5">{clock(m.time)}</span>}
                  <span>{m.title}</span>
                  {m.subject && (
                    <>
                      {": "}
                      <span {...(m.subjectIsUser ? { "data-no-translate": "" } : {})}>{m.subject}</span>
                    </>
                  )}
                  {m.extra && <span className="ml-1" {...(m.kind === "forge" ? { "data-no-translate": "" } : {})}>{m.kind === "forge" ? `· ${m.extra}` : m.extra}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
