"use client";

import React from "react";
import type { ForgeGoal } from "@/types/nebulaForge";
import { formatDay } from "@/lib/nebulaForge/store";
import { FORGE_ASSETS } from "@/lib/nebulaForge/assets";
import { COLOR_META } from "./meta";

/**
 * The vault of finished goals: a path of stars in the order the goals were sealed.
 * Each star opens its goal (What/Why/How/Then?, step history and the Seal card).
 */
export function ForgeVault({ goals, onOpen }: { goals: ForgeGoal[]; onOpen: (id: string) => void }) {
  if (!goals.length) return null;
  const gap = 132;
  const width = Math.max(gap * goals.length, 320);
  const y = (i: number) => (i % 2 === 0 ? 46 : 96);
  const pts = goals.map((_, i) => ({ x: gap / 2 + i * gap, y: y(i) }));
  const path = pts.reduce((acc, p, i) => {
    if (i === 0) return `M${p.x},${p.y}`;
    const prev = pts[i - 1];
    const mx = (prev.x + p.x) / 2;
    return `${acc} C${mx},${prev.y} ${mx},${p.y} ${p.x},${p.y}`;
  }, "");

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="text-[11px] tracking-[0.2em] uppercase text-amber-200/80 font-subheading">The Forge Vault</h2>
        <span className="text-[11px] text-slate-500 font-mono">{goals.length === 1 ? "1 goal sealed" : `${goals.length} goals sealed`}</span>
      </div>
      <div
        data-asset-slot="vaultBackdrop"
        className="relative overflow-x-auto rounded-3xl border border-white/[0.06] bg-[#060914]/70"
        style={
          FORGE_ASSETS.vaultBackdrop
            ? { backgroundImage: `url(${FORGE_ASSETS.vaultBackdrop})`, backgroundSize: "cover", backgroundPosition: "center" }
            : { background: "radial-gradient(80% 120% at 50% 0%, rgba(245,181,68,0.06), transparent 60%), rgba(6,9,20,0.7)" }
        }
      >
        <div className="relative mx-auto" style={{ width, height: 190 }}>
          <svg width={width} height={190} className="absolute inset-0" aria-hidden="true">
            {goals.length > 1 && <path d={path} fill="none" stroke="#e9b949" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 5" />}
          </svg>
          {goals.map((g, i) => {
            const c = COLOR_META[g.color];
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onOpen(g.id)}
                className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center w-[120px] focus:outline-none"
                style={{ left: pts[i].x, top: pts[i].y }}
                title={g.name}
                data-asset-slot="vaultStar"
              >
                <span className="relative w-10 h-10 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  {FORGE_ASSETS.vaultStar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={FORGE_ASSETS.vaultStar} alt="" className="w-10 h-10 object-contain" />
                  ) : (
                    <svg viewBox="-20 -20 40 40" className="w-10 h-10 overflow-visible" aria-hidden="true">
                      <circle r="16" fill={c.hex} opacity="0.12" />
                      <circle r="9" fill="#e9b949" opacity="0.2" />
                      <path d="M0,-14 Q2.2,-2.2 14,0 Q2.2,2.2 0,14 Q-2.2,2.2 -14,0 Q-2.2,-2.2 0,-14 Z" fill="#fde9a8" />
                      <circle r="2.4" fill="#fffbeb" />
                    </svg>
                  )}
                  <span className="absolute -top-1 -right-1 text-[9px] font-mono text-amber-200/70">{`${i + 1}`}</span>
                </span>
                <span data-no-translate className="mt-1 text-[11px] text-slate-200 text-center leading-tight line-clamp-2 [text-shadow:0_1px_4px_rgba(2,6,23,0.9)]">
                  {g.name}
                </span>
                {g.completedAt && <span className="text-[10px] text-slate-500 font-mono">{formatDay(g.completedAt.slice(0, 10))}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
