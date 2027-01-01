"use client";

// Sky Canvas look for Yearly Pillars, drawn in code (no picture files):
// a sapphire planet with a gold rim light, a pearl crescent, thin gold orbital arcs that sweep
// across the planet, four-point gold sparkles, gold dust and a gold-line constellation.
// No boxes or frames: everything floats on the page's own sky.

import React from "react";
import type { MonthlyOrbitGoal, YearlyHorizonGoal } from "@/types/milestones";
import { categoryMeta } from "@/lib/milestoneCategories";

const GOLD = "#e9b949";
const GOLD_LIGHT = "#fde9a8";
const SIZE = 220;
const C = SIZE / 2;

/** small deterministic random numbers from a goal's id, so each planet keeps its own sparkles */
function seeded(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** a point on a tilted ellipse; sin(t) > 0 is the half that passes in front of the planet */
function onEllipse(rx: number, ry: number, tiltDeg: number, t: number, cx = C, cy = C) {
  const p = (tiltDeg * Math.PI) / 180;
  const x = rx * Math.cos(t);
  const y = ry * Math.sin(t);
  return { x: cx + x * Math.cos(p) - y * Math.sin(p), y: cy + x * Math.sin(p) + y * Math.cos(p), front: Math.sin(t) > 0 };
}

interface Seg {
  d: string;
  opacity: number;
  front: boolean;
}

/** an open arc split into short pieces that fade in and out at the ends */
function arcSegments(rx: number, ry: number, tilt: number, t0: number, t1: number, n = 36): Seg[] {
  const out: Seg[] = [];
  for (let i = 0; i < n; i++) {
    const a = t0 + ((t1 - t0) * i) / n;
    const b = t0 + ((t1 - t0) * (i + 1)) / n;
    const p = onEllipse(rx, ry, tilt, a);
    const q = onEllipse(rx, ry, tilt, (a + b) / 2);
    const r = onEllipse(rx, ry, tilt, b);
    const k = (i + 0.5) / n;
    out.push({
      d: `M${p.x.toFixed(2)},${p.y.toFixed(2)} Q${q.x.toFixed(2)},${q.y.toFixed(2)} ${r.x.toFixed(2)},${r.y.toFixed(2)}`,
      opacity: Math.pow(Math.sin(Math.PI * k), 0.7),
      front: q.front,
    });
  }
  return out;
}

const A = { rx: 104, ry: 19, tilt: -34, t0: -Math.PI * 0.28, t1: Math.PI * 1.12 };
const B = { rx: 96, ry: 26, tilt: -30, t0: -Math.PI * 0.16, t1: Math.PI * 1.02 };
const ARC_A = arcSegments(A.rx, A.ry, A.tilt, A.t0, A.t1);
const ARC_B = arcSegments(B.rx, B.ry, B.tilt, B.t0, B.t1);

/** four-point star */
export function Sparkle({ x, y, s, opacity = 1 }: { x: number; y: number; s: number; opacity?: number }) {
  const k = s * 0.16;
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={s * 0.9} fill={GOLD} opacity="0.14" />
      <path d={`M0,${-s} Q${k},${-k} ${s},0 Q${k},${k} 0,${s} Q${-k},${k} ${-s},0 Q${-k},${-k} 0,${-s} Z`} fill={GOLD_LIGHT} />
      <circle r={s * 0.16} fill="#fffbeb" />
    </g>
  );
}

function moonDone(o: MonthlyOrbitGoal) {
  return o.completed || (o.progress || 0) >= 100;
}

export function SkyPlanet({
  goal,
  moons,
  info,
  selected,
  onSelect,
}: {
  goal: YearlyHorizonGoal;
  moons: MonthlyOrbitGoal[];
  info: { progress: number; completed: boolean };
  selected: boolean;
  onSelect: () => void;
}) {
  const uid = goal.id.replace(/[^a-zA-Z0-9_-]/g, "");
  const cat = categoryMeta(goal.category);
  const rnd = seeded(goal.id);
  const pct = Math.max(0, Math.min(100, info.progress)) / 100;
  const R = 31;
  const ringR = R + 6;
  const circ = 2 * Math.PI * ringR;

  // linked monthly orbits: gold beads along the wide arc, in front of and behind the planet
  const beads = moons.map((m, i) => {
    const t = A.t0 + (A.t1 - A.t0) * ((i + 1) / (moons.length + 1));
    return { m, ...onEllipse(A.rx, A.ry, A.tilt, t), done: moonDone(m) };
  });

  // sparkles and dust, placed off the planet and away from the label below
  const sparkles = Array.from({ length: 5 }, (_, i) => {
    const t = A.t0 + (A.t1 - A.t0) * (0.12 + rnd() * 0.76);
    const p = onEllipse(A.rx + (rnd() - 0.5) * 30, A.ry + 26 + rnd() * 16, A.tilt, t);
    return { x: p.x, y: Math.min(p.y, SIZE - 30), s: i === 0 ? 7.5 : 3 + rnd() * 3 };
  }).filter((p) => Math.hypot(p.x - C, p.y - C) > R + 14);
  const dust = Array.from({ length: 16 }, () => {
    const t = Math.PI * (-0.38 + rnd() * 0.42);
    const p = onEllipse(A.rx * (0.7 + rnd() * 0.45), A.ry + rnd() * 40, A.tilt, t);
    return { x: p.x, y: p.y, r: 0.5 + rnd() * 1.1, o: 0.35 + rnd() * 0.5 };
  });

  const arcStroke = info.completed ? GOLD_LIGHT : GOLD;
  const arc = (segs: Seg[], front: boolean, w: number, fade: number) =>
    segs
      .filter((s) => s.front === front)
      .map((s, i) => <path key={`${front}-${w}-${i}`} d={s.d} fill="none" stroke={arcStroke} strokeWidth={w} strokeLinecap="round" opacity={s.opacity * fade} />);

  const beadEl = (b: (typeof beads)[number]) => (
    <g key={b.m.id}>
      <title data-no-translate>{b.m.title}</title>
      {b.done && <circle cx={b.x} cy={b.y} r="8" fill={GOLD} opacity="0.22" />}
      <circle cx={b.x} cy={b.y} r={b.done ? 4.2 : 3.4} fill={`url(#bead-${uid})`} opacity={b.done ? 1 : 0.45 + (Math.max(0, Math.min(100, b.m.progress || 0)) / 100) * 0.45} />
    </g>
  );

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="group relative w-1/2 lg:w-1/3 flex flex-col items-center px-1 pb-3 focus:outline-none focus-visible:[&_svg]:drop-shadow-[0_0_10px_rgba(233,185,73,0.6)]"
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[220px] aspect-square overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`sph-${uid}`} cx="36%" cy="34%" r="72%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="30%" stopColor="#c7d4f2" />
            <stop offset="62%" stopColor="#5d7fd6" />
            <stop offset="100%" stopColor="#1f3b8f" />
          </radialGradient>
          <radialGradient id={`rim-${uid}`} cx="88%" cy="40%" r="60%">
            <stop offset="0%" stopColor={GOLD_LIGHT} stopOpacity="0.85" />
            <stop offset="45%" stopColor={GOLD} stopOpacity="0.35" />
            <stop offset="100%" stopColor={GOLD} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`rimline-${uid}`} x1="0" y1="0.5" x2="1" y2="0.5">
            <stop offset="0%" stopColor={GOLD} stopOpacity="0" />
            <stop offset="55%" stopColor={GOLD} stopOpacity="0.15" />
            <stop offset="100%" stopColor={GOLD_LIGHT} stopOpacity="1" />
          </linearGradient>
          <linearGradient id={`pearl-${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#fffaf0" />
            <stop offset="50%" stopColor="#f1d9a2" />
            <stop offset="100%" stopColor="#c9a05a" />
          </linearGradient>
          <radialGradient id={`bead-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fffbeb" />
            <stop offset="55%" stopColor={GOLD} />
            <stop offset="100%" stopColor="#8a5a12" />
          </radialGradient>
          <radialGradient id={`halo-${uid}`}>
            <stop offset="0%" stopColor={info.completed ? GOLD : "#93b4ff"} stopOpacity={info.completed ? 0.4 : 0.16 + pct * 0.14} />
            <stop offset="100%" stopColor={info.completed ? GOLD : "#93b4ff"} stopOpacity="0" />
          </radialGradient>
          <clipPath id={`clip-${uid}`}>
            <circle cx={C} cy={C} r={R} />
          </clipPath>
          <filter id={`tex-${uid}`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.13" numOctaves="4" seed={Math.floor(rnd() * 50)} />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.6 -0.55" />
          </filter>
          <mask id={`cres-${uid}`}>
            <circle cx={C + 24} cy={C + 22} r="21" fill="white" />
            <circle cx={C + 15} cy={C + 12} r="19" fill="black" />
          </mask>
        </defs>

        {/* soft light round the planet; stronger when the pillar is reached or chosen */}
        <circle cx={C} cy={C} r={selected ? 74 : info.completed ? 70 : 60} fill={`url(#halo-${uid})`} />

        {/* dust trail and the back half of the arcs */}
        {dust.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={GOLD_LIGHT} opacity={p.o} />
        ))}
        {arc(ARC_B, false, 0.8, 0.7)}
        {arc(ARC_A, false, 1.1, 0.9)}
        {beads.filter((b) => !b.front).map(beadEl)}

        {/* sapphire planet */}
        <g className="transition-transform duration-500 origin-center group-hover:scale-[1.04]" style={{ transformBox: "fill-box" }}>
          <circle cx={C} cy={C} r={R} fill={`url(#sph-${uid})`} />
          <g clipPath={`url(#clip-${uid})`}>
            <rect x={C - R} y={C - R} width={R * 2} height={R * 2} filter={`url(#tex-${uid})`} opacity="0.5" style={{ mixBlendMode: "soft-light" }} />
            <circle cx={C} cy={C} r={R} fill={`url(#rim-${uid})`} />
          </g>
          <circle cx={C} cy={C} r={R - 0.4} fill="none" stroke={`url(#rimline-${uid})`} strokeWidth="1.6" />
        </g>

        {/* progress: a thin gold line that closes round the planet */}
        <circle cx={C} cy={C} r={ringR} fill="none" stroke="rgba(233,185,73,0.12)" strokeWidth="1" />
        <circle
          cx={C}
          cy={C}
          r={ringR}
          fill="none"
          stroke={info.completed ? GOLD_LIGHT : GOLD}
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeDasharray={`${circ * pct} ${circ}`}
          transform={`rotate(-90 ${C} ${C})`}
          style={{ filter: "drop-shadow(0 0 3px rgba(233,185,73,0.8))" }}
        />

        {/* pearl crescent */}
        <g mask={`url(#cres-${uid})`}>
          <circle cx={C + 24} cy={C + 22} r="21" fill={`url(#pearl-${uid})`} />
          <rect x={C + 2} y={C} width="46" height="44" filter={`url(#tex-${uid})`} opacity="0.25" style={{ mixBlendMode: "multiply" }} />
        </g>

        {/* front half of the arcs, beads and sparkles */}
        {arc(ARC_B, true, 0.8, 0.7)}
        {arc(ARC_A, true, 1.1, 0.9)}
        {beads.filter((b) => b.front).map(beadEl)}
        {sparkles.map((s, i) => (
          <Sparkle key={i} x={s.x} y={s.y} s={s.s} opacity={i === 0 && !info.completed ? 0.75 : 1} />
        ))}
        {info.completed && <Sparkle x={C + R * 0.8} y={C - R * 0.9} s={9} />}
      </svg>

      {/* label: a soft dark glow behind the words keeps them readable on any sky, with no box */}
      <div className="relative -mt-2 w-full px-2 text-center">
        <div aria-hidden className="absolute inset-x-4 -inset-y-1 rounded-full bg-slate-950/55 blur-md" />
        <div
          className={`relative text-xs sm:text-sm font-semibold leading-snug line-clamp-2 [text-shadow:0_1px_6px_rgba(2,6,23,0.95)] ${
            selected || info.completed ? "text-amber-100" : "text-slate-50 group-hover:text-amber-50"
          }`}
        >
          <span data-no-translate>{goal.title}</span>
        </div>
        <div className="relative mt-0.5 flex items-center justify-center gap-1.5 text-[11px] font-mono [text-shadow:0_1px_4px_rgba(2,6,23,0.95)]">
          <span className={`w-1.5 h-1.5 rounded-full ${cat.dotColor}`} title={cat.label} />
          <span className={info.completed ? "text-amber-200" : "text-slate-300"}>{`${info.progress}%`}</span>
        </div>
      </div>
    </button>
  );
}

/** Gold-line constellation and dust that float in the scene behind the planets. */
export function SkyConstellation({ className = "" }: { className?: string }) {
  const stars = [
    { x: 40, y: 92 },
    { x: 92, y: 60 },
    { x: 150, y: 48 },
    { x: 170, y: 86 },
    { x: 104, y: 118 },
    { x: 66, y: 150 },
  ];
  const lines: [number, number][] = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 1],
    [4, 5],
  ];
  return (
    <svg viewBox="0 0 200 200" className={`pointer-events-none absolute ${className}`} aria-hidden="true">
      {lines.map(([a, b], i) => (
        <line key={i} x1={stars[a].x} y1={stars[a].y} x2={stars[b].x} y2={stars[b].y} stroke={GOLD} strokeWidth="0.7" opacity="0.55" />
      ))}
      {stars.map((s, i) => (
        <g key={i}>
          <circle cx={s.x} cy={s.y} r={i === 1 ? 3.2 : 2.3} fill={GOLD} opacity="0.9" />
          <circle cx={s.x} cy={s.y} r={i === 1 ? 7 : 5} fill={GOLD} opacity="0.12" />
        </g>
      ))}
      <Sparkle x={92} y={60} s={9} opacity={0.85} />
      <Sparkle x={182} y={30} s={5} opacity={0.7} />
      {[
        [20, 30], [130, 20], [190, 140], [150, 170], [30, 190], [120, 160], [60, 20], [175, 110],
      ].map(([x, y], i) => (
        <circle key={`d${i}`} cx={x} cy={y} r={i % 3 === 0 ? 1.1 : 0.7} fill={GOLD_LIGHT} opacity="0.55" />
      ))}
    </svg>
  );
}
