"use client";

/**
 * Language switch (English / Bengali).
 *
 * The app is written in English. When Bengali is on, every piece of app text on
 * screen is looked up in the bn dictionary (src/i18n/bn.ts) and swapped in place.
 * Nothing is sent anywhere: both dictionaries ship with the app and work offline.
 *
 * What is never translated:
 *  - anything the user types (inputs, text areas) and anything inside an element
 *    marked data-no-translate
 *  - text that is not an exact match for a dictionary entry (so tasks, notes and
 *    targets written by the user stay as written)
 *  - Arabic Quran text and its Bengali translation (they contain no English)
 */

import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

// useLayoutEffect runs before the browser paints; on the server it isn't available
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
import { en } from "./en";
import { bn } from "./bn";

export type Lang = "en" | "bn";
const STORAGE_KEY = "betalha-lang";

type Ctx = { lang: Lang; setLang: (l: Lang) => void; toggle: () => void };
const LanguageContext = createContext<Ctx>({ lang: "en", setLang: () => {}, toggle: () => {} });
export const useLanguage = () => useContext(LanguageContext);

/* ---------------- dictionary helpers ---------------- */

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export const toBnDigits = (s: string) => s.replace(/[0-9]/g, (d) => BN_DIGITS[+d]);

const DATE_WORDS: Record<string, string> = {
  January: "জানুয়ারি", February: "ফেব্রুয়ারি", March: "মার্চ", April: "এপ্রিল", May: "মে", June: "জুন",
  July: "জুলাই", August: "আগস্ট", September: "সেপ্টেম্বর", October: "অক্টোবর", November: "নভেম্বর", December: "ডিসেম্বর",
  Jan: "জানু", Feb: "ফেব্রু", Mar: "মার্চ", Apr: "এপ্রিল", Jun: "জুন", Jul: "জুলাই", Aug: "আগস্ট",
  Sep: "সেপ্টে", Sept: "সেপ্টে", Oct: "অক্টো", Nov: "নভে", Dec: "ডিসে",
  Monday: "সোমবার", Tuesday: "মঙ্গলবার", Wednesday: "বুধবার", Thursday: "বৃহস্পতিবার", Friday: "শুক্রবার",
  Saturday: "শনিবার", Sunday: "রবিবার",
  Mon: "সোম", Tue: "মঙ্গল", Wed: "বুধ", Thu: "বৃহস্পতি", Fri: "শুক্র", Sat: "শনি", Sun: "রবি",
  AM: "AM", PM: "PM", am: "am", pm: "pm",
  st: "", nd: "", rd: "", th: "",
  d: "দি", h: "ঘ", m: "মি", s: "সে", min: "মিনিট", mins: "মিনিট", hr: "ঘণ্টা", hrs: "ঘণ্টা",
  x: "x", XP: "XP", pts: "পয়েন্ট", pt: "পয়েন্ট",
  day: "দিন", days: "দিন", Day: "দিন", Days: "দিন", DAYS: "দিন",
  week: "সপ্তাহ", weeks: "সপ্তাহ", Week: "সপ্তাহ", Weeks: "সপ্তাহ",
  hours: "ঘণ্টা", Hours: "ঘণ্টা", minutes: "মিনিট", Minutes: "মিনিট",
  times: "বার", ayahs: "আয়াত", Ayahs: "আয়াত", Ayah: "আয়াত", verses: "আয়াত", Verses: "আয়াত",
  stars: "তারা", Stars: "তারা", Juz: "পারা", Para: "পারা", Surah: "সূরা", Level: "লেভেল",
};
// words that may stand without a number next to them
const STANDALONE = new Set([
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December",
  "Jan", "Feb", "Mar", "Apr", "Jun", "Jul", "Aug", "Sep", "Sept", "Oct", "Nov", "Dec",
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun",
]);

/** Numbers, dates and times only (e.g. "28 Dec 2026", "04:45 AM", "84%"). */
function translateDateLike(text: string): string | null {
  if (!/[0-9]/.test(text) && !/^[A-Za-z]+$/.test(text)) return null;
  const parts = text.split(/([^A-Za-z0-9]+)/);
  let sawWord = false;
  let sawDigit = false;
  const out: string[] = [];
  for (const p of parts) {
    if (!p) continue;
    if (/^[0-9]+$/.test(p)) { sawDigit = true; out.push(toBnDigits(p)); continue; }
    const numSuffix = p.match(/^([0-9]+)([A-Za-z]+)$/);
    if (numSuffix && numSuffix[2] in DATE_WORDS) {
      sawDigit = true; out.push(toBnDigits(numSuffix[1]) + DATE_WORDS[numSuffix[2]]); continue;
    }
    if (/^[A-Za-z]+$/.test(p)) {
      if (!(p in DATE_WORDS)) return null;
      sawWord = true; out.push(DATE_WORDS[p]); continue;
    }
    if (/[A-Za-z]/.test(p)) return null;
    if (/[^\s,.:;\-–—/()•|%+×#★✦✧°~*'’"“”!?↗→←✓∞]/.test(p)) {
      // other characters (emoji, Arabic...) – only digits get converted
      if (/[\u0600-\u06FF]/.test(p)) return null;
    }
    out.push(toBnDigits(p));
  }
  if (!sawDigit && !sawWord) return null;
  if (!sawDigit) {
    // only month and day names may appear without a number
    const words = parts.filter((p) => /^[A-Za-z]+$/.test(p));
    if (!words.every((w) => STANDALONE.has(w))) return null;
  }
  return out.join("");
}

type Tpl = { re: RegExp; key: string };
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const normalize = (s: string) => s.replace(/\s+/g, " ").trim();

function buildTemplates(dict: Record<string, string>): Tpl[] {
  return Object.keys(dict)
    .filter((k) => /\{\d+\}/.test(k))
    .map((k) => {
      const src = k.split(/(\{\d+\})/).map((p) => (/^\{\d+\}$/.test(p) ? "(.+?)" : escapeRe(p))).join("");
      return { re: new RegExp("^" + src + "$"), key: k };
    })
    // longer literal text first so the most specific template wins
    .sort((a, b) => b.key.replace(/\{\d+\}/g, "").length - a.key.replace(/\{\d+\}/g, "").length);
}

const BN_TEMPLATES = buildTemplates(bn);

function translateCore(norm: string, depth = 0): string | null {
  if (Object.prototype.hasOwnProperty.call(bn, norm)) return bn[norm];
  const dl = translateDateLike(norm);
  if (dl !== null) return dl;
  // "12. Yusuf" style numbered items whose text is in the dictionary
  const numbered = norm.match(/^(\d+)([.)]\s+)(.+)$/);
  if (numbered && Object.prototype.hasOwnProperty.call(bn, numbered[3])) {
    return toBnDigits(numbered[1]) + numbered[2] + bn[numbered[3]];
  }
  if (depth > 1) return null;
  for (const t of BN_TEMPLATES) {
    const m = norm.match(t.re);
    if (!m) continue;
    const order = (t.key.match(/\{(\d+)\}/g) || []).map((x) => +x.slice(1, -1));
    const values: Record<number, string> = {};
    let ok = true;
    order.forEach((idx, i) => {
      const v = m[i + 1];
      const tr = translateCore(v, depth + 1);
      // a filled-in part must be a known word, a number, or a short name;
      // otherwise this is free text (for example a user's note) and stays as written
      if (tr === null && (v.length > 30 || v.split(" ").length > 4)) ok = false;
      values[idx] = tr ?? v;
    });
    if (!ok) continue;
    return bn[t.key].replace(/\{(\d+)\}/g, (_, n) => values[+n] ?? "");
  }
  return null;
}

/** Translate one piece of on-screen text; keeps its surrounding spaces. */
export function translateText(text: string): string | null {
  if (!text || !/[A-Za-z0-9]/.test(text)) return null;
  const norm = normalize(text);
  if (!norm) return null;
  const core = translateCore(norm);
  if (core === null) return null;
  const lead = text.match(/^\s*/)?.[0] ?? "";
  const trail = text.match(/\s*$/)?.[0] ?? "";
  return lead + core + trail;
}

/** For code that wants a string directly: t("Save") */
export function t(text: string, lang: Lang): string {
  if (lang === "en") return en[text] ?? text;
  return translateText(text) ?? text;
}

/* ---------------- DOM translator ---------------- */

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "CODE", "PRE"]);
const ATTRS = ["placeholder", "title", "aria-label", "alt"];

type Rec = { orig: string; out: string };
const textRecs = new WeakMap<Node, Rec>();
const attrRecs = new WeakMap<Element, Record<string, Rec>>();

function isSkipped(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP_TAGS.has(e.tagName)) return true;
    // an <option> without a value uses its text as the value, so leave it alone
    if (e.tagName === "OPTION" && !e.hasAttribute("value")) return true;
    if (e.hasAttribute("data-no-translate")) return true;
    if ((e as HTMLElement).isContentEditable) return true;
  }
  return false;
}

function processText(node: Text, lang: Lang) {
  const cur = node.nodeValue ?? "";
  const rec = textRecs.get(node);
  if (lang === "en") {
    if (rec && cur === rec.out && rec.out !== rec.orig) node.nodeValue = rec.orig;
    if (rec) textRecs.delete(node);
    return;
  }
  if (rec && cur === rec.out) return; // already ours
  if (isSkipped(node.parentElement)) return;
  const out = translateText(cur);
  if (out === null || out === cur) {
    if (rec) textRecs.delete(node);
    return;
  }
  textRecs.set(node, { orig: cur, out });
  node.nodeValue = out;
}

function processAttrs(el: Element, lang: Lang) {
  let recs = attrRecs.get(el);
  for (const a of ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const cur = el.getAttribute(a) ?? "";
    const rec = recs?.[a];
    if (lang === "en") {
      if (rec && cur === rec.out) el.setAttribute(a, rec.orig);
      if (recs) delete recs[a];
      continue;
    }
    if (rec && cur === rec.out) continue;
    if (isSkipped(el.parentElement) || el.hasAttribute("data-no-translate")) continue;
    const out = translateText(cur);
    if (out === null || out === cur) continue;
    if (!recs) { recs = {}; attrRecs.set(el, recs); }
    recs[a] = { orig: cur, out };
    el.setAttribute(a, out);
  }
}

function processTree(root: Node, lang: Lang) {
  if (root.nodeType === Node.TEXT_NODE) { processText(root as Text, lang); return; }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (SKIP_TAGS.has(el.tagName)) return;
    processAttrs(el, lang);
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n: Node | null = walker.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) processText(n as Text, lang);
    else processAttrs(n as Element, lang);
    n = walker.nextNode();
  }
}

/* ---------------- provider ---------------- */

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const langRef = useRef<Lang>("en");

  // read the saved choice before the first paint, so English doesn't flash first (F6)
  useIsoLayoutEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "bn" || saved === "en") setLangState(saved);
    } catch {}
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(STORAGE_KEY, l); } catch {}
  }, []);
  const toggle = useCallback(() => setLang(langRef.current === "en" ? "bn" : "en"), [setLang]);

  useIsoLayoutEffect(() => {
    langRef.current = lang;
    const html = document.documentElement;
    html.lang = lang === "bn" ? "bn" : "en";
    html.classList.toggle("lang-bn", lang === "bn");

    let raf = 0;
    const run = () => {
      processTree(document.body, lang);
      const titleEl = document.querySelector("title");
      if (titleEl) processTree(titleEl, lang);
    };
    // The page is already built when this runs, so the first pass happens before the first paint
    let saved: string | null = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch {}
    const waitingForSaved = saved === "bn" && lang === "en"; // the saved choice is applied on the next render
    if (!waitingForSaved) {
      run();
      html.classList.remove("i18n-pending");
    }
    // one more pass a frame later, for anything React added in the meantime
    raf = requestAnimationFrame(run);

    if (lang === "en") return () => cancelAnimationFrame(raf);

    const pending = new Set<Node>();
    let scheduled = 0;
    const flush = () => {
      scheduled = 0;
      const nodes = Array.from(pending);
      pending.clear();
      for (const n of nodes) if (n.isConnected) processTree(n, langRef.current);
    };
    const observer = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === "characterData") pending.add(m.target);
        else if (m.type === "attributes") pending.add(m.target);
        else m.addedNodes.forEach((n) => pending.add(n));
      }
      if (!scheduled) scheduled = requestAnimationFrame(flush);
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
    return () => {
      cancelAnimationFrame(raf);
      if (scheduled) cancelAnimationFrame(scheduled);
      observer.disconnect();
    };
  }, [lang]);

  return <LanguageContext.Provider value={{ lang, setLang, toggle }}>{children}</LanguageContext.Provider>;
}

/** Small EN | বাংলা switch. */
export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLanguage();
  const base = "px-2 py-0.5 rounded-full transition";
  return (
    <div
      data-no-translate
      role="group"
      aria-label="Language"
      className={`flex items-center gap-0.5 p-0.5 rounded-full bg-slate-900/70 border border-white/10 backdrop-blur-md text-[11px] font-medium ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`${base} ${lang === "en" ? "bg-cyan-500/25 text-cyan-100" : "text-slate-400 hover:text-slate-200"}`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("bn")}
        aria-pressed={lang === "bn"}
        style={{ fontFamily: "var(--font-bengali), sans-serif" }}
        className={`${base} ${lang === "bn" ? "bg-cyan-500/25 text-cyan-100" : "text-slate-400 hover:text-slate-200"}`}
      >
        বাংলা
      </button>
    </div>
  );
}
