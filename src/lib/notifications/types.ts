// Notification module: shared types.
//
// How a module joins: it gets one "source" file in ./sources that describes its alert kinds and,
// given the current time and settings, says which alerts are due (collect). It never shows anything
// itself. The notification center decides when and how an alert is shown (list, toast, sound, quiet
// hours, snooze, no repeats). A new module joins by adding a source file and listing it in sources/index.ts.

export type SourceId = string; // "calendar" | "waqt" | "hifz" | "milestones" | … (open for new modules)

export interface AlertKindDef {
  /** unique id, e.g. "waqt.before" */
  id: string;
  label: string;
  description: string;
  defaultOn: boolean;
  /** when this kind has a "how long before" choice (minutes) */
  lead?: { default: number; options: number[] };
  /** when this kind fires at a chosen time of day ("HH:MM") */
  timeOfDay?: { default: string };
}

export interface AlertAction {
  id: string;
  label: string;
  payload?: Record<string, string | number>;
}

/** An alert a source says is due. `key` is unique per event, so the same event is never shown twice. */
export interface AlertCandidate {
  key: string;
  kind: string;
  fireAt: number;
  title: string;
  body?: string;
  /** the body is the user's own text (an event title, a task): shown as written, never translated */
  bodyIsUser?: boolean;
  href: string;
  /** after this time the alert is no longer worth showing (defaults to a few hours after fireAt) */
  expiresAt?: number;
  action?: AlertAction;
}

export interface KindSetting {
  enabled: boolean;
  lead?: number;
  time?: string;
}

export interface NotificationSettings {
  kinds: Record<string, KindSetting>;
  quietHours: { enabled: boolean; start: string; end: string };
  sound: boolean;
  toasts: boolean;
}

export interface CollectContext {
  now: number;
  /** effective setting of a kind, with defaults filled in */
  kind: (id: string) => Required<Pick<KindSetting, "enabled">> & KindSetting;
}

export interface NotificationSource {
  id: SourceId;
  label: string;
  /** Tailwind classes for the chip that marks where an alert came from */
  tone: string;
  icon: string; // lucide icon name, drawn by the UI
  kinds: AlertKindDef[];
  collect: (ctx: CollectContext) => AlertCandidate[];
  /** buttons on an alert (e.g. "Prayed"); returns true when the change was saved */
  actions?: Record<string, (payload: Record<string, string | number>) => boolean>;
}

export interface NotificationItem {
  id: string;
  key: string;
  kind: string;
  source: SourceId;
  title: string;
  body?: string;
  bodyIsUser?: boolean;
  href: string;
  /** when the event happened (fireAt) */
  at: number;
  deliveredAt: number;
  read: boolean;
  snoozedUntil?: number;
  action?: AlertAction;
  /** set when the alert's button was used */
  actionDone?: boolean;
}

export interface NotificationStore {
  items: NotificationItem[];
  /** keys already delivered, with the time, so an event is never announced twice */
  seen: Record<string, number>;
}
