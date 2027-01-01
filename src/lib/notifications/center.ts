// Notification center: the one place that decides what reaches the user and when.
import { peekJSON, writeJSON, isObject } from "@/lib/safeStorage";
import { SOURCES } from "./sources";
import { hmToMinutes } from "./center-time";
export { hmToMinutes, atTimeOfDay } from "./center-time";
import type {
  AlertCandidate,
  CollectContext,
  KindSetting,
  NotificationItem,
  NotificationSettings,
  NotificationSource,
  NotificationStore,
} from "./types";

export const NOTIFY_STORE_KEY = "be_talha_notifications_v1";
export const NOTIFY_SETTINGS_KEY = "be_talha_notification_settings_v1";
export const NOTIFY_CHANGED_EVENT = "betalha-notifications-changed";

const HOUR = 60 * 60 * 1000;
const DEFAULT_EXPIRY = 6 * HOUR; // an alert more than 6 hours late is dropped, not shown
const MAX_ITEMS = 150;
const SEEN_KEEP = 45 * 24 * HOUR;

export const DEFAULT_SETTINGS: NotificationSettings = {
  kinds: {},
  quietHours: { enabled: false, start: "22:30", end: "05:00" },
  sound: true,
  toasts: true,
};

export function sourceById(id: string): NotificationSource | undefined {
  return SOURCES.find((s) => s.id === id);
}

export function kindDef(id: string) {
  for (const s of SOURCES) {
    const k = s.kinds.find((x) => x.id === id);
    if (k) return k;
  }
  return undefined;
}

/* ---------------- settings ---------------- */

export function loadNotifySettings(): NotificationSettings {
  const raw = typeof window !== "undefined" ? peekJSON<NotificationSettings>(NOTIFY_SETTINGS_KEY, isObject) : null;
  if (!raw) return { ...DEFAULT_SETTINGS, kinds: {} };
  return {
    kinds: isObject(raw.kinds) ? raw.kinds : {},
    quietHours: { ...DEFAULT_SETTINGS.quietHours, ...(isObject(raw.quietHours) ? raw.quietHours : {}) },
    sound: typeof raw.sound === "boolean" ? raw.sound : DEFAULT_SETTINGS.sound,
    toasts: typeof raw.toasts === "boolean" ? raw.toasts : DEFAULT_SETTINGS.toasts,
  };
}

export function saveNotifySettings(s: NotificationSettings) {
  writeJSON(NOTIFY_SETTINGS_KEY, s);
  announce();
}

/** A kind's setting with its defaults filled in */
export function effectiveKind(settings: NotificationSettings, id: string): Required<Pick<KindSetting, "enabled">> & KindSetting {
  const def = kindDef(id);
  const saved = settings.kinds[id] ?? {};
  return {
    enabled: typeof saved.enabled === "boolean" ? saved.enabled : def?.defaultOn ?? false,
    lead: typeof saved.lead === "number" ? saved.lead : def?.lead?.default,
    time: typeof saved.time === "string" ? saved.time : def?.timeOfDay?.default,
  };
}

/* ---------------- store ---------------- */

function isStore(v: unknown): boolean {
  return isObject(v) && Array.isArray((v as NotificationStore).items) && isObject((v as NotificationStore).seen);
}

export function loadStore(): NotificationStore {
  if (typeof window === "undefined") return { items: [], seen: {} };
  return peekJSON<NotificationStore>(NOTIFY_STORE_KEY, isStore) ?? { items: [], seen: {} };
}

export function saveStore(store: NotificationStore) {
  const now = Date.now();
  const seen: Record<string, number> = {};
  Object.entries(store.seen).forEach(([k, t]) => {
    if (now - t < SEEN_KEEP) seen[k] = t;
  });
  const items = [...store.items].sort((a, b) => b.at - a.at).slice(0, MAX_ITEMS);
  writeJSON(NOTIFY_STORE_KEY, { items, seen });
  announce();
}

function announce() {
  try {
    window.dispatchEvent(new CustomEvent(NOTIFY_CHANGED_EVENT));
  } catch {
    /* ignore */
  }
}

/* ---------------- time helpers ---------------- */


export function inQuietHours(settings: NotificationSettings, now: number): boolean {
  const q = settings.quietHours;
  if (!q.enabled) return false;
  const d = new Date(now);
  const cur = d.getHours() * 60 + d.getMinutes();
  const a = hmToMinutes(q.start);
  const b = hmToMinutes(q.end);
  if (a === b) return false;
  return a < b ? cur >= a && cur < b : cur >= a || cur < b;
}

/* ---------------- the check ---------------- */

export interface CheckResult {
  /** alerts that became visible now (new ones and snoozes that came back) */
  fresh: NotificationItem[];
  /** true when quiet hours keep toasts and sound back */
  quiet: boolean;
}

/**
 * Asks every source what is due, adds what hasn't been announced yet, and brings back snoozed alerts
 * whose time has come. Safe to call often: an event's key is remembered, so it is never added twice.
 */
export function runCheck(now = Date.now()): CheckResult {
  const settings = loadNotifySettings();
  const store = loadStore();
  const ctx: CollectContext = { now, kind: (id) => effectiveKind(settings, id) };
  const fresh: NotificationItem[] = [];

  for (const source of SOURCES) {
    let candidates: AlertCandidate[] = [];
    try {
      candidates = source.collect(ctx);
    } catch {
      candidates = []; // one module's problem never stops the others
    }
    for (const c of candidates) {
      if (store.seen[c.key]) continue;
      if (!ctx.kind(c.kind).enabled) continue;
      if (c.fireAt > now) continue;
      const expires = c.expiresAt ?? c.fireAt + DEFAULT_EXPIRY;
      if (now > expires) continue;
      const item: NotificationItem = {
        id: `n-${now}-${Math.random().toString(36).slice(2, 7)}`,
        key: c.key,
        kind: c.kind,
        source: source.id,
        title: c.title,
        body: c.body,
        bodyIsUser: c.bodyIsUser,
        href: c.href,
        at: c.fireAt,
        deliveredAt: now,
        read: false,
        action: c.action,
      };
      store.seen[c.key] = now;
      store.items.push(item);
      fresh.push(item);
    }
  }

  // Snoozed alerts come back exactly when asked
  store.items.forEach((it) => {
    if (it.snoozedUntil && it.snoozedUntil <= now) {
      it.snoozedUntil = undefined;
      it.read = false;
      it.deliveredAt = now;
      fresh.push(it);
    }
  });

  if (fresh.length > 0) saveStore(store);
  return { fresh, quiet: inQuietHours(settings, now) };
}

/* ---------------- changes from the panel ---------------- */

function update(fn: (s: NotificationStore) => void) {
  const s = loadStore();
  fn(s);
  saveStore(s);
}

export const markRead = (id: string) => update((s) => s.items.forEach((i) => i.id === id && (i.read = true)));
export const markAllRead = () => update((s) => s.items.forEach((i) => !i.snoozedUntil && (i.read = true)));
export const removeItem = (id: string) => update((s) => (s.items = s.items.filter((i) => i.id !== id)));
export const clearRead = () => update((s) => (s.items = s.items.filter((i) => !i.read || i.snoozedUntil)));
export const snoozeItem = (id: string, until: number) =>
  update((s) => s.items.forEach((i) => i.id === id && ((i.snoozedUntil = until), (i.read = true))));

/** Runs an alert's button (e.g. "Prayed") through the module that made it */
export function runAction(id: string): boolean {
  const s = loadStore();
  const it = s.items.find((i) => i.id === id);
  if (!it || !it.action) return false;
  const fn = sourceById(it.source)?.actions?.[it.action.id];
  const ok = fn ? fn(it.action.payload ?? {}) : false;
  if (ok) {
    it.actionDone = true;
    it.read = true;
    saveStore(s);
  }
  return ok;
}

/** Snooze choices: 10 minutes, 1 hour, tomorrow morning (7:00) */
export function snoozeUntil(choice: "10m" | "1h" | "morning", now = Date.now()): number {
  if (choice === "10m") return now + 10 * 60 * 1000;
  if (choice === "1h") return now + HOUR;
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  d.setHours(7, 0, 0, 0);
  return d.getTime();
}
