"use client";

import React, { useEffect, useRef, useState } from "react";
import { EVENT_COLORS, Occurrence, layoutDay, minutesOf, parseKey } from "@/lib/calendar/events";
import { OVERLAY_META, OverlayMarker, markerStyle } from "@/lib/calendar/overlays";
import { WEEKDAYS_SHORT, clock, hourLabel } from "./shared";

const HOUR_PX = 48;

interface Props {
  days: string[];
  today: string;
  occurrences: Occurrence[];
  markers: OverlayMarker[];
  onNewAt: (k: string, hour?: number) => void;
  onOpenDay: (k: string) => void;
  onSelectOcc: (o: Occurrence) => void;
  onSelectMarker: (m: OverlayMarker) => void;
}

function Subject({ m }: { m: OverlayMarker }) {
  return (
    <>
      <span>{m.title}</span>
      {m.subject && (
        <>
          {": "}
          <span {...(m.subjectIsUser ? { "data-no-translate": "" } : {})}>{m.subject}</span>
        </>
      )}
    </>
  );
}

/** Week and day views: hour rows, events in their time slot, overlapping events side by side. */
export function TimeGridView({ days, today, occurrences, markers, onNewAt, onOpenDay, onSelectOcc, onSelectMarker }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [nowMin, setNowMin] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    // open at 6 AM, or an hour before now when today is shown
    const start = days.includes(today) ? Math.max(0, nowMin - 60) : 6 * 60;
    if (scrollRef.current) scrollRef.current.scrollTop = (start / 60) * HOUR_PX;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.join(",")]);

  useEffect(() => {
    const id = setInterval(() => {
      const d = new Date();
      setNowMin(d.getHours() * 60 + d.getMinutes());
    }, 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const cols = `56px repeat(${days.length}, minmax(0, 1fr))`;
  const allDayFor = (k: string) => ({
    occ: occurrences.filter((o) => o.date === k && o.allDay),
    mk: markers.filter((m) => m.date === k && !m.time),
  });
  const hasAllDay = days.some((k) => {
    const a = allDayFor(k);
    return a.occ.length + a.mk.length > 0;
  });

  return (
    <div className="rounded-3xl overflow-hidden border border-white/10 bg-slate-950/70">
      {/* day headers */}
      <div className="grid border-b border-white/10" style={{ gridTemplateColumns: cols }}>
        <div />
        {days.map((k) => {
          const d = parseKey(k);
          const isToday = k === today;
          return (
            <button key={k} type="button" onClick={() => onOpenDay(k)} className="py-2 flex flex-col items-center gap-0.5 hover:bg-white/[0.03]">
              <span className={`text-[11px] font-badge tracking-wider ${isToday ? "text-cyan-300" : "text-slate-400"}`}>{WEEKDAYS_SHORT[d.getDay()]}</span>
              <span
                className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-badge ${
                  isToday ? "bg-cyan-400 text-slate-950 font-bold shadow-[0_0_14px_rgba(34,211,238,0.6)]" : "text-slate-100"
                }`}
              >
                {d.getDate()}
              </span>
            </button>
          );
        })}
      </div>

      {/* all-day strip */}
      {hasAllDay && (
        <div className="grid border-b border-white/10" style={{ gridTemplateColumns: cols }}>
          <div className="text-[10px] text-slate-500 text-right pr-2 pt-1.5">All day</div>
          {days.map((k) => {
            const a = allDayFor(k);
            return (
              <div key={k} className="p-1 space-y-0.5 border-l border-white/5 min-w-0">
                {a.occ.map((o) => (
                  <button
                    key={`${o.eventId}-${o.seriesDate}`}
                    type="button"
                    onClick={() => onSelectOcc(o)}
                    className={`w-full text-left truncate text-[11px] px-1.5 py-0.5 rounded-md border ${EVENT_COLORS[o.color]?.chip}`}
                  >
                    <span data-no-translate>{o.title}</span>
                  </button>
                ))}
                {a.mk.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMarker(m)}
                    className={`w-full text-left truncate text-[10px] px-1.5 py-0.5 rounded-md border border-dashed ${OVERLAY_META[m.kind].chip}`}
                    style={markerStyle(m)}
                  >
                    <Subject m={m} />
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* hours */}
      <div ref={scrollRef} className="relative overflow-y-auto" style={{ maxHeight: "min(70vh, 720px)" }}>
        <div className="grid relative" style={{ gridTemplateColumns: cols, height: 24 * HOUR_PX }}>
          <div className="relative">
            {Array.from({ length: 24 }, (_, h) => (
              <div key={h} className="absolute right-2 text-[10px] text-slate-500 -translate-y-1/2" style={{ top: h * HOUR_PX }}>
                {h === 0 ? "" : hourLabel(h)}
              </div>
            ))}
          </div>
          {days.map((k) => {
            const placed = layoutDay(occurrences.filter((o) => o.date === k && !o.allDay));
            const prayers = markers.filter((m) => m.date === k && m.time);
            return (
              <div key={k} className="relative border-l border-white/5">
                {Array.from({ length: 24 }, (_, h) => (
                  <div
                    key={h}
                    role="button"
                    tabIndex={-1}
                    aria-label={`New event at ${hourLabel(h)}`}
                    onClick={() => onNewAt(k, h)}
                    className="absolute left-0 right-0 border-t border-white/5 hover:bg-cyan-400/[0.05] cursor-pointer"
                    style={{ top: h * HOUR_PX, height: HOUR_PX }}
                  />
                ))}
                {prayers.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMarker(m)}
                    title={`${m.title} ${clock(m.time!)}`}
                    className="absolute left-0 right-0 z-[5] flex items-center gap-1 group"
                    style={{ top: (minutesOf(m.time!) / 60) * HOUR_PX - 1 }}
                  >
                    <span className={`h-[2px] flex-1 opacity-60 group-hover:opacity-100 ${OVERLAY_META.prayer.dot}`} />
                    <span className={`text-[9px] px-1 rounded border ${OVERLAY_META.prayer.chip}`}>{m.title}</span>
                  </button>
                ))}
                {placed.map((p) => {
                  const o = p.item;
                  const w = 100 / p.cols;
                  return (
                    <button
                      key={`${o.eventId}-${o.seriesDate}`}
                      type="button"
                      onClick={() => onSelectOcc(o)}
                      className={`absolute z-10 rounded-lg border px-1.5 py-1 text-left overflow-hidden shadow-md hover:z-20 ${EVENT_COLORS[o.color]?.block}`}
                      style={{
                        top: (p.top / 60) * HOUR_PX + 1,
                        height: Math.max(18, (p.height / 60) * HOUR_PX - 2),
                        left: `calc(${p.col * w}% + 2px)`,
                        width: `calc(${w}% - 4px)`,
                      }}
                    >
                      <span className="block text-[11px] font-semibold leading-tight truncate" data-no-translate>
                        {o.title}
                      </span>
                      {p.height >= 40 && <span className="block text-[10px] opacity-80 truncate">{`${clock(o.start)} – ${clock(o.end)}`}</span>}
                    </button>
                  );
                })}
                {k === today && (
                  <div className="absolute left-0 right-0 z-30 pointer-events-none" style={{ top: (nowMin / 60) * HOUR_PX }}>
                    <div className="relative h-[2px] bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]">
                      <span className="absolute -left-1 -top-[3px] w-2 h-2 rounded-full bg-rose-400" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
