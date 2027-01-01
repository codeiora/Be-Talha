/**
 * Prayer times by location.
 *
 * Times are calculated on the device with the adhan library (no internet needed).
 * The chosen place and calculation settings are saved in localStorage, and every
 * part of the app that shows prayer times reads them through usePrayerSettings().
 */

import { writeJSON } from "@/lib/safeStorage";
import { useEffect, useState } from "react";
import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
} from "adhan";

/* ---------------- places ---------------- */

export interface City {
  id: string;
  name: string;
  bn: string;
  country: string;
  countryBn: string;
  lat: number;
  lng: number;
  tz: string;
}

const BD = (id: string, name: string, bn: string, lat: number, lng: number): City => ({
  id,
  name,
  bn,
  country: "Bangladesh",
  countryBn: "বাংলাদেশ",
  lat,
  lng,
  tz: "Asia/Dhaka",
});

const W = (
  id: string,
  name: string,
  bn: string,
  country: string,
  countryBn: string,
  lat: number,
  lng: number,
  tz: string
): City => ({ id, name, bn, country, countryBn, lat, lng, tz });

/** All 64 districts of Bangladesh (district town coordinates) and major world cities. */
export const CITIES: City[] = [
  // Dhaka division
  BD("dhaka", "Dhaka", "ঢাকা", 23.8103, 90.4125),
  BD("gazipur", "Gazipur", "গাজীপুর", 23.9999, 90.4203),
  BD("narayanganj", "Narayanganj", "নারায়ণগঞ্জ", 23.6238, 90.5),
  BD("narsingdi", "Narsingdi", "নরসিংদী", 23.9322, 90.7151),
  BD("manikganj", "Manikganj", "মানিকগঞ্জ", 23.8617, 90.0003),
  BD("munshiganj", "Munshiganj", "মুন্সীগঞ্জ", 23.5422, 90.5305),
  BD("tangail", "Tangail", "টাঙ্গাইল", 24.2513, 89.9167),
  BD("kishoreganj", "Kishoreganj", "কিশোরগঞ্জ", 24.4449, 90.7766),
  BD("faridpur", "Faridpur", "ফরিদপুর", 23.6071, 89.8429),
  BD("gopalganj", "Gopalganj", "গোপালগঞ্জ", 23.005, 89.8266),
  BD("madaripur", "Madaripur", "মাদারীপুর", 23.1641, 90.1897),
  BD("rajbari", "Rajbari", "রাজবাড়ী", 23.7574, 89.6445),
  BD("shariatpur", "Shariatpur", "শরীয়তপুর", 23.2423, 90.4348),
  // Chattogram division
  BD("chattogram", "Chattogram", "চট্টগ্রাম", 22.3569, 91.7832),
  BD("coxsbazar", "Cox's Bazar", "কক্সবাজার", 21.4272, 92.0058),
  BD("cumilla", "Cumilla", "কুমিল্লা", 23.4607, 91.1809),
  BD("feni", "Feni", "ফেনী", 23.0159, 91.3976),
  BD("noakhali", "Noakhali", "নোয়াখালী", 22.8696, 91.0995),
  BD("lakshmipur", "Lakshmipur", "লক্ষ্মীপুর", 22.9425, 90.8412),
  BD("chandpur", "Chandpur", "চাঁদপুর", 23.2333, 90.6713),
  BD("brahmanbaria", "Brahmanbaria", "ব্রাহ্মণবাড়িয়া", 23.9571, 91.1119),
  BD("rangamati", "Rangamati", "রাঙ্গামাটি", 22.6533, 92.1753),
  BD("khagrachhari", "Khagrachhari", "খাগড়াছড়ি", 23.1193, 91.9847),
  BD("bandarban", "Bandarban", "বান্দরবান", 22.1953, 92.2184),
  // Rajshahi division
  BD("rajshahi", "Rajshahi", "রাজশাহী", 24.3745, 88.6042),
  BD("natore", "Natore", "নাটোর", 24.4206, 88.993),
  BD("naogaon", "Naogaon", "নওগাঁ", 24.7936, 88.9318),
  BD("chapainawabganj", "Chapainawabganj", "চাঁপাইনবাবগঞ্জ", 24.5965, 88.2776),
  BD("pabna", "Pabna", "পাবনা", 24.0064, 89.2372),
  BD("sirajganj", "Sirajganj", "সিরাজগঞ্জ", 24.4534, 89.7007),
  BD("bogura", "Bogura", "বগুড়া", 24.8465, 89.3773),
  BD("joypurhat", "Joypurhat", "জয়পুরহাট", 25.0968, 89.0227),
  // Khulna division
  BD("khulna", "Khulna", "খুলনা", 22.8456, 89.5403),
  BD("jashore", "Jashore", "যশোর", 23.1664, 89.2081),
  BD("satkhira", "Satkhira", "সাতক্ষীরা", 22.7185, 89.0705),
  BD("bagerhat", "Bagerhat", "বাগেরহাট", 22.6516, 89.7859),
  BD("narail", "Narail", "নড়াইল", 23.1725, 89.5126),
  BD("magura", "Magura", "মাগুরা", 23.4873, 89.4199),
  BD("jhenaidah", "Jhenaidah", "ঝিনাইদহ", 23.545, 89.1726),
  BD("kushtia", "Kushtia", "কুষ্টিয়া", 23.9013, 89.1205),
  BD("chuadanga", "Chuadanga", "চুয়াডাঙ্গা", 23.6402, 88.8418),
  BD("meherpur", "Meherpur", "মেহেরপুর", 23.7622, 88.6318),
  // Barishal division
  BD("barishal", "Barishal", "বরিশাল", 22.701, 90.3535),
  BD("bhola", "Bhola", "ভোলা", 22.6859, 90.6482),
  BD("patuakhali", "Patuakhali", "পটুয়াখালী", 22.3596, 90.3299),
  BD("barguna", "Barguna", "বরগুনা", 22.0953, 90.1121),
  BD("pirojpur", "Pirojpur", "পিরোজপুর", 22.5841, 89.972),
  BD("jhalokati", "Jhalokati", "ঝালকাঠি", 22.6406, 90.1987),
  // Sylhet division
  BD("sylhet", "Sylhet", "সিলেট", 24.8949, 91.8687),
  BD("moulvibazar", "Moulvibazar", "মৌলভীবাজার", 24.4829, 91.7774),
  BD("habiganj", "Habiganj", "হবিগঞ্জ", 24.3745, 91.4155),
  BD("sunamganj", "Sunamganj", "সুনামগঞ্জ", 25.0658, 91.395),
  // Rangpur division
  BD("rangpur", "Rangpur", "রংপুর", 25.7439, 89.2752),
  BD("dinajpur", "Dinajpur", "দিনাজপুর", 25.6217, 88.6354),
  BD("kurigram", "Kurigram", "কুড়িগ্রাম", 25.8072, 89.6295),
  BD("gaibandha", "Gaibandha", "গাইবান্ধা", 25.3288, 89.543),
  BD("nilphamari", "Nilphamari", "নীলফামারী", 25.931, 88.856),
  BD("lalmonirhat", "Lalmonirhat", "লালমনিরহাট", 25.9923, 89.2847),
  BD("thakurgaon", "Thakurgaon", "ঠাকুরগাঁও", 26.0336, 88.4616),
  BD("panchagarh", "Panchagarh", "পঞ্চগড়", 26.3411, 88.5542),
  // Mymensingh division
  BD("mymensingh", "Mymensingh", "ময়মনসিংহ", 24.7471, 90.4203),
  BD("jamalpur", "Jamalpur", "জামালপুর", 24.9375, 89.9372),
  BD("netrokona", "Netrokona", "নেত্রকোনা", 24.8835, 90.729),
  BD("sherpur", "Sherpur", "শেরপুর", 25.0205, 90.0153),
  // World
  W("makkah", "Makkah", "মক্কা", "Saudi Arabia", "সৌদি আরব", 21.4225, 39.8262, "Asia/Riyadh"),
  W("madinah", "Madinah", "মদিনা", "Saudi Arabia", "সৌদি আরব", 24.5247, 39.5692, "Asia/Riyadh"),
  W("riyadh", "Riyadh", "রিয়াদ", "Saudi Arabia", "সৌদি আরব", 24.7136, 46.6753, "Asia/Riyadh"),
  W("jeddah", "Jeddah", "জেদ্দা", "Saudi Arabia", "সৌদি আরব", 21.5433, 39.1728, "Asia/Riyadh"),
  W("dubai", "Dubai", "দুবাই", "UAE", "সংযুক্ত আরব আমিরাত", 25.2048, 55.2708, "Asia/Dubai"),
  W("abudhabi", "Abu Dhabi", "আবুধাবি", "UAE", "সংযুক্ত আরব আমিরাত", 24.4539, 54.3773, "Asia/Dubai"),
  W("doha", "Doha", "দোহা", "Qatar", "কাতার", 25.2854, 51.531, "Asia/Qatar"),
  W("kuwait", "Kuwait City", "কুয়েত সিটি", "Kuwait", "কুয়েত", 29.3759, 47.9774, "Asia/Kuwait"),
  W("muscat", "Muscat", "মাস্কাট", "Oman", "ওমান", 23.588, 58.3829, "Asia/Muscat"),
  W("manama", "Manama", "মানামা", "Bahrain", "বাহরাইন", 26.2285, 50.586, "Asia/Bahrain"),
  W("cairo", "Cairo", "কায়রো", "Egypt", "মিশর", 30.0444, 31.2357, "Africa/Cairo"),
  W("istanbul", "Istanbul", "ইস্তাম্বুল", "Türkiye", "তুরস্ক", 41.0082, 28.9784, "Europe/Istanbul"),
  W("kualalumpur", "Kuala Lumpur", "কুয়ালালামপুর", "Malaysia", "মালয়েশিয়া", 3.139, 101.6869, "Asia/Kuala_Lumpur"),
  W("singapore", "Singapore", "সিঙ্গাপুর", "Singapore", "সিঙ্গাপুর", 1.3521, 103.8198, "Asia/Singapore"),
  W("jakarta", "Jakarta", "জাকার্তা", "Indonesia", "ইন্দোনেশিয়া", -6.2088, 106.8456, "Asia/Jakarta"),
  W("karachi", "Karachi", "করাচি", "Pakistan", "পাকিস্তান", 24.8607, 67.0011, "Asia/Karachi"),
  W("lahore", "Lahore", "লাহোর", "Pakistan", "পাকিস্তান", 31.5204, 74.3587, "Asia/Karachi"),
  W("delhi", "New Delhi", "নয়াদিল্লি", "India", "ভারত", 28.6139, 77.209, "Asia/Kolkata"),
  W("kolkata", "Kolkata", "কলকাতা", "India", "ভারত", 22.5726, 88.3639, "Asia/Kolkata"),
  W("mumbai", "Mumbai", "মুম্বাই", "India", "ভারত", 19.076, 72.8777, "Asia/Kolkata"),
  W("kathmandu", "Kathmandu", "কাঠমান্ডু", "Nepal", "নেপাল", 27.7172, 85.324, "Asia/Kathmandu"),
  W("london", "London", "লন্ডন", "United Kingdom", "যুক্তরাজ্য", 51.5074, -0.1278, "Europe/London"),
  W("birmingham", "Birmingham", "বার্মিংহাম", "United Kingdom", "যুক্তরাজ্য", 52.4862, -1.8904, "Europe/London"),
  W("manchester", "Manchester", "ম্যানচেস্টার", "United Kingdom", "যুক্তরাজ্য", 53.4808, -2.2426, "Europe/London"),
  W("paris", "Paris", "প্যারিস", "France", "ফ্রান্স", 48.8566, 2.3522, "Europe/Paris"),
  W("berlin", "Berlin", "বার্লিন", "Germany", "জার্মানি", 52.52, 13.405, "Europe/Berlin"),
  W("rome", "Rome", "রোম", "Italy", "ইতালি", 41.9028, 12.4964, "Europe/Rome"),
  W("madrid", "Madrid", "মাদ্রিদ", "Spain", "স্পেন", 40.4168, -3.7038, "Europe/Madrid"),
  W("newyork", "New York", "নিউ ইয়র্ক", "USA", "যুক্তরাষ্ট্র", 40.7128, -74.006, "America/New_York"),
  W("chicago", "Chicago", "শিকাগো", "USA", "যুক্তরাষ্ট্র", 41.8781, -87.6298, "America/Chicago"),
  W("losangeles", "Los Angeles", "লস অ্যাঞ্জেলেস", "USA", "যুক্তরাষ্ট্র", 34.0522, -118.2437, "America/Los_Angeles"),
  W("toronto", "Toronto", "টরন্টো", "Canada", "কানাডা", 43.6532, -79.3832, "America/Toronto"),
  W("sydney", "Sydney", "সিডনি", "Australia", "অস্ট্রেলিয়া", -33.8688, 151.2093, "Australia/Sydney"),
  W("melbourne", "Melbourne", "মেলবোর্ন", "Australia", "অস্ট্রেলিয়া", -37.8136, 144.9631, "Australia/Melbourne"),
  W("tokyo", "Tokyo", "টোকিও", "Japan", "জাপান", 35.6762, 139.6503, "Asia/Tokyo"),
  W("seoul", "Seoul", "সিউল", "South Korea", "দক্ষিণ কোরিয়া", 37.5665, 126.978, "Asia/Seoul"),
];

/* ---------------- settings ---------------- */

export type MethodId =
  | "Karachi"
  | "MuslimWorldLeague"
  | "Egyptian"
  | "UmmAlQura"
  | "NorthAmerica"
  | "Dubai"
  | "Qatar"
  | "Kuwait"
  | "Singapore"
  | "Turkey"
  | "Tehran"
  | "MoonsightingCommittee";

export const METHODS: { id: MethodId; label: string }[] = [
  { id: "Karachi", label: "University of Islamic Sciences, Karachi" },
  { id: "MuslimWorldLeague", label: "Muslim World League" },
  { id: "Egyptian", label: "Egyptian General Authority of Survey" },
  { id: "UmmAlQura", label: "Umm al-Qura University, Makkah" },
  { id: "NorthAmerica", label: "Islamic Society of North America (ISNA)" },
  { id: "MoonsightingCommittee", label: "Moonsighting Committee Worldwide" },
  { id: "Dubai", label: "Dubai" },
  { id: "Qatar", label: "Qatar" },
  { id: "Kuwait", label: "Kuwait" },
  { id: "Singapore", label: "Singapore" },
  { id: "Turkey", label: "Diyanet, Türkiye" },
  { id: "Tehran", label: "Institute of Geophysics, Tehran" },
];

export type AsrSchool = "hanafi" | "shafi";

export interface PrayerSettings {
  /** City id from CITIES, or "device" for the browser's location */
  placeId: string;
  name: string;
  nameBn: string;
  lat: number;
  lng: number;
  tz: string;
  method: MethodId;
  asr: AsrSchool;
  /** When a device location was taken (only for placeId "device") */
  locatedAt?: number;
}

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  placeId: "dhaka",
  name: "Dhaka, Bangladesh",
  nameBn: "ঢাকা, বাংলাদেশ",
  lat: 23.8103,
  lng: 90.4125,
  tz: "Asia/Dhaka",
  method: "Karachi",
  asr: "hanafi",
};

export const PRAYER_SETTINGS_KEY = "betalha-prayer-settings-v1";
const CHANGE_EVENT = "betalha-prayer-settings-change";

function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Checks saved settings field by field; anything broken falls back to a safe default instead of crashing (C7). */
export function sanitizePrayerSettings(raw: unknown): PrayerSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_PRAYER_SETTINGS;
  const r = raw as Partial<PrayerSettings>;
  const okLat = typeof r.lat === "number" && Number.isFinite(r.lat) && r.lat >= -90 && r.lat <= 90;
  const okLng = typeof r.lng === "number" && Number.isFinite(r.lng) && r.lng >= -180 && r.lng <= 180;
  if (!okLat || !okLng) return DEFAULT_PRAYER_SETTINGS;
  const method = METHODS.some((m) => m.id === r.method) ? (r.method as MethodId) : DEFAULT_PRAYER_SETTINGS.method;
  const asr: AsrSchool = r.asr === "shafi" ? "shafi" : "hanafi";
  const tz = isValidTimeZone(r.tz) ? r.tz : DEFAULT_PRAYER_SETTINGS.tz;
  const placeId = typeof r.placeId === "string" ? r.placeId : "device";
  // A device location is kept to about 1 km only (C6)
  const round = (n: number) => (placeId === "device" ? Math.round(n * 100) / 100 : n);
  return {
    placeId,
    name: typeof r.name === "string" && r.name ? r.name : "Saved location",
    nameBn: typeof r.nameBn === "string" && r.nameBn ? r.nameBn : "সেভ করা জায়গা",
    lat: round(r.lat as number),
    lng: round(r.lng as number),
    tz,
    method,
    asr,
    locatedAt: typeof r.locatedAt === "number" ? r.locatedAt : undefined,
  };
}

export function loadPrayerSettings(): PrayerSettings {
  if (typeof window === "undefined") return DEFAULT_PRAYER_SETTINGS;
  try {
    const raw = localStorage.getItem(PRAYER_SETTINGS_KEY);
    if (!raw) return DEFAULT_PRAYER_SETTINGS;
    const clean = sanitizePrayerSettings(JSON.parse(raw));
    // Older saves could hold an exact position: store the rounded one instead
    if (JSON.stringify(clean) !== raw && clean.placeId === "device") writeJSON(PRAYER_SETTINGS_KEY, clean);
    return clean;
  } catch {
    return DEFAULT_PRAYER_SETTINGS;
  }
}

/** Forget a saved device location and go back to the default city. */
export function clearDeviceLocation(prev: PrayerSettings): PrayerSettings {
  return { ...DEFAULT_PRAYER_SETTINGS, method: prev.method, asr: prev.asr };
}

export function savePrayerSettings(s: PrayerSettings) {
  writeJSON(PRAYER_SETTINGS_KEY, s);
  try {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {}
}

export function cityToSettings(c: City, prev: PrayerSettings): PrayerSettings {
  return {
    ...prev,
    placeId: c.id,
    name: `${c.name}, ${c.country}`,
    nameBn: `${c.bn}, ${c.countryBn}`,
    lat: c.lat,
    lng: c.lng,
    tz: c.tz,
  };
}

/** Closest listed city to a point (used to name the device location). */
export function nearestCity(lat: number, lng: number): { city: City; km: number } {
  let best = CITIES[0];
  let bestKm = Infinity;
  for (const c of CITIES) {
    const dLat = ((c.lat - lat) * Math.PI) / 180;
    const dLng = ((c.lng - lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat * Math.PI) / 180) * Math.cos((c.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (km < bestKm) {
      bestKm = km;
      best = c;
    }
  }
  return { city: best, km: bestKm };
}

/** Settings that follow localStorage and update when changed anywhere in the app. */
export function usePrayerSettings(): [PrayerSettings, (s: PrayerSettings) => void] {
  const [settings, setSettings] = useState<PrayerSettings>(DEFAULT_PRAYER_SETTINGS);
  useEffect(() => {
    const sync = () => setSettings(loadPrayerSettings());
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const update = (s: PrayerSettings) => {
    setSettings(s);
    savePrayerSettings(s);
  };
  return [settings, update];
}

/* ---------------- calculation ---------------- */

export interface DayTimes {
  fajr: Date;
  sunrise: Date;
  ishraq: Date; // about 15 minutes after sunrise
  duhaEnd: Date; // a little before Zuhr (zawal)
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  nextFajr: Date;
}

function params(s: PrayerSettings, coords: Coordinates): CalculationParameters {
  const factory = (CalculationMethod as unknown as Record<string, () => CalculationParameters>)[s.method];
  const p = factory ? factory() : CalculationMethod.Karachi();
  p.madhab = s.asr === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  try {
    p.highLatitudeRule = HighLatitudeRule.recommended(coords);
  } catch {}
  return p;
}

/** Calendar date (y, m, d) of an instant in a time zone. */
function ymdInZone(at: Date, tz: string): [number, number, number] {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(at)
    .reduce<Record<string, string>>((acc, p) => ((acc[p.type] = p.value), acc), {});
  return [+parts.year, +parts.month, +parts.day];
}

function timesFor(s: PrayerSettings, y: number, m: number, d: number) {
  const coords = new Coordinates(s.lat, s.lng);
  return new PrayerTimes(coords, new Date(y, m - 1, d, 12), params(s, coords));
}

function isGood(t: PrayerTimes) {
  return [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].every((x) => x instanceof Date && !isNaN(x.getTime()));
}

/** Prayer times for the place's current local date. */
export function getDayTimes(s: PrayerSettings, at: Date = new Date()): DayTimes {
  let safe = sanitizePrayerSettings(s);
  let ymd: [number, number, number];
  try {
    ymd = ymdInZone(at, safe.tz);
  } catch {
    safe = DEFAULT_PRAYER_SETTINGS;
    ymd = ymdInZone(at, safe.tz);
  }
  return getDayTimesForDate(safe, ymd[0], ymd[1], ymd[2]);
}

/**
 * Prayer times at the chosen place for one calendar date (y, m 1-12, d).
 * The daily tracker uses the device's date here, so its record and its times are for the same day (C5).
 */
export function getDayTimesForDate(s: PrayerSettings, y: number, m: number, d: number): DayTimes {
  let safe = sanitizePrayerSettings(s);
  let t: PrayerTimes;
  try {
    t = timesFor(safe, y, m, d);
    if (!isGood(t)) throw new Error("bad times");
  } catch {
    safe = DEFAULT_PRAYER_SETTINGS;
    t = timesFor(safe, y, m, d);
  }
  s = safe;
  const tomorrow = new Date(Date.UTC(y, m - 1, d + 1));
  const next = timesFor(s, tomorrow.getUTCFullYear(), tomorrow.getUTCMonth() + 1, tomorrow.getUTCDate());
  const minutes = (n: number) => n * 60000;
  return {
    fajr: t.fajr,
    sunrise: t.sunrise,
    ishraq: new Date(t.sunrise.getTime() + minutes(15)),
    duhaEnd: new Date(t.dhuhr.getTime() - minutes(10)),
    dhuhr: t.dhuhr,
    asr: t.asr,
    maghrib: t.maghrib,
    isha: t.isha,
    nextFajr: next.fajr,
  };
}

export type WaqtId = "fajr" | "ishraq" | "dhuhr" | "asr" | "maghrib" | "isha";

/** Start and end of each waqt period shown in the app. */
export function getWaqtWindows(t: DayTimes): Record<WaqtId, [Date, Date]> {
  return {
    fajr: [t.fajr, t.sunrise],
    ishraq: [t.ishraq, t.duhaEnd],
    dhuhr: [t.dhuhr, t.asr],
    asr: [t.asr, t.maghrib],
    maghrib: [t.maghrib, t.isha],
    isha: [t.isha, t.nextFajr],
  };
}

/**
 * The waqt whose window contains `now`, or null in the gaps between windows
 * (sunrise until Ishraq, and the few minutes of zawal before Zuhr) — those are not any prayer's time (C8).
 * Before Fajr, last night's Isha is still running.
 */
export function getActiveWaqt(t: DayTimes, now: Date = new Date()): WaqtId | null {
  const order: WaqtId[] = ["fajr", "ishraq", "dhuhr", "asr", "maghrib", "isha"];
  const w = getWaqtWindows(t);
  const n = now.getTime();
  if (n < w.fajr[0].getTime()) return "isha";
  for (const id of order) if (n >= w[id][0].getTime() && n < w[id][1].getTime()) return id;
  return null;
}

/** "4:30 AM" style time in the place's time zone. Always shows AM/PM so a range is never ambiguous (C8). */
export function formatClock(at: Date, tz: string): string {
  const fmt = (zone: string) =>
    new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit", hour12: true }).format(at);
  try {
    return fmt(tz);
  } catch {
    return fmt(DEFAULT_PRAYER_SETTINGS.tz);
  }
}

export function formatRange(a: Date, b: Date, tz: string): string {
  return `${formatClock(a, tz)} - ${formatClock(b, tz)}`;
}

export function methodLabel(id: MethodId): string {
  return METHODS.find((m) => m.id === id)?.label ?? id;
}
