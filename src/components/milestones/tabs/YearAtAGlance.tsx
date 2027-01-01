"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowRightCircle, Flame, Archive, Moon, X, CircleDot, Trash2 } from "lucide-react";
import { MonthlyOrbitGoal, WeeklySprintGoal } from "@/types/milestones";
import { MONTH_NAMES, computeOrbitProgress, monthIndex, overallProgress, toBn } from "@/lib/monthlyOrbits";

// ---------------------------------------------------------------------------
// Year at a glance: twelve soft month cards, each with its own border and doodle
// ---------------------------------------------------------------------------

type BorderKind = "scallop" | "dashed" | "cloud" | "double" | "wavy" | "dotted";
type Decor = "none" | "tape" | "clip" | "rings" | "pin" | "bow";

interface MonthStyle {
  accent: string; // border + doodle colour
  soft: string; // tint for glow and tape
  border: BorderKind;
  decor: Decor;
}

// One look per month (soft pastel accents on dark glass)
const MONTH_STYLES: MonthStyle[] = [
  { accent: "#c4b5fd", soft: "rgba(196,181,253,0.18)", border: "scallop", decor: "none" }, // Jan
  { accent: "#f9a8d4", soft: "rgba(249,168,212,0.18)", border: "dashed", decor: "clip" }, // Feb
  { accent: "#93c5fd", soft: "rgba(147,197,253,0.18)", border: "cloud", decor: "none" }, // Mar
  { accent: "#fcd34d", soft: "rgba(252,211,77,0.18)", border: "double", decor: "tape" }, // Apr
  { accent: "#86efac", soft: "rgba(134,239,172,0.16)", border: "scallop", decor: "none" }, // May
  { accent: "#fda4af", soft: "rgba(253,164,175,0.18)", border: "dashed", decor: "bow" }, // Jun
  { accent: "#fde68a", soft: "rgba(253,230,138,0.16)", border: "wavy", decor: "none" }, // Jul
  { accent: "#d8b4fe", soft: "rgba(216,180,254,0.18)", border: "double", decor: "tape" }, // Aug
  { accent: "#7dd3fc", soft: "rgba(125,211,252,0.18)", border: "dotted", decor: "rings" }, // Sep
  { accent: "#f9a8d4", soft: "rgba(249,168,212,0.16)", border: "scallop", decor: "pin" }, // Oct
  { accent: "#fdba74", soft: "rgba(253,186,116,0.18)", border: "wavy", decor: "none" }, // Nov
  { accent: "#a5b4fc", soft: "rgba(165,180,252,0.18)", border: "dashed", decor: "rings" }, // Dec
];

const W = 160;
const H = 128;
const M = 8; // inset of the border from the card edge

// Border path with little bumps (scallop / cloud) or a gentle wave
function bumpyPath(bump: number, depth: number, wave = false) {
  const x0 = M, y0 = M, x1 = W - M, y1 = H - M;
  const pts: string[] = [];
  const edge = (ax: number, ay: number, bx: number, by: number, nx: number, ny: number) => {
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(2, Math.round(len / bump));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) / 2;
      const sx = ax + (bx - ax) * t1, sy = ay + (by - ay) * t1;
      const s = wave ? (i % 2 === 0 ? 1 : -1) : 1;
      const cx = ax + (bx - ax) * tm + nx * depth * s, cy = ay + (by - ay) * tm + ny * depth * s;
      pts.push(`Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    }
  };
  edge(x0, y0, x1, y0, 0, -1);
  edge(x1, y0, x1, y1, 1, 0);
  edge(x1, y1, x0, y1, 0, 1);
  edge(x0, y1, x0, y0, -1, 0);
  return `M ${x0} ${y0} ${pts.join(" ")} Z`;
}

const PATHS = {
  scallop: bumpyPath(13, 4.5),
  cloud: bumpyPath(24, 7),
  wavy: bumpyPath(16, 3, true),
};

function CardBorder({ style, glow }: { style: MonthStyle; glow: boolean }) {
  const stroke = style.accent;
  const common = { fill: "none", stroke, strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  // Dark glass inside the border shape; the current month gets a soft tint of its colour
  const body = { ...common, fill: glow ? "url(#mg-" + style.accent.slice(1) + ")" : "rgba(15,23,42,0.72)" };
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      style={glow ? { filter: `drop-shadow(0 0 7px ${style.accent})` } : undefined}
      aria-hidden="true"
    >
      {glow && (
        <defs>
          <radialGradient id={"mg-" + style.accent.slice(1)} cx="30%" cy="20%" r="90%">
            <stop offset="0%" stopColor={style.accent} stopOpacity="0.28" />
            <stop offset="70%" stopColor="#0f172a" stopOpacity="0.85" />
          </radialGradient>
        </defs>
      )}
      {style.border === "scallop" && <path d={PATHS.scallop} {...body} />}
      {style.border === "cloud" && <path d={PATHS.cloud} {...body} />}
      {style.border === "wavy" && <path d={PATHS.wavy} {...body} />}
      {style.border === "dashed" && (
        <>
          <rect x={M} y={M} width={W - 2 * M} height={H - 2 * M} rx="14" {...body} />
          <rect x={M + 5} y={M + 5} width={W - 2 * M - 10} height={H - 2 * M - 10} rx="10" {...common} strokeWidth={1} strokeDasharray="4 4" opacity={0.7} />
        </>
      )}
      {style.border === "double" && (
        <>
          <rect x={M} y={M} width={W - 2 * M} height={H - 2 * M} rx="16" {...body} />
          <rect x={M + 4} y={M + 4} width={W - 2 * M - 8} height={H - 2 * M - 8} rx="12" {...common} strokeWidth={1} opacity={0.55} />
        </>
      )}
      {style.border === "dotted" && (
        <rect x={M} y={M} width={W - 2 * M} height={H - 2 * M} rx="12" {...body} strokeWidth={2} strokeDasharray="0.5 5" />
      )}

      {/* Decorations */}
      {style.decor === "tape" && (
        <g transform={`rotate(-6 ${W / 2} ${M})`}>
          <rect x={W / 2 - 20} y={M - 7} width="40" height="13" rx="1.5" fill={style.soft} stroke={stroke} strokeWidth="0.6" opacity="0.95" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <line key={i} x1={W / 2 - 17 + i * 5.5} y1={M - 6} x2={W / 2 - 17 + i * 5.5} y2={M + 5} stroke={stroke} strokeWidth="0.5" opacity="0.4" />
          ))}
        </g>
      )}
      {style.decor === "clip" && (
        <g transform={`translate(${W / 2} ${M - 2})`} fill="none" stroke={stroke} strokeWidth="1.4" strokeLinecap="round">
          <rect x="-10" y="-1" width="20" height="9" rx="2" fill={style.soft} />
          <path d="M -6 -1 C -6 -9, 6 -9, 6 -1" />
        </g>
      )}
      {style.decor === "rings" &&
        [0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={M + 7} cy={M + 18 + i * 19} r="3" fill="#0b1224" stroke={stroke} strokeWidth="1.2" />
        ))}
      {style.decor === "pin" && (
        <g transform={`translate(${W / 2} ${M})`}>
          <path d="M 0 5 C -9 -2, -6 -10, 0 -5 C 6 -10, 9 -2, 0 5 Z" fill={stroke} opacity="0.9" />
        </g>
      )}
      {style.decor === "bow" && (
        <g transform={`translate(${W / 2} ${M})`} fill="none" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round">
          <path d="M 0 0 C -6 -7, -14 -4, -10 2 C -8 5, -3 2, 0 0 Z" fill={style.soft} />
          <path d="M 0 0 C 6 -7, 14 -4, 10 2 C 8 5, 3 2, 0 0 Z" fill={style.soft} />
          <path d="M -1 1 L -5 9 M 1 1 L 5 9" />
          <circle cx="0" cy="0" r="1.6" fill={stroke} />
        </g>
      )}
    </svg>
  );
}

// Small cosmic doodles, one per month
function Doodle({ month, color }: { month: number; color: string }) {
  const p = { fill: "none", stroke: color, strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const star = (cx: number, cy: number, r: number) => {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
    });
    return <polygon points={pts.join(" ")} {...p} fill={color} fillOpacity={0.25} />;
  };
  const twinkle = (cx: number, cy: number, r: number) => (
    <path d={`M ${cx} ${cy - r} Q ${cx} ${cy} ${cx + r} ${cy} Q ${cx} ${cy} ${cx} ${cy + r} Q ${cx} ${cy} ${cx - r} ${cy} Q ${cx} ${cy} ${cx} ${cy - r} Z`} {...p} fill={color} fillOpacity={0.35} strokeWidth={1} />
  );
  const doodles: React.ReactNode[] = [
    // Jan: crescent moon
    <g key="0"><path d="M 26 8 A 13 13 0 1 0 30 30 A 10 10 0 1 1 26 8 Z" {...p} fill={color} fillOpacity={0.25} />{twinkle(9, 10, 4)}</g>,
    // Feb: two hearts made of stars
    <g key="1">{star(14, 22, 8)}{twinkle(28, 10, 4.5)}<circle cx="30" cy="28" r="1.3" fill={color} /></g>,
    // Mar: little cloud nebula with sparkles
    <g key="2"><path d="M 8 26 C 2 26, 2 17, 9 17 C 10 10, 20 9, 22 15 C 28 12, 34 18, 30 24 C 33 27, 30 30, 26 29 L 10 29 C 8 29, 7 28, 8 26 Z" {...p} fill={color} fillOpacity={0.15} />{twinkle(31, 7, 3.5)}</g>,
    // Apr: ringed planet
    <g key="3"><circle cx="19" cy="19" r="8" {...p} fill={color} fillOpacity={0.25} /><ellipse cx="19" cy="20" rx="16" ry="5" {...p} transform="rotate(-18 19 20)" /></g>,
    // May: comet
    <g key="4"><circle cx="28" cy="10" r="5" {...p} fill={color} fillOpacity={0.3} /><path d="M 24 13 L 6 30 M 26 15 L 12 31 M 22 11 L 6 22" {...p} strokeWidth={1.2} opacity={0.8} /></g>,
    // Jun: full moon with craters
    <g key="5"><circle cx="20" cy="19" r="12" {...p} fill={color} fillOpacity={0.2} /><circle cx="16" cy="15" r="2.5" {...p} strokeWidth={1} /><circle cx="24" cy="22" r="3" {...p} strokeWidth={1} /><circle cx="17" cy="25" r="1.5" {...p} strokeWidth={1} /></g>,
    // Jul: smiling star
    <g key="6">{star(19, 19, 14)}<path d="M 15 21 Q 19 25, 23 21" {...p} strokeWidth={1.2} /><circle cx="16" cy="17" r="1" fill={color} /><circle cx="22" cy="17" r="1" fill={color} /></g>,
    // Aug: shooting star
    <g key="7">{star(28, 11, 7)}<path d="M 22 16 L 5 30 M 20 12 L 8 20 M 25 19 L 16 31" {...p} strokeWidth={1.1} strokeDasharray="2 3" /></g>,
    // Sep: little rocket
    <g key="8"><path d="M 20 4 C 28 10, 28 22, 24 28 L 16 28 C 12 22, 12 10, 20 4 Z" {...p} fill={color} fillOpacity={0.2} /><circle cx="20" cy="15" r="3" {...p} strokeWidth={1.2} /><path d="M 16 24 L 10 30 L 16 29 M 24 24 L 30 30 L 24 29 M 18 30 L 20 35 L 22 30" {...p} strokeWidth={1.2} /></g>,
    // Oct: galaxy swirl
    <g key="9"><path d="M 20 20 C 20 16, 26 16, 26 20 C 26 26, 15 27, 14 20 C 13 12, 28 10, 31 19 C 34 29, 18 35, 9 28" {...p} /><circle cx="20" cy="20" r="1.6" fill={color} /></g>,
    // Nov: half moon and dots
    <g key="10"><path d="M 20 7 A 12 12 0 0 1 20 31 Z" {...p} fill={color} fillOpacity={0.3} /><path d="M 20 7 A 12 12 0 0 0 20 31" {...p} strokeDasharray="2 3" /><circle cx="34" cy="9" r="1.2" fill={color} /><circle cx="6" cy="30" r="1.2" fill={color} /></g>,
    // Dec: constellation
    <g key="11"><path d="M 6 26 L 14 14 L 24 20 L 32 8" {...p} strokeWidth={1} strokeDasharray="2 2" />{[[6, 26], [14, 14], [24, 20], [32, 8]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 3 ? 3 : 2} fill={color} />)}{twinkle(30, 30, 4)}</g>,
  ];
  return (
    <svg viewBox="0 0 38 38" className="w-8 h-8 sm:w-10 sm:h-10" aria-hidden="true">
      {doodles[month]}
    </svg>
  );
}

function MiniRing({ ratio, color, size = 26 }: { ratio: number; color: string; size?: number }) {
  const r = size / 2 - 2.5;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 flex-shrink-0" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="2.5" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={`${c * Math.max(0, Math.min(1, ratio))} ${c}`} />
    </svg>
  );
}

interface YearAtAGlanceProps {
  orbits: MonthlyOrbitGoal[];
  sprints: WeeklySprintGoal[];
  currentIdx: number;
  reviewIdx: number | null;
  onOpenReview: () => void;
  onJumpToCurrent: () => void;
  /** Deletes an orbit that hasn't been reviewed yet (e.g. one carried into a later month) (E6) */
  onDeleteOrbit: (id: string) => void;
}

export function YearAtAGlance({ orbits, sprints, currentIdx, reviewIdx, onOpenReview, onJumpToCurrent, onDeleteOrbit }: YearAtAGlanceProps) {
  const curYear = Math.floor(currentIdx / 12);
  const curMonth = currentIdx % 12;

  // Orbits grouped by month index (carried copies sit in the month they were carried to)
  const byMonth = useMemo(() => {
    const map = new Map<number, MonthlyOrbitGoal[]>();
    orbits.forEach((o) => {
      const k = monthIndex(o.month, o.year);
      map.set(k, [...(map.get(k) ?? []), o]);
    });
    return map;
  }, [orbits]);

  const firstYear = useMemo(() => {
    const years = orbits.map((o) => o.year).filter((y) => Number.isFinite(y));
    return Math.min(curYear, ...(years.length ? years : [curYear]));
  }, [orbits, curYear]);

  // Later years are reachable when an orbit was carried into them (E6)
  const lastYear = useMemo(() => {
    const years = orbits.map((o) => o.year).filter((y) => Number.isFinite(y));
    return Math.max(curYear, ...(years.length ? years : [curYear]));
  }, [orbits, curYear]);

  const [year, setYear] = useState(curYear);
  const [selected, setSelected] = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  // When the year changes at midnight, the view follows it (E3)
  useEffect(() => {
    setYear(curYear);
    setSelected(null);
  }, [curYear]);

  const selList = selected !== null ? byMonth.get(selected) ?? [] : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Moon className="w-3.5 h-3.5 text-violet-300/80" />
          <span className="text-xs font-badge tracking-wider text-slate-300">Year at a Glance</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => { setYear((y) => y - 1); setSelected(null); }}
            disabled={year <= firstYear}
            aria-label="Previous year"
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-25 disabled:hover:bg-transparent"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-badge text-amber-200 w-12 text-center">{toBn(year)}</span>
          <button
            type="button"
            onClick={() => { setYear((y) => y + 1); setSelected(null); }}
            disabled={year >= lastYear}
            aria-label="Next year"
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-25 disabled:hover:bg-transparent"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
        {MONTH_NAMES.map((name, m) => {
          const idx = year * 12 + m;
          const list = byMonth.get(idx) ?? [];
          const style = MONTH_STYLES[m];
          const isCurrent = idx === currentIdx;
          const isFuture = idx > currentIdx;
          const isSelected = selected === idx;
          const pct = list.length ? Math.round(overallProgress(list, sprints) * 100) : 0;
          return (
            <motion.button
              key={m}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                if (isCurrent) {
                  setSelected(null);
                  onJumpToCurrent();
                } else {
                  setSelected((s) => (s === idx ? null : idx));
                }
              }}
              className={`relative aspect-[5/4] rounded-2xl text-left transition ${isFuture ? "opacity-45 hover:opacity-70" : ""} ${
                isSelected ? "bg-white/[0.05]" : ""
              }`}
            >
              <CardBorder style={style} glow={isCurrent} />
              <div className={`absolute inset-0 flex flex-col justify-between ${style.decor === "rings" ? "pl-6 sm:pl-7" : "pl-3 sm:pl-4"} pr-2.5 sm:pr-3 pt-3 sm:pt-4 pb-2.5 sm:pb-3`}>
                <div className="flex items-start justify-between gap-1">
                  <span className="font-bengali text-[13px] sm:text-lg leading-tight truncate" style={{ color: style.accent }}>
                    {name}
                  </span>
                  {isCurrent && <span className="mt-1 w-1.5 h-1.5 rounded-full flex-shrink-0 animate-pulse" style={{ background: style.accent, boxShadow: `0 0 8px ${style.accent}` }} />}
                </div>
                <div className="flex items-end justify-between gap-1">
                  <div className="min-w-0">
                    {list.length > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <span className="hidden sm:block"><MiniRing ratio={pct / 100} color={style.accent} /></span>
                        <div className="leading-tight">
                          <div className="text-[11px] sm:text-xs font-badge text-slate-100">{toBn(pct)}%</div>
                          <div className="hidden sm:block text-[10px] text-slate-400 font-subheading">
                            {toBn(list.length)} orbits
                          </div>
                        </div>
                      </div>
                    ) : (
                      <span />
                    )}
                  </div>
                  <div className="opacity-90 -mr-0.5 -mb-0.5">
                    <Doodle month={m} color={style.accent} />
                  </div>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Selected month */}
      <AnimatePresence>
        {selected !== null && (
          <motion.div
            key={selected}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl bg-slate-900/70 border border-white/10 p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-base font-heading text-white">
                  {MONTH_NAMES[selected % 12]} {toBn(Math.floor(selected / 12))}
                </div>
                {selList.length > 0 && (
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {toBn(selList.filter((o) => o.reviewStatus === "archived").length)} complete ·{" "}
                    {toBn(selList.filter((o) => o.reviewStatus === "carried").length)} carried over ·{" "}
                    {toBn(selList.filter((o) => o.reviewStatus === "released").length)} to the Crucible
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selList.length === 0 ? (
              <p className="text-sm text-slate-400 font-subheading">
                {selected > currentIdx ? "This month hasn't started yet." : "No orbits were set for this month."}
              </p>
            ) : (
              <div className="space-y-1.5">
                {selList.map((o) => {
                  const pr = computeOrbitProgress(o, sprints);
                  const Icon =
                    o.reviewStatus === "carried" ? ArrowRightCircle : o.reviewStatus === "released" ? Flame : o.reviewStatus === "archived" ? Archive : CircleDot;
                  const tone =
                    o.reviewStatus === "carried"
                      ? "text-cyan-300"
                      : o.reviewStatus === "released"
                      ? "text-rose-300"
                      : o.reviewStatus === "archived"
                      ? "text-amber-300"
                      : "text-slate-500";
                  return (
                    <div key={o.id} className="rounded-xl bg-slate-950/50 border border-white/5 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${tone}`} />
                        <span className="flex-1 text-sm text-slate-200 truncate"><span data-no-translate>{o.title}</span></span>
                        <span className="text-[11px] font-badge text-slate-400">{toBn(pr.percent)}%</span>
                        {!o.reviewStatus && (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirmId === o.id) {
                                onDeleteOrbit(o.id);
                                setConfirmId(null);
                              } else {
                                setConfirmId(o.id);
                              }
                            }}
                            onMouseLeave={() => setConfirmId((c) => (c === o.id ? null : c))}
                            title="Delete"
                            className={`p-1 rounded-lg transition ${
                              confirmId === o.id ? "text-rose-100 bg-rose-500/25" : "text-slate-500 hover:text-rose-300 hover:bg-white/5"
                            }`}
                          >
                            {confirmId === o.id ? <span className="text-[10px] px-0.5">Delete?</span> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                      {o.lesson && <p className="mt-1 ml-5 text-[11px] text-rose-200/80 font-subheading">Lesson: <span data-no-translate>{o.lesson}</span></p>}
                    </div>
                  );
                })}
              </div>
            )}

            {reviewIdx === selected && (
              <button
                type="button"
                onClick={onOpenReview}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-badge text-slate-950 bg-gradient-to-r from-amber-300 to-yellow-400"
              >
                <Moon className="w-3.5 h-3.5" />
                Open the month-end review
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
