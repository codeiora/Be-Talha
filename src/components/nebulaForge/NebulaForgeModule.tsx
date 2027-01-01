"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { ForgeGoal, ForgeStore } from "@/types/nebulaForge";
import { DATA_CHANGED_EVENT } from "@/lib/safeStorage";
import { FORGE_KEY, gateOpen, loadForge, newForgeId, saveForge } from "@/lib/nebulaForge/store";
import { useTodayKey } from "@/hooks/useTodayKey";
import { ForgeOverview } from "./ForgeOverview";
import { GoalPage } from "./GoalPage";
import { GoalEditorModal, type GoalDraft } from "./GoalEditorModal";
import { sendToCrucible } from "@/lib/nebulaForge/crucible";
import { t as tr, useLanguage } from "@/i18n/LanguageProvider";
import { ROOT_META } from "./meta";

/** Which goal is open lives in the address (?goal=<id>) so Back works and a goal can be linked. */
function readGoalParam(): string | null {
  try {
    return new URLSearchParams(window.location.search).get("goal");
  } catch {
    return null;
  }
}

export function NebulaForgeModule() {
  const today = useTodayKey();
  const { lang } = useLanguage();
  const [store, setStore] = useState<ForgeStore>({ version: 1, goals: [] });
  const [loaded, setLoaded] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ open: boolean; goal: ForgeGoal | null }>({ open: false, goal: null });

  const reload = useCallback(() => setStore(loadForge().store), []);
  // true only while this page saves, so its own save doesn't trigger a reload
  const saving = useRef(false);

  useEffect(() => {
    reload();
    setLoaded(true);
    setOpenId(readGoalParam());
    const onPop = () => setOpenId(readGoalParam());
    const onData = (e: Event) => {
      const key = (e as CustomEvent).detail?.key;
      if (key !== FORGE_KEY || saving.current) return; // other modules, or our own save
      reload();
    };
    const onStorage = (e: StorageEvent) => e.key === FORGE_KEY && reload();
    window.addEventListener("popstate", onPop);
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener(DATA_CHANGED_EVENT, onData);
      window.removeEventListener("storage", onStorage);
    };
  }, [reload]);

  const commit = useCallback((goals: ForgeGoal[]) => {
    const next: ForgeStore = { version: 1, goals };
    setStore(next);
    saving.current = true;
    saveForge(next);
    saving.current = false;
  }, []);

  const open = (id: string | null) => {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("goal", id);
    else url.searchParams.delete("goal");
    window.history.pushState(null, "", url.toString());
    setOpenId(id);
    window.scrollTo({ top: 0 });
  };

  const updateGoal = (g: ForgeGoal) => {
    const now = new Date().toISOString();
    // the Ignition Gate holds at all times: without Why and How a goal goes back to draft
    const fixed: ForgeGoal = g.status !== "draft" && !gateOpen(g) ? { ...g, status: "draft", completedAt: undefined, updatedAt: now } : { ...g, updatedAt: now };
    commit(store.goals.map((x) => (x.id === g.id ? fixed : x)));
  };

  const saveDraft = (d: GoalDraft) => {
    const now = new Date().toISOString();
    if (editor.goal) {
      updateGoal({ ...editor.goal, ...d });
    } else {
      const g: ForgeGoal = { id: newForgeId("goal"), ...d, status: "draft", steps: [], createdAt: now, updatedAt: now };
      commit([...store.goals, g]);
      open(g.id);
    }
    setEditor({ open: false, goal: null });
  };

  const toggleStep = (goalId: string, stepId: string) => {
    const g = store.goals.find((x) => x.id === goalId);
    if (!g) return;
    updateGoal({
      ...g,
      steps: g.steps.map((s) =>
        s.id !== stepId
          ? s
          : s.status === "done"
          ? { ...s, status: "todo", doneAt: undefined }
          : { ...s, status: "done", doneAt: new Date().toISOString() }
      ),
    });
  };

  if (!loaded) return null;

  const current = openId ? store.goals.find((g) => g.id === openId) ?? null : null;

  return (
    <>
      {current ? (
        <GoalPage
          goal={current}
          today={today}
          onBack={() => open(null)}
          onEdit={() => setEditor({ open: true, goal: current })}
          onUpdate={updateGoal}
          onIgnite={() => gateOpen(current) && updateGoal({ ...current, status: "active", ignitedAt: current.ignitedAt ?? new Date().toISOString() })}
          onSendToCrucible={() => {
            const rc = current.debrief?.rootCause;
            const ok = sendToCrucible(current, {
              from: tr("From Nebula Forge", lang),
              rootCause: rc ? `${tr("Root Cause", lang)}: ${tr(ROOT_META[rc].label, lang)}` : null,
              friction: tr("Friction", lang),
              rule: tr("Next-Run Rule", lang),
            });
            if (ok)
              updateGoal({
                ...current,
                debrief: { friction: [], rootCause: null, nextRunRule: "", ...current.debrief, crucibleSentAt: new Date().toISOString() },
              });
          }}
          onDelete={() => {
            commit(store.goals.filter((g) => g.id !== current.id));
            open(null);
          }}
        />
      ) : (
        <ForgeOverview
          goals={store.goals}
          today={today}
          onNew={() => setEditor({ open: true, goal: null })}
          onOpen={open}
          onToggleStep={toggleStep}
          onMoveStep={(goalId, stepId, date) => {
            const g = store.goals.find((x) => x.id === goalId);
            if (g) updateGoal({ ...g, steps: g.steps.map((s) => (s.id === stepId ? { ...s, date } : s)) });
          }}
        />
      )}
      <GoalEditorModal
        open={editor.open}
        editing={editor.goal}
        today={today}
        onClose={() => setEditor({ open: false, goal: null })}
        onSave={saveDraft}
      />
    </>
  );
}
