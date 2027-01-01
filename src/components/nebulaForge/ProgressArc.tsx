"use client";

import React from "react";

/** A thin ring that fills calmly with the goal's progress. */
export function ProgressArc({
  value,
  color,
  size = 64,
  stroke = 3,
  label = true,
}: {
  value: number;
  color: string;
  size?: number;
  stroke?: number;
  label?: boolean;
}) {
  const r = (size - stroke * 2) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.16,1,0.3,1)", filter: `drop-shadow(0 0 4px ${color}55)` }}
        />
      </svg>
      {label && (
        <span
          className="absolute inset-0 flex items-center justify-center font-mono text-slate-100"
          style={{ fontSize: Math.max(10, size / 4.6) }}
        >
          {`${v}%`}
        </span>
      )}
    </div>
  );
}
