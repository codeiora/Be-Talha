"use client";

import React, { useEffect, useState } from "react";
import type { ForgeGoal } from "@/types/nebulaForge";
import { formatDay, splitMs, timelineState } from "@/lib/nebulaForge/store";
import { FORGE_ASSETS } from "@/lib/nebulaForge/assets";

const GOLD = "#e9b949";
const EMBER = "#ff9a3c";

/**
 * Thermal Glow countdown: a thin amber-gold ring shows the time left; as it runs down, a soft heat
 * gathers at the ring's end, like metal warming in a forge. No hands, no alarms.
 * The clock runs only for an ignited goal.
 */
export function ThermalClock({ goal }: { goal: ForgeGoal }) {
  const [now, setNow] = useState(() => Date.now());
  const running = goal.status === "active";
  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [running]);

  const t = timelineState(goal, now);
  const left = 1 - t.elapsedPct / 100; // share of the ring still lit
  const heat = running ? Math.min(1, Math.max(0, 1 - left)) : 0;
  const { d, h, m, s } = splitMs(running ? t.remainingMs : 0);

  const size = 240;
  const c = size / 2;
  const r = 100;
  const circ = 2 * Math.PI * r;
  // the ring's moving end, clockwise from the top
  const a = -Math.PI / 2 + left * 2 * Math.PI;
  const ex = c + r * Math.cos(a);
  const ey = c + r * Math.sin(a);
  const glowR = 10 + heat * 26;

  return (
    <div className="flex flex-col items-center" data-asset-slot="thermalGlow">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="overflow-visible" aria-hidden="true">
          <defs>
            <radialGradient id="nf-heat">
              <stop offset="0%" stopColor="#fff3d1" stopOpacity={0.55 + heat * 0.4} />
              <stop offset="35%" stopColor={EMBER} stopOpacity={0.25 + heat * 0.45} />
              <stop offset="100%" stopColor={EMBER} stopOpacity="0" />
            </radialGradient>
            <linearGradient id="nf-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f7dc8f" />
              <stop offset="100%" stopColor={GOLD} />
            </linearGradient>
          </defs>
          <circle cx={c} cy={c} r={r} fill="none" stroke="rgba(233,185,73,0.12)" strokeWidth="1" />
          {running && left > 0 && (
            <circle
              cx={c}
              cy={c}
              r={r}
              fill="none"
              stroke="url(#nf-ring)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={`${circ * left} ${circ}`}
              transform={`rotate(-90 ${c} ${c})`}
              style={{ transition: "stroke-dasharray 1s linear", filter: "drop-shadow(0 0 3px rgba(233,185,73,0.5))" }}
            />
          )}
          {running && left > 0 &&
            (FORGE_ASSETS.thermalGlow ? (
              <image href={FORGE_ASSETS.thermalGlow} x={ex - glowR * 1.4} y={ey - glowR * 1.4} width={glowR * 2.8} height={glowR * 2.8} opacity={0.5 + heat * 0.5} />
            ) : (
              <circle cx={ex} cy={ey} r={glowR} fill="url(#nf-heat)" />
            ))}
          {running && left > 0 && <circle cx={ex} cy={ey} r={2.2 + heat * 1.2} fill="#fff3d1" />}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="flex items-end gap-2.5 font-mono text-slate-50" aria-live="off">
            <Unit value={d} label="Days" big />
            <Unit value={h} label="Hours" />
            <Unit value={m} label="Minutes" />
            <Unit value={s} label="Seconds" />
          </div>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-slate-400 font-subheading text-center">
        {!running
          ? "The clock starts when the goal is ignited."
          : t.phase === "before"
          ? `The timeline starts on ${formatDay(goal.startDate)}.`
          : t.phase === "ended"
          ? `The timeline ended on ${formatDay(goal.endDate)}.`
          : `Until the end of ${formatDay(goal.endDate)}`}
      </p>
    </div>
  );
}

function Unit({ value, label, big = false }: { value: number; label: string; big?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <span className={big ? "text-3xl leading-none" : "text-lg leading-none text-slate-200"}>{big ? `${value}` : String(value).padStart(2, "0")}</span>
      <span className="mt-1 text-[9px] uppercase tracking-[0.18em] text-slate-500 font-sans">{label}</span>
    </div>
  );
}
