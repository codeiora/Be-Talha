"use client";

// The app-wide notification module: checks every module's alerts while the app is open,
// keeps the list, shows toasts in the corner, plays the sound and opens the panel.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import {
  NOTIFY_CHANGED_EVENT,
  NOTIFY_STORE_KEY,
  loadNotifySettings,
  loadStore,
  markRead,
  runCheck,
  sourceById,
} from "@/lib/notifications/center";
import { DATA_CHANGED_EVENT } from "@/lib/safeStorage";
import type { NotificationItem } from "@/lib/notifications/types";
import { NotificationPanel } from "./NotificationPanel";
import { SourceIcon } from "./SourceIcon";

const CHECK_EVERY_MS = 30 * 1000;
const TOAST_MS = 6000;

type Ctx = {
  items: NotificationItem[];
  unread: number;
  /** changes each time new alerts arrive, so the bell can move */
  pulse: number;
  panelOpen: boolean;
  openPanel: () => void;
  closePanel: () => void;
  go: (item: NotificationItem) => void;
};

const NotificationContext = createContext<Ctx | null>(null);
export const useNotifications = () => useContext(NotificationContext);

function isUnlocked() {
  try {
    return localStorage.getItem("be_talha_gate_unlocked_v1") === "unlocked";
  } catch {
    return false;
  }
}

function chime() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.55);
    setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch {
    /* sound is optional */
  }
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [pulse, setPulse] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [toasts, setToasts] = useState<NotificationItem[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const refresh = useCallback(() => setItems(loadStore().items), []);

  const dismissToast = useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id));
    clearTimeout(timers.current[id]);
    delete timers.current[id];
  }, []);

  const check = useCallback(() => {
    if (!isUnlocked()) return;
    const { fresh, quiet } = runCheck();
    refresh();
    if (fresh.length === 0) return;
    setPulse((p) => p + 1);
    const settings = loadNotifySettings();
    if (quiet) return; // quiet hours: alerts wait in the list, without toast or sound
    if (settings.sound) chime();
    if (settings.toasts) {
      const show = fresh.slice(-3);
      setToasts((t) => [...t.filter((x) => !show.some((s) => s.id === x.id)), ...show].slice(-3));
      show.forEach((it) => {
        clearTimeout(timers.current[it.id]);
        timers.current[it.id] = setTimeout(() => dismissToast(it.id), TOAST_MS);
      });
    }
  }, [refresh, dismissToast]);

  useEffect(() => {
    check();
    const id = setInterval(check, CHECK_EVERY_MS);
    const onFocus = () => check();
    const onVisible = () => document.visibilityState === "visible" && check();
    const onChanged = () => refresh();
    // a module's data changed (a new event, a ticked prayer…): look again right away
    const onData = () => setTimeout(check, 50);
    const onStorage = (e: StorageEvent) => e.key === NOTIFY_STORE_KEY && refresh();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(NOTIFY_CHANGED_EVENT, onChanged);
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    window.addEventListener("storage", onStorage);
    const t = timers.current;
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(NOTIFY_CHANGED_EVENT, onChanged);
      window.removeEventListener(DATA_CHANGED_EVENT, onData);
      window.removeEventListener("storage", onStorage);
      Object.values(t).forEach(clearTimeout);
    };
  }, [check, refresh]);

  const go = useCallback(
    (item: NotificationItem) => {
      markRead(item.id);
      dismissToast(item.id);
      setPanelOpen(false);
      router.push(item.href);
    },
    [router, dismissToast]
  );

  const visible = useMemo(() => items.filter((i) => !i.snoozedUntil), [items]);
  const unread = visible.filter((i) => !i.read).length;

  const value = useMemo<Ctx>(
    () => ({ items: visible, unread, pulse, panelOpen, openPanel: () => setPanelOpen(true), closePanel: () => setPanelOpen(false), go }),
    [visible, unread, pulse, panelOpen, go]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <NotificationPanel />
      {/* Toasts: bottom corner, gone in a few seconds, never in the way */}
      <div className="fixed bottom-4 right-4 z-[65] w-[min(92vw,340px)] space-y-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => {
            const src = sourceById(t.source);
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40 }}
                className="pointer-events-auto flex items-start gap-3 rounded-2xl px-3.5 py-3 bg-slate-950/95 border border-cyan-400/30 shadow-[0_10px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl"
                role="status"
              >
                <button type="button" onClick={() => go(t)} className="flex items-start gap-3 flex-1 min-w-0 text-left">
                  <span className={`mt-0.5 w-8 h-8 rounded-xl border flex items-center justify-center flex-shrink-0 ${src?.tone ?? ""}`}>
                    <SourceIcon name={src?.icon} className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm text-slate-100 leading-snug">{t.title}</span>
                    {t.body && (
                      <span className="block text-xs text-slate-400 truncate" {...(t.bodyIsUser ? { "data-no-translate": "" } : {})}>
                        {t.body}
                      </span>
                    )}
                  </span>
                </button>
                <button type="button" onClick={() => dismissToast(t.id)} aria-label="Close" className="p-1 rounded-lg text-slate-500 hover:text-slate-200">
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </NotificationContext.Provider>
  );
}
