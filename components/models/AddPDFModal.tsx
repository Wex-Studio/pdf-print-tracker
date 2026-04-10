"use client";

import { FileText, Plus, Upload, X } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import PaperTypeSelect from "./PaperTypeSelect";
import { OptionsToggle } from "./OptionsToggle";
import { TOGGLE_CONFIG, ToggleKey } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  categories: string[];
  onAdd: (data: any, onProgress?: (progress: number) => void) => Promise<void>;
};

export default function AddPDFModal({
  open,
  onClose,
  categories,
  onAdd,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);

  const [selected, setSelected] = useState("");
  const [creating, setCreating] = useState(false);
  const [newCategory, setNewCategory] = useState("");

  const [tempCategories, setTempCategories] = useState<string[]>([]);
  const finalCategory = creating ? newCategory : selected;

  const [paperType, setPaperType] = useState("normal");

  const [toggles, setToggles] = useState(() =>
    Object.fromEntries(Object.keys(TOGGLE_CONFIG).map((key) => [key, false])),
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  function ChangeToggle(key: string) {
    setToggles((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  function resetForm() {
    setFile(null);
    setSelected("");
    setCreating(false);
    setNewCategory("");
    setTempCategories([]);
    setPaperType("normal");
    setToggles(() =>
      Object.fromEntries(Object.keys(TOGGLE_CONFIG).map((key) => [key, false])),
    );
    setError("");
    setProgress(0);
  }

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    console.log("Submitting with data:", {
      file,
      category: finalCategory,
      paperType,
      ...toggles,
    });

    if (!file) {
      setError("Please select a PDF file to upload.");
      return;
    }

    if (!selected) {
      setError("Please select a category.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const data = {
        file,
        category: selected,
        paperType,
        doubleSided: toggles.doubleSided,
        gloss: toggles.gloss,
        allPrinted: toggles.allPrinted,
        showT: toggles.showT,
        ignored: toggles.ignored,
      };

      await onAdd(data, setProgress);
      resetForm();
      onClose();
    } catch (err) {
      setError("Failed to add PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div className="bg-white w-full max-w-2xl rounded-xl shadow-lg space-y-5 relative" onClick={(e) => e.stopPropagation()}>
        {/* HEADER */}
        <div className="bg-blue-500 flex flex-row items-center justify-between rounded-tl-xl rounded-tr-xl px-4">
          <div className="p-6 px-2 flex flex-col items-start justify-center">
            <span className="text-white font-semibold text-xl">
              Add New PDF File
            </span>
            <span className="text-sm text-gray-200 font-light">
              Upload a PDF and configure its print settings
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-100 cursor-pointer"
            type="button"
          >
            <X size={18} />
          </button>
        </div>
        {/* CONTENT */}
        <div className="p-6">
          <div className="flex flex-col space-y-2">
            <div className="flex flex-row gap-1 items-center font-medium text-sm">
              <FileText size={20} className="text-blue-600 " />
              PDF File
            </div>
            <form onSubmit={handleSubmit}>
              <div className="space-y-2">
                {/* FAKE DROPZONE */}
                <div
                  onClick={() => inputRef.current?.click()}
                  className="
                    cursor-pointer
                    border-2 border-dashed border-gray-300
                    rounded-xl p-6 py-2
                    flex flex-col items-center justify-center gap-2
                    text-gray-500
                    hover:border-blue-400 hover:bg-blue-50
                    transition-all
                  "
                >
                  <Upload className="size-6 opacity-70" />

                  <p className="text-lg font-bold text-gray-700">
                    {file ? file.name : "Click to select a PDF file"}
                  </p>

                  <p className="text-sm text-gray-400">PDF files only</p>
                </div>
                {/* REAL INPUT (hidden) */}
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setFile(file);
                    }
                  }}
                />
                {/* FILE PREVIEW */}
                {file && (
                  <div className="flex flex-row items-center bg-green-50 border border-green-200 rounded-lg p-3 text-sm font-semibold justify-between">
                    <div className="flex flex-row gap-2 text-green-800">
                      <FileText size={18} />
                      {file.name}
                    </div>
                    <button
                      className="text-green-600 hover:text-green-800 cursor-pointer"
                      onClick={() => setFile(null)}
                      type="button"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                {/* CATEGORY SELECT */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <p className="text-xl font-medium">Select Category</p>

                    {!creating && (
                      <button
                        onClick={() => setCreating(true)}
                        className="text-blue-600 text-sm flex items-center gap-1 hover:underline cursor-pointer"
                        type="button"
                      >
                        <Plus size={14} />
                        Create New
                      </button>
                    )}
                  </div>

                  {!creating ? (
                    <div className="flex flex-wrap gap-2">
                      {Array.from(new Set([...categories, ...tempCategories])).map((cat) => {
                        const isActive = selected === cat;
                        const isTemp = tempCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            onClick={() => setSelected(cat)}
                            className={`px-3 py-1.5 rounded-lg border text-sm transition cursor-pointer
                      disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500
                      ${
                        isActive
                          ? "bg-blue-500 text-white border-blue-500 shadow"
                          : isTemp
                            ? "bg-green-100 text-green-700 border-green-300 border-dashed"
                            : "bg-gray-100 hover:bg-gray-200"
                      }`}
                            type="button"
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
                        type="button"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {/* PREVIEW */}
                  <div className="bg-blue-50 border-2 border-blue-200 text-blue-700 text-xs rounded-lg px-3 py-3">
                    <span className="font-semibold text-blue-800">
                      Will be added to:
                      <span className="bg-blue-600 rounded-full text-white px-3 py-1 text-xs font-bold ms-2">
                        {selected || "—"}
                      </span>
                    </span>
                  </div>

                  {/* Paper Type */}
                  <PaperTypeSelect value={paperType} onChange={setPaperType} />

                  {/* Prints Options */}

                  <p className="text-xl font-bold text-gray-700">
                    Paper Options
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {Object.entries(toggles).map(([key, config]) => (
                      <OptionsToggle
                        key={key}
                        type={key as ToggleKey}
                        value={toggles[key as keyof typeof toggles]}
                        onChange={() => ChangeToggle(key)}
                      />
                    ))}
                  </div>
                  {/* ACTIONS */}
                  {loading && (
                    <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg">
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-sm font-semibold">
                          Processing PDF...
                        </span>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                        <span className="text-xs">
                          {Math.round(progress)}% complete
                        </span>
                      </div>
                    </div>
                  )}
                  {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm font-semibold">
                      {error}
                    </div>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 border rounded-md text-sm hover:bg-gray-100 cursor-pointer"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={loading}
                      className="px-16 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 cursor-pointer flex gap-2 items-center font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Adding...
                        </>
                      ) : (
                        <>
                          <Plus size={18} />
                          Add File
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
