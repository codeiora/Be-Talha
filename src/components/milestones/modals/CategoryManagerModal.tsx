"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Trash2, Tags, Palette } from "lucide-react";
import {
  CATEGORY_COLORS,
  CATEGORY_COLOR_KEYS,
  categoryUsage,
  newCategoryId,
  saveCategories,
  useMilestoneCategories,
  type CategoryColor,
  type StoredCategory,
} from "@/lib/milestoneCategories";

const field =
  "w-full rounded-xl bg-slate-900 border border-white/15 focus:border-amber-400 focus:outline-none px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500";

/** Rename, recolour, add and remove milestone categories. Changes are saved at once. */
export function CategoryManagerModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items } = useMilestoneCategories();
  const [mounted, setMounted] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newColor, setNewColor] = useState<CategoryColor>("teal");
  const [colorFor, setColorFor] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; used: number } | null>(null);
  const [msg, setMsg] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (open) {
      setMsg("");
      setConfirm(null);
      setColorFor(null);
      setDrafts({});
    }
  }, [open]);

  const active = items.filter((c) => !c.deleted);
  const removed = items.filter((c) => c.deleted);

  const nameTaken = (label: string, exceptId?: string) =>
    items.some((c) => !c.deleted && c.id !== exceptId && c.label.trim().toLowerCase() === label.trim().toLowerCase());

  const update = (id: string, patch: Partial<StoredCategory>) => saveCategories(items.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const rename = (c: StoredCategory) => {
    const value = (drafts[c.id] ?? c.label).trim();
    setDrafts((d) => {
      const n = { ...d };
      delete n[c.id];
      return n;
    });
    if (!value || value === c.label) return;
    if (nameTaken(value, c.id)) return setMsg("Another category already has this name.");
    setMsg("");
    update(c.id, { label: value });
  };

  const add = () => {
    const label = newLabel.trim();
    if (!label) return;
    if (nameTaken(label)) return setMsg("Another category already has this name.");
    setMsg("");
    saveCategories([...items, { id: newCategoryId(), label, color: newColor }]);
    setNewLabel("");
  };

  const askRemove = (c: StoredCategory) => {
    if (active.length <= 1) return setMsg("At least one category has to stay.");
    setMsg("");
    setConfirm({ id: c.id, used: categoryUsage(c.id) });
  };

  const remove = (id: string) => {
    update(id, { deleted: true });
    setConfirm(null);
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-start sm:items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-xl overflow-y-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="relative w-full max-w-lg my-auto rounded-3xl bg-gradient-to-b from-[#0d1530] to-slate-950 border border-amber-400/25 p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-badge tracking-wider text-amber-400/90 flex items-center gap-1.5">
                  <Tags className="w-3.5 h-3.5" />
                  CATEGORIES
                </div>
                <h3 className="text-xl font-heading text-white mt-0.5">Edit categories</h3>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-white/5 border border-white/10" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className="space-y-2">
              {active.map((c) => {
                const col = CATEGORY_COLORS[c.color];
                return (
                  <li key={c.id} className="rounded-2xl border border-white/10 bg-slate-900/50 p-2.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setColorFor(colorFor === c.id ? null : c.id)}
                        title="Change colour"
                        aria-label="Change colour"
                        className="w-7 h-7 rounded-full border border-white/20 shrink-0 flex items-center justify-center"
                        style={{ background: col.hex }}
                      >
                        <Palette className="w-3.5 h-3.5 text-slate-950/60" />
                      </button>
                      <input
                        value={drafts[c.id] ?? c.label}
                        onChange={(e) => setDrafts((d) => ({ ...d, [c.id]: e.target.value }))}
                        onBlur={() => rename(c)}
                        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                        maxLength={40}
                        aria-label="Category name"
                        className={field}
                      />
                      <button
                        type="button"
                        onClick={() => askRemove(c)}
                        aria-label="Remove category"
                        title="Remove category"
                        className="p-2 rounded-xl text-slate-500 hover:text-slate-200 hover:bg-white/5 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {colorFor === c.id && (
                      <ColorRow value={c.color} onPick={(color) => { update(c.id, { color }); setColorFor(null); }} />
                    )}
                    {confirm?.id === c.id && (
                      <div className="rounded-xl border border-amber-400/25 bg-amber-500/5 p-3 space-y-2">
                        <p className="text-xs text-amber-100/90 font-subheading leading-relaxed">
                          {confirm.used === 0
                            ? "No saved item uses this category. Remove it?"
                            : confirm.used === 1
                            ? "1 saved item uses this category. It will keep this name and colour, but the category won't be offered for new items. Remove it?"
                            : `${confirm.used} saved items use this category. They will keep this name and colour, but the category won't be offered for new items. Remove it?`}
                        </p>
                        <div className="flex gap-2">
                          <button onClick={() => remove(c.id)} className="px-3 py-1 rounded-lg text-xs border border-white/20 text-slate-100 hover:bg-white/10">
                            Remove
                          </button>
                          <button onClick={() => setConfirm(null)} className="px-3 py-1 rounded-lg text-xs border border-white/10 text-slate-400">
                            Keep
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* add */}
            <div className="rounded-2xl border border-dashed border-white/15 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full border border-white/20 shrink-0" style={{ background: CATEGORY_COLORS[newColor].hex }} />
                <input
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && add()}
                  placeholder="New category name"
                  maxLength={40}
                  className={field}
                />
                <button
                  type="button"
                  onClick={add}
                  disabled={!newLabel.trim()}
                  className="px-3 py-1.5 rounded-xl text-xs font-badge text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
              <ColorRow value={newColor} onPick={setNewColor} />
            </div>

            {msg && <p className="text-xs text-amber-200/90 font-subheading">{msg}</p>}

            {removed.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] text-slate-500 font-subheading">Removed (old items still show these)</span>
                <div className="flex flex-wrap gap-1.5">
                  {removed.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        if (nameTaken(c.label, c.id)) return setMsg("Another category already has this name.");
                        update(c.id, { deleted: false });
                      }}
                      title="Bring back"
                      className="px-2 py-1 rounded-lg border border-white/10 text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: CATEGORY_COLORS[c.color].hex }} />
                      <span data-no-translate>{c.label}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-500">Bring back</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function ColorRow({ value, onPick }: { value: CategoryColor; onPick: (c: CategoryColor) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5 pl-9">
      {CATEGORY_COLOR_KEYS.map((k) => (
        <button
          key={k}
          type="button"
          title={CATEGORY_COLORS[k].label}
          aria-label={CATEGORY_COLORS[k].label}
          onClick={() => onPick(k)}
          className={`w-6 h-6 rounded-full border transition ${value === k ? "border-white scale-110" : "border-white/10 hover:border-white/40"}`}
          style={{ background: CATEGORY_COLORS[k].hex }}
        />
      ))}
    </div>
  );
}

/** Small button that opens the category editor; sits next to each category picker. */
export function EditCategoriesButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Edit categories"
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-subheading text-slate-400 hover:text-amber-200 border border-white/5 hover:border-amber-400/30 transition ${className}`}
      >
        <Tags className="w-3 h-3" />
        <span>Edit categories</span>
      </button>
      <CategoryManagerModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
