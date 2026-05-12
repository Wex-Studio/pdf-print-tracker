"use client";

import { FileText, Plus, Upload, X } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import PaperTypeSelect from "./PaperTypeSelect";
import { OptionsToggle } from "./OptionsToggle";
import { TOGGLE_CONFIG, ToggleKey } from "@/lib/utils";
import { usePDFStore } from "@/lib/store/pdfStore";

type Props = {
  open: boolean;
  onClose: () => void;
  categories: string[];
  onAdd: (data: any, onProgress?: (progress: number) => void) => Promise<void>;
};

const QUICK_TOGGLES: ToggleKey[] = ["doubleSided", "laminated", "ignored", "allPrinted", "showT"];

export default function AddPDFModal({ open, onClose, categories, onAdd }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pdfs = usePDFStore((s) => s.pdfs);

  const [file, setFile] = useState<File | null>(null);
  const [selected, setSelected] = useState("");
  const [creating, setCreating] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [tempCategories, setTempCategories] = useState<string[]>([]);
  const [paperType, setPaperType] = useState("normal");
  const [toggles, setToggles] = useState(() =>
    Object.fromEntries(Object.keys(TOGGLE_CONFIG).map((k) => [k, false])),
  );
  const [priority, setPriority] = useState("normal");
  const [printRound, setPrintRound] = useState(1);
  const [tag, setTag] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dupWarning, setDupWarning] = useState("");

  function resetForm() {
    setFile(null);
    setSelected("");
    setCreating(false);
    setNewCategory("");
    setTempCategories([]);
    setPaperType("normal");
    setToggles(Object.fromEntries(Object.keys(TOGGLE_CONFIG).map((k) => [k, false])));
    setPriority("normal");
    setPrintRound(1);
    setTag("");
    setNotes("");
    setError("");
    setProgress(0);
    setDupWarning("");
  }

  useEffect(() => {
    if (!open) resetForm();
  }, [open]);

  useEffect(() => {
    if (file) {
      const dup = pdfs.find((p) => p.name === file.name);
      setDupWarning(dup ? `A file named "${file.name}" already exists in category "${dup.folder}".` : "");
    }
  }, [file, pdfs]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) { setError("Please select a PDF file."); return; }
    if (!selected) { setError("Please select a category."); return; }

    setError("");
    setLoading(true);
    try {
      await onAdd(
        {
          file, category: selected, paperType,
          doubleSided: toggles.doubleSided,
          laminated: toggles.laminated,
          allPrinted: toggles.allPrinted, showT: toggles.showT,
          ignored: toggles.ignored,
          gloss: false, bleed: false,
          priority, printRound, tag, notes,
          copies: 1, colorMode: "color", paperWeight: 80,
        },
        setProgress,
      );
      resetForm();
      onClose();
    } catch {
      setError("Failed to add PDF. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  const allCategories = Array.from(new Set([...categories, ...tempCategories]));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="bg-indigo-600 px-5 py-4 flex items-center justify-between shrink-0 rounded-t-2xl">
          <div>
            <h2 className="text-white font-semibold text-base">Add New PDF File</h2>
            <p className="text-indigo-200 text-xs mt-0.5">Upload a PDF and configure its print settings</p>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white cursor-pointer transition" type="button">
            <X size={18} />
          </button>
        </div>

        {/* SCROLLABLE CONTENT */}
        <div className="overflow-y-auto flex-1 p-5">
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* FILE DROP */}
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                <FileText size={14} className="text-indigo-500" />
                PDF File
              </p>
              <div
                onClick={() => inputRef.current?.click()}
                className="cursor-pointer border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-5 flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 transition-all"
              >
                <Upload className="size-6 opacity-60" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {file ? file.name : "Click to select a PDF"}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500">PDF files only</p>
              </div>
              <input ref={inputRef} type="file" accept="application/pdf" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />

              {file && (
                <div className="mt-2 flex items-center justify-between bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2 text-sm">
                  <div className="flex items-center gap-2 text-green-700 dark:text-green-400 font-medium">
                    <FileText size={14} />
                    <span className="truncate max-w-sm">{file.name}</span>
                  </div>
                  <button onClick={() => setFile(null)} type="button" className="text-green-600 dark:text-green-500 hover:text-green-800 cursor-pointer ml-2 shrink-0">
                    <X size={14} />
                  </button>
                </div>
              )}

              {dupWarning && (
                <div className="mt-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700 rounded-lg px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                  ⚠ {dupWarning} You can still add it as a new entry.
                </div>
              )}
            </div>

            {/* CATEGORY */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Category</p>
                {!creating && (
                  <button onClick={() => setCreating(true)} type="button"
                    className="text-indigo-600 dark:text-indigo-400 text-xs flex items-center gap-1 hover:underline cursor-pointer">
                    <Plus size={12} /> Create New
                  </button>
                )}
              </div>
              {!creating ? (
                <div className="flex flex-wrap gap-1.5">
                  {allCategories.map((cat) => {
                    const isActive = selected === cat;
                    const isTemp = tempCategories.includes(cat);
                    return (
                      <button key={cat} type="button" onClick={() => setSelected(cat)}
                        className={`px-3 py-1 rounded-lg border text-xs font-medium transition cursor-pointer
                          ${isActive ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                          : isTemp ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-300 dark:border-green-700 border-dashed"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"}`}>
                        {isActive && "✓ "}{cat}
                      </button>
                    );
                  })}
                  {allCategories.length === 0 && (
                    <p className="text-xs text-slate-400 dark:text-slate-500 italic">No categories yet — create one</p>
                  )}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="New category name…"
                    className="flex-1 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none" />
                  <button type="button"
                    onClick={() => {
                      const v = newCategory.trim();
                      if (!v) return;
                      if (!categories.includes(v) && !tempCategories.includes(v)) setTempCategories((p) => [...p, v]);
                      setSelected(v); setNewCategory(""); setCreating(false);
                    }}
                    className="px-3 py-1.5 text-xs rounded-lg bg-green-600 text-white hover:bg-green-700 cursor-pointer transition font-medium">Add</button>
                  <button type="button" onClick={() => { setCreating(false); setNewCategory(""); }}
                    className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-lg text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition">Cancel</button>
                </div>
              )}
              {selected && (
                <div className="mt-2 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-lg px-3 py-2 text-xs text-indigo-700 dark:text-indigo-400">
                  Will be added to:{" "}
                  <span className="font-bold bg-indigo-600 text-white rounded-full px-2.5 py-0.5 ml-1">{selected}</span>
                </div>
              )}
            </div>

            {/* PAPER TYPE */}
            <PaperTypeSelect value={paperType} onChange={setPaperType} />

            {/* QUICK TOGGLES */}
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Print Options</p>
              <div className="grid grid-cols-3 gap-2">
                {QUICK_TOGGLES.map((key) => (
                  <OptionsToggle
                    key={key}
                    type={key}
                    value={toggles[key as keyof typeof toggles] ?? false}
                    onChange={() => setToggles((p) => ({ ...p, [key]: !p[key] }))}
                  />
                ))}
              </div>
            </div>

            {/* ADVANCED OPTIONS */}
            <div className="grid grid-cols-2 gap-3">
              {/* Priority */}
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)}
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none">
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">🔴 High</option>
                </select>
              </div>

              {/* Print Round */}
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Print Round</label>
                <input type="number" min={1} max={99} value={printRound}
                  onChange={(e) => setPrintRound(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>

              {/* Tag */}
              <div className="col-span-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Tag <span className="font-normal text-slate-400">(optional label, e.g. "Wave 2", "Promo")</span></label>
                <input type="text" value={tag} onChange={(e) => setTag(e.target.value)}
                  placeholder="Leave blank for none"
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
            </div>

            {/* NOTES */}
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">Notes (optional)</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
                rows={2} placeholder="Any notes about printing this file…"
                className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none resize-none" />
            </div>

            {/* PROGRESS */}
            {loading && (
              <div className="bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl px-4 py-3 space-y-2">
                <div className="flex justify-between text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                  <span>Processing PDF…</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="w-full bg-indigo-200 dark:bg-indigo-900/50 rounded-full h-2">
                  <div className="bg-indigo-600 h-full rounded-full transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {/* ERROR */}
            {error && (
              <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
                <X size={14} /> {error}
              </div>
            )}

            {/* ACTIONS */}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose}
                className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition">
                Cancel
              </button>
              <button type="submit" disabled={loading}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 cursor-pointer flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? (
                  <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />Adding…</>
                ) : (
                  <><Plus size={15} />Add File</>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
