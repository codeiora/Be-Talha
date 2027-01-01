"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck, Check, Settings2, Trash2, AlarmClock, X } from "lucide-react";
import { useNotifications } from "./NotificationProvider";
import { markAllRead, removeItem, runAction, snoozeItem, snoozeUntil, sourceById, clearRead } from "@/lib/notifications/center";
import type { NotificationItem } from "@/lib/notifications/types";
import { SourceIcon } from "./SourceIcon";

export function timeAgo(ts: number, now = Date.now()): string {
  const min = Math.max(0, Math.round((now - ts) / 60000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "1 day ago" : `${d} days ago`;
}

function Row({ item }: { item: NotificationItem }) {
  const ctx = useNotifications();
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = sourceById(item.source);
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 30 }}
      className={`relative rounded-2xl border px-3 py-3 transition ${
        item.read ? "bg-slate-900/40 border-white/5" : "bg-slate-900/90 border-cyan-400/25 shadow-[0_0_18px_rgba(34,211,238,0.08)]"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 w-8 h-8 rounded-xl border flex items-center justify-center flex-shrink-0 ${src?.tone ?? ""}`} title={src?.label}>
          <SourceIcon name={src?.icon} className="w-4 h-4" />
        </span>
        <button type="button" onClick={() => ctx?.go(item)} className="flex-1 min-w-0 text-left">
          <div className="flex items-center gap-2 text-[10px] font-badge tracking-wide">
            <span className={`px-1.5 py-0.5 rounded-md border ${src?.tone ?? ""}`}>{src?.label ?? item.source}</span>
            <span className="text-slate-500">{timeAgo(item.at)}</span>
            {!item.read && <span className="w-1.5 h-1.5 rounded-full bg-cyan-300" aria-label="Unread" />}
          </div>
          <p className={`mt-1 text-sm leading-snug ${item.read ? "text-slate-300" : "text-white"}`}>{item.title}</p>
          {item.body && (
            <p className="text-xs text-slate-400 mt-0.5 break-words" {...(item.bodyIsUser ? { "data-no-translate": "" } : {})}>
              {item.body}
            </p>
          )}
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-11">
        {item.action &&
          (item.actionDone ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 px-2 py-1">
              <Check className="w-3.5 h-3.5" /> {item.action.label}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setFailed(!runAction(item.id))}
              className="inline-flex items-center gap-1 text-[11px] font-badge px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-100 hover:bg-emerald-500/30"
            >
              <Check className="w-3.5 h-3.5" /> {item.action.label}
            </button>
          ))}
        <div className="relative">
          <button
            type="button"
            onClick={() => setSnoozeOpen((o) => !o)}
            className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/5"
          >
            <AlarmClock className="w-3.5 h-3.5" /> Remind me later
          </button>
          {snoozeOpen && (
            <div className="absolute left-0 top-full mt-1 z-10 w-40 rounded-xl bg-slate-950 border border-white/10 shadow-xl p-1">
              {([
                ["10m", "In 10 minutes"],
                ["1h", "In 1 hour"],
                ["morning", "Tomorrow morning"],
              ] as const).map(([c, label]) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    snoozeItem(item.id, snoozeUntil(c));
                    setSnoozeOpen(false);
                  }}
                  className="block w-full text-left text-xs px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-white/5"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => removeItem(item.id)}
          title="Delete"
          className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-white/5"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
        {failed && <span className="text-[11px] text-rose-300">Couldn&apos;t save that. Open the page to do it there.</span>}
      </div>
    </motion.li>
  );
}

/** Slides in from the right: every alert in one list, newest first. */
export function NotificationPanel() {
  const ctx = useNotifications();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!ctx?.panelOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && ctx.closePanel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ctx]);
  if (!mounted || !ctx) return null;
  const list = [...ctx.items].sort((a, b) => b.at - a.at);

  return createPortal(
    <AnimatePresence>
      {ctx.panelOpen && (
        <>
          <motion.div
            key="shade"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={ctx.closePanel}
            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px]"
          />
          <motion.aside
            key="panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            role="dialog"
            aria-label="Notifications"
            className="fixed top-0 right-0 bottom-0 z-[61] w-full sm:w-[400px] flex flex-col bg-gradient-to-b from-[#121b31] to-[#0a1122] border-l border-cyan-400/25 shadow-[-20px_0_60px_rgba(0,0,0,0.6)]"
          >
            <div className="px-5 pt-5 pb-3 border-b border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-cyan-300" />
                  <h2 className="font-heading text-lg text-white">Notifications</h2>
                  {ctx.unread > 0 && (
                    <span className="text-[11px] font-badge px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-100 border border-cyan-400/30">
                      {`${ctx.unread} unread`}
                    </span>
                  )}
                </div>
                <button type="button" onClick={ctx.closePanel} aria-label="Close" className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-white/5">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={markAllRead}
                  disabled={ctx.unread === 0}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 disabled:opacity-40"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Mark all as read
                </button>
                <button
                  type="button"
                  onClick={clearRead}
                  disabled={!list.some((i) => i.read)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear read
                </button>
                <Link
                  href="/notifications"
                  onClick={ctx.closePanel}
                  className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-cyan-200 hover:bg-cyan-500/10"
                >
                  <Settings2 className="w-3.5 h-3.5" /> Settings
                </Link>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4">
              {list.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 gap-2 px-6">
                  <Bell className="w-8 h-8 text-slate-600" />
                  <p className="text-sm">No notifications yet.</p>
                  <p className="text-xs text-slate-500">Alerts from the calendar, prayer times, Hifz and Milestones show up here while the app is open.</p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  <AnimatePresence initial={false}>
                    {list.map((it) => (
                      <Row key={it.id} item={it} />
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
