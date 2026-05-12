"use client";

import { FileText, Folder, Plus, Upload, X } from "lucide-react";
import { useRef, useState, useEffect } from "react";

type BatchFile = {
  file: File;
  folder: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  categories: string[];
  onAddBatch: (files: BatchFile[], onProgress?: (progress: number) => void) => Promise<void>;
};

export default function AddBatchPDFModal({ open, onClose, categories, onAddBatch }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<BatchFile[]>([]);
  const [selectedFolders, setSelectedFolders] = useState<Record<number, string>>({});
  const [creating, setCreating] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [tempCategories, setTempCategories] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  function resetForm() {
    setFiles([]);
    setSelectedFolders({});
    setCreating(false);
    setNewCategory("");
    setTempCategories([]);
    setError("");
    setProgress(0);
  }

  useEffect(() => {
    if (!open) resetForm();
  }, [open]);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []).filter((f) => f.type === "application/pdf");
    if (selected.length === 0) { setError("Please select PDF files only."); return; }
    const batch: BatchFile[] = selected.map((f) => ({ file: f, folder: "Uncategorized" }));
    setFiles(batch);
    setSelectedFolders(Object.fromEntries(batch.map((_, i) => [i, "Uncategorized"])));
  }

  function updateFileFolder(index: number, folder: string) {
    setSelectedFolders((p) => ({ ...p, [index]: folder }));
    setFiles((p) => p.map((f, i) => (i === index ? { ...f, folder } : f)));
  }

  function removeFile(index: number) {
    setFiles((p) => p.filter((_, i) => i !== index));
    setSelectedFolders((p) => {
      const n = { ...p };
      delete n[index];
      return n;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (files.length === 0) { setError("Please select PDF files to upload."); return; }
    if (files.some((f) => !f.folder.trim())) { setError("Please assign folders to all files."); return; }

    setError("");
    setLoading(true);
    try {
      await onAddBatch(files, setProgress);
      resetForm();
      onClose();
    } catch {
      setError("Failed to add PDF files. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  const allCategories = Array.from(new Set([...categories, ...tempCategories]));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="bg-emerald-600 px-5 py-4 flex items-center justify-between flex-shrink-0 rounded-t-2xl">
          <div>
            <h2 className="text-white font-semibold text-base">Add Batch PDF Files</h2>
            <p className="text-emerald-200 text-xs mt-0.5">Upload multiple PDFs and assign folders to each</p>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white cursor-pointer transition" type="button">
            <X size={18} />
          </button>
        </div>

        {/* CONTENT */}
        <div className="overflow-y-auto flex-1 p-5">
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* DROP ZONE */}
            <div
              onClick={() => inputRef.current?.click()}
              className="cursor-pointer border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-6 flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition-all"
            >
              <Upload className="size-6 opacity-60" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Click to select multiple PDFs
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500">Hold Ctrl/Cmd to select multiple files</p>
            </div>
            <input ref={inputRef} type="file" accept="application/pdf" multiple className="hidden" onChange={handleFileSelect} />

            {/* FILE LIST */}
            {files.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  {files.length} file{files.length !== 1 ? "s" : ""} selected
                </p>
                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {files.map((batchFile, index) => (
                    <div key={index} className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2">
                      <FileText size={14} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">{batchFile.file.name}</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">{(batchFile.file.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <Folder size={12} className="text-slate-400 dark:text-slate-500" />
                        <select
                          value={selectedFolders[index] || "Uncategorized"}
                          onChange={(e) => updateFileFolder(index, e.target.value)}
                          className="text-xs border border-slate-300 dark:border-slate-600 rounded-md px-2 py-1 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        >
                          <option value="Uncategorized">Uncategorized</option>
                          {allCategories.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>
                      <button onClick={() => removeFile(index)} type="button"
                        className="text-slate-400 hover:text-red-500 cursor-pointer flex-shrink-0 transition">
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* NEW FOLDER */}
            <div className="flex items-center gap-2 flex-wrap">
              {!creating ? (
                <button onClick={() => setCreating(true)} type="button"
                  className="text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-1 hover:underline cursor-pointer">
                  <Plus size={12} /> Create New Folder
                </button>
              ) : (
                <>
                  <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="New folder name…"
                    className="border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                  <button type="button"
                    onClick={() => {
                      const v = newCategory.trim();
                      if (!v) return;
                      if (!categories.includes(v) && !tempCategories.includes(v)) {
                        setTempCategories((p) => [...p, v]);
                      }
                      setNewCategory("");
                      setCreating(false);
                    }}
                    className="px-3 py-1.5 text-xs rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer font-medium">
                    Add
                  </button>
                  <button type="button" onClick={() => { setCreating(false); setNewCategory(""); }}
                    className="px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-lg text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                    Cancel
                  </button>
                </>
              )}
            </div>

            {/* PROGRESS */}
            {loading && (
              <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-3 space-y-2">
                <div className="flex justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <span>Processing PDF files…</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="w-full bg-emerald-200 dark:bg-emerald-900/50 rounded-full h-2">
                  <div className="bg-emerald-600 h-full rounded-full transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {/* ERROR */}
            {error && (
              <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-xs font-medium flex items-center gap-2">
                <X size={13} /> {error}
              </div>
            )}

            {/* ACTIONS */}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose}
                className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition">
                Cancel
              </button>
              <button type="submit" disabled={loading || files.length === 0}
                className="px-6 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 cursor-pointer flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? (
                  <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />Adding…</>
                ) : (
                  <><Plus size={15} />Add {files.length || ""} File{files.length !== 1 ? "s" : ""}</>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
