// Nebula Forge → notifications: a morning reminder of today's steps, with a Done button on each.
import { peekJSON, readJSON, writeJSON, isObject, isArray, announceDataChange } from "@/lib/safeStorage";
import { FORGE_KEY } from "@/lib/nebulaForge/store";
import type { ForgeStore } from "@/types/nebulaForge";
import type { AlertCandidate, NotificationSource } from "../types";
import { atTimeOfDay, localDay } from "../center-time";

const validStore = (v: unknown) => isObject(v) && isArray((v as { goals?: unknown }).goals);

export const forgeSource: NotificationSource = {
  id: "forge",
  label: "Nebula Forge",
  tone: "text-amber-100 bg-amber-400/10 border-amber-300/40",
  icon: "Hammer",
  kinds: [
    {
      id: "forge.todaySteps",
      label: "Today's Forge steps",
      description: "In the morning: the steps planned for today in your active goals, with a Done button on each.",
      defaultOn: true,
      timeOfDay: { default: "08:00" },
    },
  ],
  collect: ({ now, kind }) => {
    const out: AlertCandidate[] = [];
    const nowD = new Date(now);
    const today = localDay(nowD);
    const at = atTimeOfDay(nowD, kind("forge.todaySteps").time ?? "08:00");
    if (now < at) return out;
    const store = peekJSON<ForgeStore>(FORGE_KEY, validStore);
    const items = (store?.goals ?? []).flatMap((g) =>
      g && g.status === "active" && isArray(g.steps) ? g.steps.filter((s) => s && s.date === today && s.status !== "done").map((s) => ({ g, s })) : []
    );
    if (!items.length) return out;
    out.push({
      key: `nf:today:${today}`,
      kind: "forge.todaySteps",
      fireAt: at,
      title: items.length === 1 ? "1 Nebula Forge step today" : `${items.length} Nebula Forge steps today`,
      href: "/nebula-forge",
      expiresAt: atTimeOfDay(nowD, "23:59"),
    });
    items.slice(0, 3).forEach(({ g, s }) => {
      out.push({
        key: `nf:step:${s.id}:${today}`,
        kind: "forge.todaySteps",
        fireAt: at,
        title: "Forge step for today",
        body: s.title,
        bodyIsUser: true,
        href: `/nebula-forge?goal=${encodeURIComponent(g.id)}`,
        expiresAt: atTimeOfDay(nowD, "23:59"),
        action: { id: "done", label: "Done", payload: { goalId: g.id, stepId: s.id } },
      });
    });
    return out;
  },
  actions: {
    // "Done" ticks that step in Nebula Forge
    done: (payload) => {
      const goalId = String(payload.goalId || "");
      const stepId = String(payload.stepId || "");
      const r = readJSON<ForgeStore>(FORGE_KEY, { version: 1, goals: [] }, validStore);
      if (r.status !== "ok") return false;
      const g = r.value.goals.find((x) => x.id === goalId);
      if (!g || !g.steps.some((s) => s.id === stepId)) return false;
      const next: ForgeStore = {
        ...r.value,
        goals: r.value.goals.map((x) =>
          x.id !== goalId ? x : { ...x, steps: x.steps.map((s) => (s.id === stepId ? { ...s, status: "done", doneAt: new Date().toISOString() } : s)) }
        ),
      };
      const ok = writeJSON(FORGE_KEY, next);
      if (ok) announceDataChange(FORGE_KEY);
      return ok;
    },
  },
};
