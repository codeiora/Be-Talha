"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, LocateFixed, Search, Settings2, X, Check, Loader2, Trash2 } from "lucide-react";
import {
  CITIES,
  METHODS,
  MethodId,
  AsrSchool,
  cityToSettings,
  nearestCity,
  usePrayerSettings,
  methodLabel,
  clearDeviceLocation,
  PrayerSettings,
} from "@/lib/prayerTimes";

// A device location is refreshed by itself after this long (if the browser already allows it), so travel is noticed
const REFRESH_AFTER_MS = 6 * 60 * 60 * 1000;

function agoText(ts?: number): string {
  if (!ts) return "";
  const min = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "1 day ago" : `${d} days ago`;
}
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

  // Keep the latest settings for the location callback
  const settingsRef = useRef<PrayerSettings>(settings);
  settingsRef.current = settings;

  const applyPosition = (latitude: number, longitude: number) => {
    const { city, km } = nearestCity(latitude, longitude);
    const near = km < 60;
    // Only about 1 km precision is kept: enough for prayer times, without storing an exact position (C6)
    const round = (n: number) => Math.round(n * 100) / 100;
    setSettings({
      ...settingsRef.current,
      placeId: "device",
      name: near ? `My location (near ${city.name})` : "My location",
      nameBn: near ? `আমার লোকেশন (${city.bn}-এর কাছে)` : "আমার লোকেশন",
      lat: round(latitude),
      lng: round(longitude),
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || settingsRef.current.tz,
      locatedAt: Date.now(),
    });
  };

  const handleUseMyLocation = () => {
    setLocError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocError("This browser can't share your location. Pick a city from the list.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyPosition(pos.coords.latitude, pos.coords.longitude);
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

  const handleForgetLocation = () => {
    setSettings(clearDeviceLocation(settings));
    setOpen(false);
  };

  // If the user chose "my location" and the browser already allows it, refresh it quietly when it's old (C6)
  useEffect(() => {
    if (settings.placeId !== "device") return;
    if (settings.locatedAt && Date.now() - settings.locatedAt < REFRESH_AFTER_MS) return;
    if (typeof navigator === "undefined" || !navigator.geolocation || !navigator.permissions) return;
    let cancelled = false;
    navigator.permissions
      .query({ name: "geolocation" as PermissionName })
      .then((p) => {
        if (cancelled || p.state !== "granted") return;
        navigator.geolocation.getCurrentPosition(
          (pos) => !cancelled && applyPosition(pos.coords.latitude, pos.coords.longitude),
          () => {},
          { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 }
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.placeId, settings.locatedAt]);

  const isDevice = settings.placeId === "device";

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900/70 border border-emerald-500/25 backdrop-blur-md text-xs">
        <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
        <span className="text-slate-400">Prayer times for</span>
        <strong className="text-slate-100 font-semibold" data-no-translate>
          {placeName}
        </strong>
        {isDevice && settings.locatedAt && (
          <span className="text-slate-500">· {`Location updated ${agoText(settings.locatedAt)}`}</span>
        )}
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
              <span>{locating ? "Finding your location..." : isDevice ? "Update My Location" : "Use My Location"}</span>
            </button>
            {isDevice && (
              <button
                type="button"
                onClick={handleForgetLocation}
                className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900/80 hover:bg-rose-500/10 border border-white/10 hover:border-rose-400/40 text-slate-300 hover:text-rose-200 text-xs transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Forget My Location</span>
              </button>
            )}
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
              Times are calculated on this device, so they work without internet. Your choice is saved in this browser. A device location is kept only to about 1 km.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
