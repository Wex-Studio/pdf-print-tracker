"use client";

import { useState } from "react";
import { ArrowRight, Plus, X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  categories: string[];
  currentCategory: string;
  fileName: string;
  onConfirm: (newCategory: string) => void;
};

export default function ChangeCategoryModal({
  open,
  onClose,
  categories,
  currentCategory,
  fileName,
  onConfirm,
}: Props) {
  const [selected, setSelected] = useState(currentCategory);
  const [creating, setCreating] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [tempCategories, setTempCategories] = useState<string[]>([]);

  if (!open) return null;

  const finalCategory = creating ? newCategory : selected;
  const allCategories = [...categories, ...tempCategories];

  function reset() {
    setSelected(currentCategory);
    setNewCategory("");
    setTempCategories([]);
    setCreating(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl p-5 relative">
        {/* CLOSE */}
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition cursor-pointer">
          <X size={18} />
        </button>

        {/* HEADER */}
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Change Category
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            Move "{fileName}" to a different category
          </p>
        </div>

        {/* CATEGORY SELECT */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Select Category</p>
            {!creating && (
              <button onClick={() => setCreating(true)}
                className="text-indigo-600 dark:text-indigo-400 text-xs flex items-center gap-1 hover:underline cursor-pointer">
                <Plus size={12} /> Create New
              </button>
            )}
          </div>

          {!creating ? (
            <div className="flex flex-wrap gap-1.5">
              {allCategories.map((cat) => {
                const isActive = selected === cat;
                const isCurrent = cat === currentCategory;
                const isTemp = tempCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    disabled={isCurrent}
                    onClick={() => setSelected(cat)}
                    className={`px-3 py-1 rounded-lg border text-xs font-medium transition cursor-pointer
                      ${isCurrent
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 cursor-not-allowed"
                        : isActive
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                        : isTemp
                        ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-300 dark:border-green-700 border-dashed"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                  >
                    {isActive && !isCurrent && "✓ "}{cat}
                    {isCurrent && " (current)"}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex gap-2">
              <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)}
                placeholder="New category name…"
                className="flex-1 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <button type="button"
                onClick={() => {
                  const v = newCategory.trim();
                  if (!v) return;
                  if (!categories.includes(v) && !tempCategories.includes(v)) {
                    setTempCategories((p) => [...p, v]);
                  }
                  setSelected(v);
                  setNewCategory("");
                  setCreating(false);
                }}
                className="px-3 py-1.5 text-xs rounded-lg bg-green-600 text-white hover:bg-green-700 transition cursor-pointer font-medium">
                Add
              </button>
              <button onClick={() => { setCreating(false); setNewCategory(""); }}
                className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-lg text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition">
                Cancel
              </button>
            </div>
          )}

          {/* PREVIEW */}
          {finalCategory && finalCategory !== currentCategory && (
            <div className="flex items-center gap-2 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-lg px-3 py-2 text-xs text-indigo-700 dark:text-indigo-400">
              <span className="font-semibold">{currentCategory || "—"}</span>
              <ArrowRight size={12} className="flex-shrink-0" />
              <span className="font-semibold">{finalCategory || "—"}</span>
            </div>
          )}
        </div>

        {/* ACTIONS */}
        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose}
            className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition">
            Cancel
          </button>
          <button
            disabled={!finalCategory || finalCategory === currentCategory}
            onClick={() => {
              if (!finalCategory || finalCategory === currentCategory) return;
              onConfirm(finalCategory);
              reset();
              onClose();
            }}
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold hover:bg-slate-700 dark:hover:bg-slate-200 cursor-pointer transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Move
          </button>
        </div>
      </div>
    </div>
  );
}
