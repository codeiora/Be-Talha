"use client";

import React, { useState } from "react";
import { Check, CircleDot } from "lucide-react";

/** Round tick for a step. Ticking it sends out one soft glass ripple. */
export function TickButton({
  done,
  doing = false,
  color,
  onToggle,
  size = 20,
}: {
  done: boolean;
  doing?: boolean;
  color: string;
  onToggle: () => void;
  size?: number;
}) {
  const [ripple, setRipple] = useState(0);
  return (
    <button
      type="button"
      onClick={() => {
        if (!done) setRipple((k) => k + 1);
        onToggle();
      }}
      aria-label={done ? "Mark as not done" : "Mark as done"}
      className="relative rounded-full border flex items-center justify-center shrink-0 transition-colors duration-500"
      style={{ width: size, height: size, borderColor: done ? color : "rgba(255,255,255,0.25)", background: done ? `${color}33` : "transparent" }}
    >
      {ripple > 0 && <span key={ripple} className="nf-ripple" style={{ borderColor: `${color}aa` }} aria-hidden />}
      {done ? <Check className="w-3 h-3" style={{ color }} /> : doing ? <CircleDot className="w-3 h-3 text-slate-300" /> : null}
    </button>
  );
}
