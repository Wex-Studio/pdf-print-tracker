"use client";

import { useState } from "react";
import { X, Plus } from "lucide-react";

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white w-full max-w-md rounded-xl shadow-lg p-6 relative">
        {/* CLOSE */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 opacity-70 hover:opacity-100"
        >
          <X size={18} />
        </button>

        {/* HEADER */}
        <div className="space-y-1 mb-4">
          <h2 className="text-lg font-semibold">Change Category</h2>
          <p className="text-sm text-gray-500">
            Move "{fileName}" to a different category
          </p>
        </div>

        {/* CATEGORY SELECT */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <p className="text-sm font-medium">Select Category</p>

            {!creating && (
              <button
                onClick={() => setCreating(true)}
                className="text-blue-600 text-sm flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus size={14} />
                Create New
              </button>
            )}
          </div>

          {!creating ? (
            <div className="flex flex-wrap gap-2">
              {[...categories, ...tempCategories].map((cat) => {
                const isActive = selected === cat;
                const isTemp = tempCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    disabled={cat === currentCategory}
                    onClick={() => setSelected(cat)}
                    className={`px-3 py-1.5 rounded-lg border text-sm transition cursor-pointer
                      disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500
                      ${
                        isActive
                          ? "bg-blue-600 text-white border-blue-600 shadow"
                          : isTemp
                            ? "bg-green-100 text-green-700 border-green-300 border-dashed"
                            : "bg-gray-100 hover:bg-gray-200"
                      }`}
                  >
                    {isActive && "✓ "}
                    {cat}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="New category..."
                className="flex-1 border rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const value = newCategory.trim();
                  if (!value) return;

                  // avoid duplicates
                  if (
                    !categories.includes(value) &&
                    !tempCategories.includes(value)
                  ) {
                    setTempCategories((prev) => [...prev, value]);
                  }

                  setSelected(value);
                  setNewCategory("");
                  setCreating(false);
                }}
                className="px-3 py-2 text-sm rounded-md bg-green-600 text-white hover:bg-green-700 transition cursor-pointer"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setCreating(false);
                  setNewCategory("");
                }}
                className="px-3 py-2 border rounded-md text-sm hover:bg-gray-100 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {/* PREVIEW */}
          <div className="bg-blue-50 border border-blue-200 text-blue-700 text-sm rounded-lg px-3 py-2">
            Moving from <strong>{currentCategory || "—"}</strong> to{" "}
            <strong>{finalCategory || "—"}</strong>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="flex justify-end gap-2 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-md border hover:bg-gray-100 text-sm cursor-pointer"
          >
            Cancel
          </button>

          <button
            onClick={() => {
              if (!finalCategory) return;
              onConfirm(finalCategory);
              // 🔥 RESET EVERYTHING CLEANLY
              setSelected(currentCategory);
              setNewCategory("");
              setTempCategories([]);
              setCreating(false);
              onClose();
            }}
            className="px-4 py-2 rounded-md bg-black text-white hover:bg-black/90 text-sm cursor-pointer"
          >
            Move to Category
          </button>
        </div>
      </div>
    </div>
  );
}
