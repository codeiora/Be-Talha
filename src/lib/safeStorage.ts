// Safe localStorage helpers.
// - Each key is read on its own: a broken key never stops the others from loading.
// - Unreadable data is never silently overwritten: a copy is set aside first and the user is told.
// - A failed save is reported on screen instead of only in the console.

export const STORAGE_ERROR_EVENT = "betalha-storage-error";
export const STORAGE_CORRUPT_EVENT = "betalha-storage-corrupt";
export const QUARANTINE_PREFIX = "be_talha_corrupt__";

export type ReadStatus = "ok" | "missing" | "corrupt";

export interface ReadResult<T> {
  value: T;
  status: ReadStatus;
}

function emit(name: string, detail: Record<string, unknown>) {
  try {
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(name, { detail }));
  } catch {
    /* ignore */
  }
}

/** Keep a copy of unreadable data under a separate key so nothing is lost, then tell the user. */
export function quarantine(key: string, raw: string) {
  try {
    const copyKey = `${QUARANTINE_PREFIX}${key}__${Date.now()}`;
    localStorage.setItem(copyKey, raw);
  } catch {
    /* if even the copy cannot be written, the original is still left untouched */
  }
  emit(STORAGE_CORRUPT_EVENT, { key });
}

/**
 * Read one key as JSON.
 * - missing → fallback, status "missing"
 * - unparsable or rejected by `validate` → fallback, status "corrupt", original copied aside
 */
export function readJSON<T>(key: string, fallback: T, validate?: (v: unknown) => boolean): ReadResult<T> {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { value: fallback, status: "missing" };
  }
  if (raw === null) return { value: fallback, status: "missing" };
  try {
    const parsed = JSON.parse(raw);
    if (validate && !validate(parsed)) throw new Error("invalid shape");
    return { value: parsed as T, status: "ok" };
  } catch {
    quarantine(key, raw);
    return { value: fallback, status: "corrupt" };
  }
}

/**
 * Read a key without side effects: no quarantine, no notice. For background readers
 * (the notification checks run every half minute) that must never touch the data.
 */
export function peekJSON<T>(key: string, validate?: (v: unknown) => boolean): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const v = JSON.parse(raw);
    if (validate && !validate(v)) return null;
    return v as T;
  } catch {
    return null;
  }
}

/** Tells open pages that a module's data changed somewhere else (e.g. a button in the notification panel). */
export const DATA_CHANGED_EVENT = "betalha-data-changed";
export function announceDataChange(key: string) {
  emit(DATA_CHANGED_EVENT, { key });
}

/** Write one key as JSON. Returns false (and tells the user) when the browser refuses the save. */
export function writeJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.error("Save failed for", key, e);
    emit(STORAGE_ERROR_EVENT, { key });
    return false;
  }
}

export function writeRaw(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.error("Save failed for", key, e);
    emit(STORAGE_ERROR_EVENT, { key });
    return false;
  }
}

export const isArray = (v: unknown) => Array.isArray(v);
export const isObject = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);

// ---- Backup (export / import) ----------------------------------------------

const BACKUP_PREFIXES = ["be_talha_", "betalha-"];
// Downloaded ayah text caches can be fetched again, so they are left out of a backup
const BACKUP_SKIP = [/^be_talha_ayah_cache_/, /^cached_ayah_/, new RegExp(`^${QUARANTINE_PREFIX}`)];

export interface BackupFile {
  app: "be-talha";
  version: 1;
  exportedAt: string;
  data: Record<string, string>;
}

export function collectBackup(): BackupFile {
  const data: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    if (!BACKUP_PREFIXES.some((p) => k.startsWith(p))) continue;
    if (BACKUP_SKIP.some((re) => re.test(k))) continue;
    const v = localStorage.getItem(k);
    if (v !== null) data[k] = v;
  }
  return { app: "be-talha", version: 1, exportedAt: new Date().toISOString(), data };
}

export function downloadBackup() {
  const backup = collectBackup();
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  a.href = url;
  a.download = `be-talha-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return Object.keys(backup.data).length;
}

/** Check a backup file before anything is written. */
export function parseBackup(text: string): BackupFile | null {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || parsed.app !== "be-talha" || parsed.version !== 1 || !isObject(parsed.data)) return null;
    const data: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed.data as Record<string, unknown>)) {
      if (typeof v !== "string") return null;
      if (!BACKUP_PREFIXES.some((p) => k.startsWith(p))) continue;
      data[k] = v;
    }
    return { ...parsed, data };
  } catch {
    return null;
  }
}

/** Replace the app's saved data with a backup. Returns how many keys were written, or -1 on failure. */
export function restoreBackup(backup: BackupFile): number {
  try {
    // Remove current app keys first so the result matches the backup exactly
    const current: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && BACKUP_PREFIXES.some((p) => k.startsWith(p)) && !BACKUP_SKIP.some((re) => re.test(k))) current.push(k);
    }
    // Keep a safety copy of what is there now, in case the restore is a mistake
    const safety = collectBackup();
    current.forEach((k) => localStorage.removeItem(k));
    let n = 0;
    try {
      for (const [k, v] of Object.entries(backup.data)) {
        localStorage.setItem(k, v);
        n++;
      }
    } catch (e) {
      // Put the previous data back if the browser runs out of room halfway
      Object.keys(backup.data).forEach((k) => localStorage.removeItem(k));
      for (const [k, v] of Object.entries(safety.data)) localStorage.setItem(k, v);
      throw e;
    }
    return n;
  } catch (e) {
    console.error("Restore failed", e);
    emit(STORAGE_ERROR_EVENT, { key: "backup" });
    return -1;
  }
}
