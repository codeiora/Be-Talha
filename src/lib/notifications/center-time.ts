// Small time helpers shared by the notification center and its sources (kept apart to avoid an import cycle).

/** minutes since midnight of "HH:MM" */
export function hmToMinutes(hm: string): number {
  const [h, m] = (hm || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** The timestamp of a local "HH:MM" on the day of `base` */
export function atTimeOfDay(base: Date, hm: string): number {
  const d = new Date(base);
  const mins = hmToMinutes(hm);
  d.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
  return d.getTime();
}

export const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
