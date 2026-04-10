"use client";

import { FileText, Plus, Upload, X, Folder } from "lucide-react";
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

export default function AddBatchPDFModal({
  open,
  onClose,
  categories,
  onAddBatch,
}: Props) {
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
    if (!open) {
      resetForm();
    }
  }, [open]);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(e.target.files || []);
    const pdfFiles = selectedFiles.filter(file => file.type === 'application/pdf');

    if (pdfFiles.length === 0) {
      setError("Please select PDF files only.");
      return;
    }

    const newBatchFiles: BatchFile[] = pdfFiles.map(file => ({
      file,
      folder: "Uncategorized"
    }));

    setFiles(newBatchFiles);

    // Initialize folder selections
    const initialFolders: Record<number, string> = {};
    newBatchFiles.forEach((_, index) => {
      initialFolders[index] = "Uncategorized";
    });
    setSelectedFolders(initialFolders);
  }

  function updateFileFolder(index: number, folder: string) {
    setSelectedFolders(prev => ({
      ...prev,
      [index]: folder
    }));

    setFiles(prev => prev.map((file, i) =>
      i === index ? { ...file, folder } : file
    ));
  }

  function removeFile(index: number) {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setSelectedFolders(prev => {
      const newFolders = { ...prev };
      delete newFolders[index];
      return newFolders;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (files.length === 0) {
      setError("Please select PDF files to upload.");
      return;
    }

    // Check if all files have valid folders
    const invalidFiles = files.filter(file => !file.folder.trim());
    if (invalidFiles.length > 0) {
      setError("Please assign folders to all files.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      await onAddBatch(files, setProgress);
      resetForm();
      onClose();
    } catch (err) {
      setError("Failed to add PDF files. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div className="bg-white w-full max-w-4xl rounded-xl shadow-lg space-y-5 relative max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* HEADER */}
        <div className="bg-green-500 flex flex-row items-center justify-between rounded-tl-xl rounded-tr-xl px-4">
          <div className="p-6 px-2 flex flex-col items-start justify-center">
            <span className="text-white font-semibold text-xl">
              Add Batch PDF Files
            </span>
            <span className="text-sm text-gray-200 font-light">
              Upload multiple PDFs and assign folders to each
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
              <FileText size={20} className="text-green-600 " />
              PDF Files ({files.length} selected)
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                {/* FILE SELECTION */}
                <div
                  onClick={() => inputRef.current?.click()}
                  className="
                    cursor-pointer
                    border-2 border-dashed border-gray-300
                    rounded-xl p-6 py-4
                    flex flex-col items-center justify-center gap-2
                    text-gray-500
                    hover:border-green-400 hover:bg-green-50
                    transition-all
                  "
                >
                  <Upload className="size-6 opacity-70" />
                  <p className="text-lg font-bold text-gray-700">
                    Click to select multiple PDF files
                  </p>
                  <p className="text-sm text-gray-400">PDF files only • Hold Ctrl/Cmd to select multiple</p>
                </div>

                {/* HIDDEN INPUT */}
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf"
                  multiple
                  className="hidden"
                  onChange={handleFileSelect}
                />

                {/* FILE LIST */}
                {files.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-medium text-gray-700">Selected Files:</h3>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {files.map((batchFile, index) => (
                        <div key={index} className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg p-3">
                          <FileText size={16} className="text-green-600 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {batchFile.file.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {(batchFile.file.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>

                          {/* FOLDER SELECTION */}
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Folder size={14} className="text-gray-500" />
                            <select
                              value={selectedFolders[index] || "Uncategorized"}
                              onChange={(e) => updateFileFolder(index, e.target.value)}
                              className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
                            >
                              <option value="Uncategorized">Uncategorized</option>
                              {Array.from(new Set([...categories, ...tempCategories])).map((cat) => (
                                <option key={cat} value={cat}>{cat}</option>
                              ))}
                            </select>
                          </div>

                          <button
                            onClick={() => removeFile(index)}
                            className="text-red-500 hover:text-red-700 cursor-pointer flex-shrink-0"
                            type="button"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ADD NEW CATEGORY */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCreating(true)}
                    className="text-green-600 text-sm flex items-center gap-1 hover:underline cursor-pointer"
                    type="button"
                  >
                    <Plus size={14} />
                    Create New Folder
                  </button>

                  {creating && (
                    <div className="flex gap-2">
                      <input
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        placeholder="New folder name..."
                        className="border rounded-md px-3 py-1 text-sm focus:ring-2 focus:ring-green-500 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const value = newCategory.trim();
                          if (!value) return;

                          if (!categories.includes(value) && !tempCategories.includes(value)) {
                            setTempCategories((prev) => [...prev, value]);
                          }

                          setNewCategory("");
                          setCreating(false);
                        }}
                        className="px-3 py-1 text-sm rounded-md bg-green-600 text-white hover:bg-green-700 transition cursor-pointer"
                      >
                        Add
                      </button>
                      <button
                        onClick={() => {
                          setCreating(false);
                          setNewCategory("");
                        }}
                        className="px-3 py-1 border rounded-md text-sm hover:bg-gray-100 cursor-pointer"
                        type="button"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                {/* PROGRESS */}
                {loading && (
                  <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-sm font-semibold">
                        Processing PDF files...
                      </span>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                          className="bg-green-600 h-3 rounded-full transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        ></div>
                      </div>
                      <span className="text-xs">
                        {Math.round(progress)}% complete
                      </span>
                    </div>
                  </div>
                )}

                {/* ERROR */}
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm font-semibold">
                    {error}
                  </div>
                )}

                {/* ACTIONS */}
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
                    disabled={loading || files.length === 0}
                    className="px-16 py-2 bg-green-600 text-white rounded-md text-sm hover:bg-green-700 cursor-pointer flex gap-2 items-center font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Adding...
                      </>
                    ) : (
                      <>
                        <Plus size={18} />
                        Add {files.length} File{files.length !== 1 ? 's' : ''}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}