"use client";

import React from "react";
import { motion } from "framer-motion";
import { Bell } from "lucide-react";
import { useNotifications } from "./NotificationProvider";

/** The bell in every page's top bar: unread count, and a small shake when something new arrives. */
export function NotificationBell() {
  const ctx = useNotifications();
  if (!ctx) return null;
  const n = ctx.unread;
  return (
    <button
      type="button"
      onClick={ctx.openPanel}
      title="Notifications"
      aria-label={n > 0 ? `Notifications: ${n} unread` : "Notifications"}
      className={`relative p-2 rounded-xl border transition backdrop-blur-md ${
        n > 0 ? "text-cyan-200 bg-cyan-950/50 border-cyan-500/40 hover:border-cyan-400" : "text-slate-400 bg-slate-900/60 border-white/5 hover:text-slate-200 hover:border-white/15"
      }`}
    >
      <motion.span
        key={ctx.pulse}
        className="block"
        initial={ctx.pulse ? { rotate: 0 } : false}
        animate={ctx.pulse ? { rotate: [0, -18, 14, -10, 6, 0] } : undefined}
        transition={{ duration: 0.9 }}
      >
        <Bell className="w-4 h-4" />
      </motion.span>
      {n > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold leading-[18px] text-center shadow-[0_0_10px_rgba(244,63,94,0.7)]">
          {n > 99 ? "99+" : n}
        </span>
      )}
    </button>
  );
}
