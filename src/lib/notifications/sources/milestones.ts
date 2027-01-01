// Milestones → notifications: today's open sparks (with a Done button), month-end Eclipse Review, stalled orbits.
import { peekJSON, readJSON, writeJSON, isArray, announceDataChange } from "@/lib/safeStorage";
import { MILESTONES_STORAGE_KEY_MONTHLY, MILESTONES_STORAGE_KEY_TODAY } from "@/lib/milestoneData";
import { STALE_AFTER_MS } from "@/lib/monthlyOrbits";
import type { MonthlyOrbitGoal, TodaySparkGoal } from "@/types/milestones";
import type { AlertCandidate, NotificationSource } from "../types";
import { atTimeOfDay, localDay } from "../center-time";

const DAY = 24 * 60 * 60 * 1000;

export const milestonesSource: NotificationSource = {
  id: "milestones",
  label: "Milestones",
  tone: "text-violet-200 bg-violet-500/15 border-violet-400/40",
  icon: "Target",
  kinds: [
    { id: "milestones.todayPending", label: "Today's sparks still open", description: "In the evening: how many of today's sparks are open, and a Done button on each high-priority one.", defaultOn: true, timeOfDay: { default: "20:00" } },
    { id: "milestones.eclipseReview", label: "Month-end Eclipse Review", description: "Once a day in the last 3 days of the month, or while last month's review is pending.", defaultOn: true, timeOfDay: { default: "10:00" } },
    { id: "milestones.stalled", label: "Stalled orbit", description: "When a monthly orbit hasn't moved for 7 days.", defaultOn: true },
  ],
  collect: ({ now, kind }) => {
    const out: AlertCandidate[] = [];
    const nowD = new Date(now);
    const today = localDay(nowD);

    const pendingAt = atTimeOfDay(nowD, kind("milestones.todayPending").time ?? "20:00");
    if (now >= pendingAt) {
      const tasks = (peekJSON<TodaySparkGoal[]>(MILESTONES_STORAGE_KEY_TODAY, isArray) ?? []).filter((t) => t.dateKey === today);
      const open = tasks.filter((t) => !t.completed);
      if (open.length > 0) {
        out.push({
          key: `ms:today:${today}`,
          kind: "milestones.todayPending",
          fireAt: pendingAt,
          title: open.length === 1 ? "1 of today's sparks is still open" : `${open.length} of today's sparks are still open`,
          href: "/milestones?section=daily",
          expiresAt: atTimeOfDay(nowD, "23:59"),
        });
        open
          .filter((t) => t.priority === "high")
          .slice(0, 3)
          .forEach((t) => {
            out.push({
              key: `ms:task:${t.id}:${today}`,
              kind: "milestones.todayPending",
              fireAt: pendingAt,
              title: "High-priority spark still open",
              body: t.title,
              bodyIsUser: true,
              href: "/milestones?section=daily",
              expiresAt: atTimeOfDay(nowD, "23:59"),
              action: { id: "done", label: "Done", payload: { id: t.id } },
            });
          });
      }
    }

    const orbits = peekJSON<MonthlyOrbitGoal[]>(MILESTONES_STORAGE_KEY_MONTHLY, isArray) ?? [];
    const curIdx = nowD.getFullYear() * 12 + nowD.getMonth();
    const open = orbits.filter((o) => !o.reviewStatus && typeof o.month === "number" && typeof o.year === "number");
    const daysLeft = new Date(nowD.getFullYear(), nowD.getMonth() + 1, 0).getDate() - nowD.getDate() + 1;
    const pastPending = open.some((o) => o.year * 12 + o.month < curIdx);
    const thisMonthOpen = open.some((o) => o.year * 12 + o.month === curIdx);
    const reviewAt = atTimeOfDay(nowD, kind("milestones.eclipseReview").time ?? "10:00");
    if (now >= reviewAt && (pastPending || (daysLeft <= 3 && thisMonthOpen))) {
      out.push({
        key: `ms:eclipse:${today}`,
        kind: "milestones.eclipseReview",
        fireAt: reviewAt,
        title: pastPending ? "Last month's Eclipse Review is waiting" : "The Eclipse Review is open for this month",
        href: "/milestones?section=monthly",
        expiresAt: atTimeOfDay(nowD, "23:59"),
      });
    }

    open
      .filter((o) => o.year * 12 + o.month === curIdx)
      .forEach((o) => {
        const last = o.lastPulseAt && o.lastPulseAt > (o.updatedAt ?? 0) ? o.lastPulseAt : o.updatedAt ?? o.createdAt;
        if (!last) return;
        const stalledAt = last + STALE_AFTER_MS;
        out.push({
          key: `ms:stalled:${o.id}:${last}`,
          kind: "milestones.stalled",
          fireAt: stalledAt,
          title: "An orbit hasn't moved for 7 days",
          body: o.title,
          bodyIsUser: true,
          href: "/milestones?section=monthly",
          expiresAt: stalledAt + 7 * DAY,
        });
      });
    return out;
  },
  actions: {
    // "Done" marks that spark complete in Today's Sparks
    done: (payload) => {
      const id = String(payload.id || "");
      const r = readJSON<TodaySparkGoal[]>(MILESTONES_STORAGE_KEY_TODAY, [], isArray);
      if (r.status !== "ok" || !r.value.some((t) => t.id === id)) return false;
      const next = r.value.map((t) => (t.id === id ? { ...t, completed: true, completedAt: Date.now() } : t));
      const ok = writeJSON(MILESTONES_STORAGE_KEY_TODAY, next);
      if (ok) announceDataChange(MILESTONES_STORAGE_KEY_TODAY);
      return ok;
    },
  },
};
