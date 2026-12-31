"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, LocateFixed, Search, Settings2, X, Check, Loader2 } from "lucide-react";
import {
  CITIES,
  METHODS,
  MethodId,
  AsrSchool,
  cityToSettings,
  nearestCity,
  usePrayerSettings,
  methodLabel,
} from "@/lib/prayerTimes";
import { useLanguage } from "@/i18n/LanguageProvider";

/** Shows where prayer times are calculated for, and lets the user change the place and method. */
export function PrayerLocationBar() {
  const [settings, setSettings] = usePrayerSettings();
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const placeName = lang === "bn" ? settings.nameBn : settings.name;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CITIES;
    return CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.bn.includes(query.trim()) ||
        c.country.toLowerCase().includes(q) ||
        c.countryBn.includes(query.trim())
    );
  }, [query]);

  const handleUseMyLocation = () => {
    setLocError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocError("This browser can't share your location. Pick a city from the list.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const { city, km } = nearestCity(latitude, longitude);
        const near = km < 60;
        setSettings({
          ...settings,
          placeId: "device",
          name: near ? `My location (near ${city.name})` : "My location",
          nameBn: near ? `আমার লোকেশন (${city.bn}-এর কাছে)` : "আমার লোকেশন",
          lat: latitude,
          lng: longitude,
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone || settings.tz,
        });
        setLocating(false);
        setOpen(false);
      },
      () => {
        setLocating(false);
        setLocError("Location access was not allowed. Pick a city from the list.");
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 }
    );
  };

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900/70 border border-emerald-500/25 backdrop-blur-md text-xs">
        <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
        <span className="text-slate-400">Prayer times for</span>
        <strong className="text-slate-100 font-semibold" data-no-translate>
          {placeName}
        </strong>
        <span className="hidden sm:inline text-slate-500">•</span>
        <span className="hidden sm:inline text-slate-400">{methodLabel(settings.method)}</span>
        <span className="hidden sm:inline text-slate-500">•</span>
        <span className="hidden sm:inline text-slate-400">{settings.asr === "hanafi" ? "Asr: Hanafi" : "Asr: Shafi'i"}</span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 transition"
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Change Location</span>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute z-40 left-0 right-0 mt-2 p-4 rounded-2xl bg-slate-950/95 border border-emerald-500/30 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-heading font-semibold text-slate-100">Prayer Time Settings</h4>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-100 text-sm transition disabled:opacity-60"
            >
              {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
              <span>{locating ? "Finding your location..." : "Use My Location"}</span>
            </button>
            {locError && <p className="mt-2 text-[11px] text-rose-300">{locError}</p>}

            <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10">
              <Search className="w-4 h-4 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a district or city..."
                className="flex-1 bg-transparent outline-none text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-white/5 divide-y divide-white/5" data-no-translate>
              {results.map((c) => {
                const selected = settings.placeId === c.id;
                return (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => {
                      setSettings(cityToSettings(c, settings));
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left text-sm transition ${
                      selected ? "bg-emerald-500/15 text-emerald-100" : "text-slate-200 hover:bg-white/5"
                    }`}
                  >
                    <span>
                      {lang === "bn" ? c.bn : c.name}
                      <span className="text-slate-500 text-xs">, {lang === "bn" ? c.countryBn : c.country}</span>
                    </span>
                    {selected && <Check className="w-4 h-4 text-emerald-300" />}
                  </button>
                );
              })}
              {results.length === 0 && (
                <p className="px-3 py-4 text-center text-xs text-slate-500">
                  {lang === "bn" ? "কিছু পাওয়া যায়নি।" : "No place found."}
                </p>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs text-slate-400 flex flex-col gap-1">
                <span>Calculation Method</span>
                <select
                  value={settings.method}
                  onChange={(e) => setSettings({ ...settings, method: e.target.value as MethodId })}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-slate-100 text-sm"
                >
                  {METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-slate-400 flex flex-col gap-1">
                <span>Asr Time</span>
                <select
                  value={settings.asr}
                  onChange={(e) => setSettings({ ...settings, asr: e.target.value as AsrSchool })}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-slate-100 text-sm"
                >
                  <option value="hanafi">Hanafi (later Asr)</option>
                  <option value="shafi">Shafi&apos;i, Maliki, Hanbali (earlier Asr)</option>
                </select>
              </label>
            </div>
            <p className="mt-3 text-[11px] text-slate-500">
              Times are calculated on this device, so they work without internet. Your choice is saved in this browser.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
