"use client";

import React, { useEffect, useState } from "react";
import { Bell, Moon, Volume2, MessageSquare } from "lucide-react";
import { SOURCES } from "@/lib/notifications/sources";
import { effectiveKind, loadNotifySettings, saveNotifySettings, DEFAULT_SETTINGS } from "@/lib/notifications/center";
import type { NotificationSettings } from "@/lib/notifications/types";
import { useNotifications } from "./NotificationProvider";
import { SourceIcon } from "./SourceIcon";

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative w-11 h-6 rounded-full border transition flex-shrink-0 ${on ? "bg-cyan-500/60 border-cyan-300/70" : "bg-slate-800 border-white/10"}`}
    >
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

const leadLabel = (m: number) => (m === 1440 ? "1 day before" : m === 60 ? "1 hour before" : `${m} minutes before`);

export function NotificationSettingsPage() {
  const [s, setS] = useState<NotificationSettings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const ctx = useNotifications();

  useEffect(() => {
    setS(loadNotifySettings());
    setReady(true);
  }, []);

  const save = (next: NotificationSettings) => {
    setS(next);
    saveNotifySettings(next);
  };
  const setKind = (id: string, patch: { enabled?: boolean; lead?: number; time?: string }) =>
    save({ ...s, kinds: { ...s.kinds, [id]: { ...effectiveKind(s, id), ...patch } } });

  if (!ready) return null;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="rounded-3xl p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950/40 border border-cyan-500/25">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-badge tracking-wider">
              <Bell className="w-4 h-4" /> NOTIFICATIONS
            </div>
            <h1 className="mt-2 text-2xl font-heading text-white">Which alerts reach you</h1>
            <p className="mt-1 text-sm text-slate-400 font-subheading">
              Alerts from every part of the app come to the bell at the top. They work while Be Talha is open in this browser.
            </p>
          </div>
          {ctx && (
            <button
              type="button"
              onClick={ctx.openPanel}
              className="flex-shrink-0 text-xs font-badge px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-100 hover:bg-cyan-500/25"
            >
              Open notifications
            </button>
          )}
        </div>
      </div>

      {/* How alerts are shown */}
      <section className="rounded-3xl p-5 bg-slate-950/80 border border-white/10 space-y-4">
        <h2 className="text-sm font-badge tracking-wider text-slate-300">HOW ALERTS ARE SHOWN</h2>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <MessageSquare className="w-4 h-4 mt-0.5 text-cyan-300" />
            <div>
              <p className="text-sm text-white">Pop-up in the corner</p>
              <p className="text-xs text-slate-400">A small message that fades after a few seconds.</p>
            </div>
          </div>
          <Switch on={s.toasts} onChange={(v) => save({ ...s, toasts: v })} label="Pop-up in the corner" />
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Volume2 className="w-4 h-4 mt-0.5 text-cyan-300" />
            <div>
              <p className="text-sm text-white">Sound</p>
              <p className="text-xs text-slate-400">A soft chime when a new alert arrives.</p>
            </div>
          </div>
          <Switch on={s.sound} onChange={(v) => save({ ...s, sound: v })} label="Sound" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Moon className="w-4 h-4 mt-0.5 text-cyan-300" />
            <div>
              <p className="text-sm text-white">Quiet hours</p>
              <p className="text-xs text-slate-400">Alerts still go to the list, without pop-up or sound.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={s.quietHours.start}
              disabled={!s.quietHours.enabled}
              onChange={(e) => save({ ...s, quietHours: { ...s.quietHours, start: e.target.value || s.quietHours.start } })}
              aria-label="Quiet hours start"
              className="px-2 py-1 rounded-lg bg-slate-900 border border-white/10 text-xs text-slate-200 disabled:opacity-40"
            />
            <span className="text-slate-500 text-xs">–</span>
            <input
              type="time"
              value={s.quietHours.end}
              disabled={!s.quietHours.enabled}
              onChange={(e) => save({ ...s, quietHours: { ...s.quietHours, end: e.target.value || s.quietHours.end } })}
              aria-label="Quiet hours end"
              className="px-2 py-1 rounded-lg bg-slate-900 border border-white/10 text-xs text-slate-200 disabled:opacity-40"
            />
            <Switch on={s.quietHours.enabled} onChange={(v) => save({ ...s, quietHours: { ...s.quietHours, enabled: v } })} label="Quiet hours" />
          </div>
        </div>
      </section>

      {/* One block per module */}
      {SOURCES.map((src) => (
        <section key={src.id} className="rounded-3xl p-5 bg-slate-950/80 border border-white/10">
          <div className="flex items-center gap-2.5 mb-3">
            <span className={`w-8 h-8 rounded-xl border flex items-center justify-center ${src.tone}`}>
              <SourceIcon name={src.icon} className="w-4 h-4" />
            </span>
            <h2 className="text-base font-heading text-white">{src.label}</h2>
          </div>
          <ul className="divide-y divide-white/5">
            {src.kinds.map((k) => {
              const eff = effectiveKind(s, k.id);
              return (
                <li key={k.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-100">{k.label}</p>
                    <p className="text-xs text-slate-400">{k.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {k.lead && (
                      <select
                        value={eff.lead}
                        disabled={!eff.enabled}
                        onChange={(e) => setKind(k.id, { lead: Number(e.target.value) })}
                        aria-label="How early"
                        className="px-2 py-1 rounded-lg bg-slate-900 border border-white/10 text-xs text-slate-200 disabled:opacity-40"
                      >
                        {k.lead.options.map((m) => (
                          <option key={m} value={m}>
                            {leadLabel(m)}
                          </option>
                        ))}
                      </select>
                    )}
                    {k.timeOfDay && (
                      <input
                        type="time"
                        value={eff.time}
                        disabled={!eff.enabled}
                        onChange={(e) => e.target.value && setKind(k.id, { time: e.target.value })}
                        aria-label="Time of day"
                        className="px-2 py-1 rounded-lg bg-slate-900 border border-white/10 text-xs text-slate-200 disabled:opacity-40"
                      />
                    )}
                    <Switch on={eff.enabled} onChange={(v) => setKind(k.id, { enabled: v })} label={k.label} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
