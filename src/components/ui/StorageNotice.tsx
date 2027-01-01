"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";
import { STORAGE_CORRUPT_EVENT, STORAGE_ERROR_EVENT } from "@/lib/safeStorage";

type Notice = { id: number; kind: "error" | "corrupt" };

/** Small on-screen notice when a save fails or saved data could not be read. */
export function StorageNotice() {
  const [notices, setNotices] = useState<Notice[]>([]);

  useEffect(() => {
    const add = (kind: Notice["kind"]) => () =>
      setNotices((list) => (list.some((n) => n.kind === kind) ? list : [...list, { id: Date.now() + Math.random(), kind }]));
    const onError = add("error");
    const onCorrupt = add("corrupt");
    window.addEventListener(STORAGE_ERROR_EVENT, onError);
    window.addEventListener(STORAGE_CORRUPT_EVENT, onCorrupt);
    return () => {
      window.removeEventListener(STORAGE_ERROR_EVENT, onError);
      window.removeEventListener(STORAGE_CORRUPT_EVENT, onCorrupt);
    };
  }, []);

  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-24 z-[70] w-[min(92vw,460px)] space-y-2 pointer-events-none">
      <AnimatePresence>
        {notices.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            role="alert"
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-rose-400/40 bg-slate-950/95 px-4 py-3 text-sm text-rose-100 shadow-xl backdrop-blur-md"
          >
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-rose-300" />
            <span className="flex-1 leading-snug">
              {n.kind === "error"
                ? "Couldn't save your last change. The browser's storage may be full or blocked. Download a backup from the Cosmic Hub to keep your data safe."
                : "Some saved data couldn't be read. A copy was kept aside, and the rest of your data is untouched."}
            </span>
            <button
              type="button"
              aria-label="Close"
              onClick={() => setNotices((list) => list.filter((x) => x.id !== n.id))}
              className="p-0.5 rounded-md text-rose-200/70 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
