"use client";

import { useEffect, useState } from "react";

/** Local calendar date as YYYY-MM-DD (device time, never UTC). */
export function localDateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * The device's date, kept current while the app stays open:
 * it changes at local midnight and is re-checked when the tab comes back into view.
 */
export function useTodayKey(): string {
  const [key, setKey] = useState(() => localDateKey());
  useEffect(() => {
    const check = () => {
      const k = localDateKey();
      setKey((prev) => (prev === k ? prev : k));
    };
    // Wake up just after the next local midnight, then keep a slow safety check
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
    const t = setTimeout(check, next.getTime() - now.getTime());
    const iv = setInterval(check, 60 * 1000);
    const onVis = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", check);
    return () => {
      clearTimeout(t);
      clearInterval(iv);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", check);
    };
  }, [key]);
  return key;
}
