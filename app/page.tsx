"use client";

import AddPDFModal from "@/components/models/AddPDFModal";
import AddBatchPDFModal from "@/components/models/AddBatchPDFModal";
import CategoryGroup from "@/components/ui/CategoryGroup";
import ProgressCard from "@/components/ui/ProgressCard";
import StatCard from "@/components/ui/StatCard";
import GraphsSection from "@/components/ui/GraphsSection";
import PageInspectorSidebar from "@/components/ui/PageInspectorSidebar";
import { PDFType } from "@/lib/db";
import { generateThumbnails } from "@/lib/pdfThumbnails";
import {
  Check,
  ChevronsDownUp,
  FolderX,
  ChevronsUpDown,
  Clock,
  Download,
  FileText,
  List,
  Moon,
  Package,
  Palette,
  PlayCircle,
  Printer,
  Redo,
  RotateCcw,
  Search,
  Sheet,
  Sparkles,
  Sun,
  Timer,
  Upload,
  X,
} from "lucide-react";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePDFStore } from "@/lib/store/pdfStore";
import DBTableExpandable from "@/components/models/DBTableExpandable";
import { buildCategoryStats, buildMaterialsByPaperType, getCategories } from "@/lib/categoryStats";
import { exportProject, importProject, exportPrintChecklist, exportMetadataOnly } from "@/lib/projectIO";
import { PAPER_TYPES, PAPER_TYPE_LABELS, getEffectiveSleeves, getPendingSheets, getAutoEstimatedTime } from "@/lib/utils";
import { useTheme } from "@/components/ThemeProvider";

export default function Home() {
  const { theme, toggle } = useTheme();

  const [modalOpen, setModalOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [importProgress, setImportProgress] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isApplyingSession, setIsApplyingSession] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  const pdfs = usePDFStore((s) => s.pdfs);
  const loadPDFs = usePDFStore((s) => s.loadPDFs);
  const closeProject = usePDFStore((s) => s.closeProject);
  const addPDFToStore = usePDFStore((s) => s.addNewPDF);
  const undo = usePDFStore((s) => s.undo);
  const redo = usePDFStore((s) => s.redo);
  const undoStack = usePDFStore((s) => s.undoStack);
  const redoStack = usePDFStore((s) => s.redoStack);

  const sessionPageIds = usePDFStore((s) => s.sessionPageIds);
  const applySession = usePDFStore((s) => s.applySession);
  const clearSession = usePDFStore((s) => s.clearSession);

  const selectedPdfIds = usePDFStore((s) => s.selectedPdfIds);
  const clearSelection = usePDFStore((s) => s.clearSelection);
  const applyBatchStatus = usePDFStore((s) => s.applyBatchStatus);
  const addSelectionToSession = usePDFStore((s) => s.addSelectionToSession);

  const searchQuery = usePDFStore((s) => s.searchQuery);
  const setSearchQuery = usePDFStore((s) => s.setSearchQuery);
  const statusFilter = usePDFStore((s) => s.statusFilter);
  const setStatusFilter = usePDFStore((s) => s.setStatusFilter);

  const allCollapsed = usePDFStore((s) => s.allCollapsed);
  const setAllCollapsed = usePDFStore((s) => s.setAllCollapsed);

  const [stockInput, setStockInput] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem("stockLevels") || "{}"); } catch { return {}; }
  });

  useEffect(() => {
    loadPDFs();
  }, []);

  // Ctrl+Z / Ctrl+Y
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.key === "z" && e.shiftKey))) { e.preventDefault(); redo(); }
      if ((e.ctrlKey || e.metaKey) && e.key === "f") { e.preventDefault(); searchRef.current?.focus(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  function showToast(msg: string, type: "success" | "error") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  // ---------- FILTERED DATA ----------
  const filteredPdfs = useMemo(() => {
    let result = pdfs;
    const q = searchQuery.trim().toLowerCase();
    if (q) result = result.filter((p) => p.name.toLowerCase().includes(q) || p.folder.toLowerCase().includes(q));
    if (statusFilter !== "all") {
      result = result.filter((p) => p.pagesState.some((pg) => pg.status === statusFilter));
    }
    return result;
  }, [pdfs, searchQuery, statusFilter]);

  const categoryStats = useMemo(() => buildCategoryStats(filteredPdfs), [filteredPdfs]);
  const categories = useMemo(() => getCategories(pdfs), [pdfs]);
  const materialsByType = useMemo(() => buildMaterialsByPaperType(pdfs), [pdfs]);

  // ---------- TOTALS ----------
  const totals = useMemo(() => {
    return pdfs.reduce(
      (acc, pdf) => {
        if (pdf.ignored) return { ...acc, totalFiles: acc.totalFiles + 1 };
        const copies = pdf.copies ?? 1;
        const printed = pdf.pagesState.filter((p) => p.status === "printed").length * copies;
        const pending = pdf.pagesState.filter((p) => p.status === "pending").length * copies;
        const skipped = pdf.pagesState.filter((p) => p.status === "skipped").length * copies;
        const pages = pdf.pages * copies;
        const sheetsLeft = getPendingSheets(pdf);
        const sleeves = getEffectiveSleeves(pdf);
        const estTime = getAutoEstimatedTime(pdf);
        return {
          totalFiles: acc.totalFiles + 1,
          printedPages: acc.printedPages + printed,
          pendingPages: acc.pendingPages + pending,
          skippedPages: acc.skippedPages + skipped,
          totalPages: acc.totalPages + pages,
          sheetsLeft: acc.sheetsLeft + sheetsLeft,
          totalSleeves: acc.totalSleeves + sleeves,
          estMinutes: acc.estMinutes + estTime,
        };
      },
      { totalFiles: 0, printedPages: 0, pendingPages: 0, skippedPages: 0, totalPages: 0, sheetsLeft: 0, totalSleeves: 0, estMinutes: 0 },
    );
  }, [pdfs]);

  const glossSheets = useMemo(() =>
    pdfs.reduce((a, p) => a + (p.ignored || !p.gloss ? 0 : (p.doubleSided ? Math.ceil(p.pages / 2) : p.pages) * (p.copies ?? 1)), 0),
    [pdfs]);

  const laminatedSheets = useMemo(() =>
    pdfs.reduce((a, p) => a + (p.ignored || !p.laminated ? 0 : (p.doubleSided ? Math.ceil(p.pages / 2) : p.pages) * (p.copies ?? 1)), 0),
    [pdfs]);

  const colorPages = useMemo(() =>
    pdfs.reduce((a, p) => a + (p.ignored || p.colorMode !== "color" ? 0 : p.pagesState.filter((pg) => pg.status !== "skipped").length * (p.copies ?? 1)), 0),
    [pdfs]);

  const highPriorityFiles = useMemo(() =>
    pdfs.filter((p) => !p.ignored && p.priority === "high").length,
    [pdfs]);

  const laminatedFiles = useMemo(() =>
    pdfs.filter((p) => !p.ignored && p.laminated).length,
    [pdfs]);

  const bristolFiles = useMemo(() =>
    pdfs.filter((p) => !p.ignored && p.paperType === "bristol").length,
    [pdfs]);

  const doubleSidedFiles = useMemo(() =>
    pdfs.filter((p) => !p.ignored && p.doubleSided).length,
    [pdfs]);

  const completedFiles = useMemo(() =>
    pdfs.filter((p) => !p.ignored && p.pages > 0 && p.pagesState.every((pg) => pg.status === "skipped" || pg.status === "printed")).length,
    [pdfs]);

  const avgCompletion = useMemo(() => {
    const nonIgnored = pdfs.filter((p) => !p.ignored && p.pages > 0);
    if (!nonIgnored.length) return 0;
    const sum = nonIgnored.reduce((a, p) => {
      const printed = p.pagesState.filter((pg) => pg.status === "printed").length;
      return a + printed / p.pages;
    }, 0);
    return Math.round((sum / nonIgnored.length) * 100);
  }, [pdfs]);

  // Session stats
  const sessionFileCount = useMemo(() =>
    new Set([...sessionPageIds].map((k) => k.split(":")[0])).size,
    [sessionPageIds]);
  const sessionPages = sessionPageIds.size;
  const sessionSheets = useMemo(() => {
    const byPdf = new Map<string, Set<number>>();
    for (const key of sessionPageIds) {
      const [pdfId, pageStr] = key.split(":");
      if (!byPdf.has(pdfId)) byPdf.set(pdfId, new Set());
      byPdf.get(pdfId)!.add(parseInt(pageStr));
    }
    let total = 0;
    for (const [pdfId, pageIndexes] of byPdf) {
      const pdf = pdfs.find((p) => p.id === pdfId);
      if (!pdf) continue;
      if (pdf.doubleSided) {
        total += new Set([...pageIndexes].map((i) => Math.floor(i / 2))).size;
      } else {
        total += pageIndexes.size;
      }
    }
    return total;
  }, [sessionPageIds, pdfs]);

  // Stock alerts
  const stockAlerts = useMemo(() => {
    return PAPER_TYPES.filter((type) => {
      const available = stockInput[type] ?? 0;
      return available > 0 && (materialsByType[type]?.left ?? 0) > available;
    }).map((type) => ({
      type,
      needed: materialsByType[type]?.left ?? 0,
      available: stockInput[type] ?? 0,
    }));
  }, [materialsByType, stockInput]);

  // ---------- HANDLERS ----------
  async function handleAdd(data: any, onProgress?: (p: number) => void) {
    const thumbnails = await generateThumbnails(data.file, onProgress);
    const pages = thumbnails.length;
    const newPDF: PDFType = {
      id: crypto.randomUUID(),
      name: data.file.name,
      folder: data.category || "Uncategorized",
      pages,
      pagesState: Array.from({ length: pages }, () => ({ status: "pending" as const, sleeves: 0, notes: "", copiesOverride: null, printedAt: null })),
      ignored: data.ignored,
      paperType: data.paperType,
      doubleSided: data.doubleSided,
      gloss: data.gloss,
      laminated: data.laminated ?? false,
      bleed: data.bleed ?? false,
      allPrinted: data.allPrinted,
      showT: data.showT,
      copies: data.copies ?? 1,
      colorMode: data.colorMode ?? "color",
      priority: data.priority ?? "normal",
      paperWeight: data.paperWeight ?? 80,
      notes: data.notes ?? "",
      estimatedPrintTime: 0,
      printRound: data.printRound ?? 1,
      tag: data.tag ?? "",
      file: data.file,
      thumbnails,
      createdAt: Date.now(),
    };
    await addPDFToStore(newPDF);
  }

  async function handleAddBatch(files: { file: File; folder: string }[], onProgress?: (p: number) => void) {
    const total = files.length;
    let done = 0;
    for (const f of files) {
      const thumbnails = await generateThumbnails(f.file, (fp) => onProgress?.((done + fp / 100) / total * 100));
      const pages = thumbnails.length;
      const newPDF: PDFType = {
        id: crypto.randomUUID(),
        name: f.file.name,
        folder: f.folder || "Uncategorized",
        pages,
        pagesState: Array.from({ length: pages }, () => ({ status: "pending" as const, sleeves: 0, notes: "", copiesOverride: null, printedAt: null })),
        ignored: false,
        paperType: "normal",
        doubleSided: false,
        gloss: false,
        laminated: false,
        bleed: false,
        allPrinted: false,
        showT: true,
        copies: 1,
        colorMode: "color",
        priority: "normal",
        paperWeight: 80,
        notes: "",
        estimatedPrintTime: 0,
        printRound: 1,
        tag: "",
        file: f.file,
        thumbnails,
        createdAt: Date.now(),
      };
      await addPDFToStore(newPDF);
      done++;
    }
  }

  async function handleExport() {
    setIsExporting(true);
    setExportProgress(0);
    try {
      await exportProject(setExportProgress);
      showToast("Project exported (.ptt)", "success");
    } catch (e) {
      showToast("Export failed: " + (e as Error).message, "error");
    } finally { setIsExporting(false); setExportProgress(0); }
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!confirm("This will replace all current data. Are you sure?")) return;
    setIsImporting(true);
    setImportProgress(0);
    try {
      await importProject(file, setImportProgress);
      await loadPDFs();
      showToast("Project imported successfully!", "success");
    } catch (e) {
      showToast("Import failed: " + (e as Error).message, "error");
    } finally { setIsImporting(false); setImportProgress(0); event.target.value = ""; }
  }

  async function handleApplySession() {
    setIsApplyingSession(true);
    try {
      await applySession();
      showToast(`Applied session — pages marked as printed`, "success");
    } finally { setIsApplyingSession(false); }
  }

  async function handleCloseProject() {
    if (!confirm("Close project? This will remove all PDFs and data from this browser. Export first if you want to save your work.")) return;
    await closeProject();
    showToast("Project closed", "success");
  }

  function handleStockChange(type: string, value: string) {
    const n = Math.max(0, parseInt(value) || 0);
    const next = { ...stockInput, [type]: n };
    setStockInput(next);
    localStorage.setItem("stockLevels", JSON.stringify(next));
  }

  // Status filter counts
  const filterCounts = useMemo(() => {
    const counts = { all: pdfs.length, pending: 0, printed: 0, skipped: 0 };
    pdfs.forEach((p) => {
      if (p.pagesState.some((pg) => pg.status === "pending")) counts.pending++;
      if (p.pagesState.some((pg) => pg.status === "printed")) counts.printed++;
      if (p.pagesState.some((pg) => pg.status === "skipped")) counts.skipped++;
    });
    return counts;
  }, [pdfs]);

  const estHours = Math.floor(totals.estMinutes / 60);
  const estMins = totals.estMinutes % 60;

  return (
    <main className="min-h-screen pb-24">
      {/* TOAST */}
      {toast && (
        <div className={`fixed top-4 right-4 z-[100] px-4 py-3 rounded-xl shadow-lg text-sm font-medium transition-all flex items-center gap-2
          ${toast.type === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}>
          {toast.type === "success" ? <Check size={16} /> : <X size={16} />}
          {toast.msg}
        </div>
      )}

      {/* PAGE INSPECTOR SIDEBAR */}
      <PageInspectorSidebar />

      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-indigo-600 p-2 rounded-xl">
              <Printer size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-none">STS Board Print Tracker</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Slay the Spire Boardgame</p>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex-1 max-w-xs relative hidden sm:block">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files… (Ctrl+F)"
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={12} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {/* Save / Load */}
            <button
              onClick={handleExport}
              disabled={isExporting || pdfs.length === 0}
              title="Save project (.ptt)"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-default text-white text-xs font-medium transition cursor-pointer"
            >
              <Download size={13} />
              <span className="hidden sm:inline">{isExporting ? "Saving…" : "Save"}</span>
            </button>
            <label
              title="Load project"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition cursor-pointer"
              style={{ opacity: isImporting ? 0.5 : 1, pointerEvents: isImporting ? "none" : "auto" }}
            >
              <Upload size={13} />
              <span className="hidden sm:inline">{isImporting ? "Loading…" : "Load"}</span>
              <input type="file" accept=".zip,.ptt,.json" onChange={handleImport} disabled={isImporting} className="hidden" />
            </label>

            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5" />

            {/* Undo/Redo */}
            <button onClick={undo} disabled={undoStack.length === 0} title="Undo (Ctrl+Z)" className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-30 disabled:cursor-default">
              <RotateCcw size={15} />
            </button>
            <button onClick={redo} disabled={redoStack.length === 0} title="Redo (Ctrl+Y)" className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-30 disabled:cursor-default">
              <Redo size={15} />
            </button>
            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700" />
            <button onClick={handleCloseProject} title="Close project (clear all data)" className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition cursor-pointer">
              <FolderX size={15} />
            </button>
            <button onClick={toggle} className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer" title={theme === "dark" ? "Light mode" : "Dark mode"}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">

        {/* MOBILE SEARCH */}
        <div className="sm:hidden relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search files…"
            className="w-full pl-8 pr-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        {/* STOCK ALERTS */}
        {stockAlerts.map((alert) => (
          <div key={alert.type} className="bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-700 rounded-xl px-4 py-3 flex items-center gap-3 text-sm text-red-700 dark:text-red-400">
            <X size={16} className="shrink-0" />
            <span className="font-medium">Low stock: {PAPER_TYPE_LABELS[alert.type as typeof PAPER_TYPES[number]]} paper</span>
            <span className="text-red-600 dark:text-red-300">
              Need {alert.needed} sheets · Have {alert.available} · Short by {alert.needed - alert.available}
            </span>
          </div>
        ))}

        {/* PROGRESS */}
        <ProgressCard printed={totals.printedPages} total={totals.totalPages} />

        {/* STATUS FILTER CHIPS */}
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "printed", "skipped"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer border
                ${statusFilter === f
                  ? f === "printed" ? "bg-green-600 border-green-600 text-white"
                    : f === "pending" ? "bg-amber-500 border-amber-500 text-white"
                    : f === "skipped" ? "bg-orange-500 border-orange-500 text-white"
                    : "bg-indigo-600 border-indigo-600 text-white"
                  : "border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-500"
                }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              <span className="ml-1.5 opacity-70">({filterCounts[f]})</span>
            </button>
          ))}
          {(searchQuery || statusFilter !== "all") && (
            <button
              onClick={() => { setSearchQuery(""); setStatusFilter("all"); }}
              className="px-3 py-1 rounded-full text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-red-500 border border-dashed border-slate-300 dark:border-slate-600 transition cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* STATS GRID */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Row 1 — core page counts */}
          <StatCard title="Total Files" value={totals.totalFiles} Icon={FileText}
            IconProps={{ size: 30, className: "text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Printed Pages" value={totals.printedPages} Icon={Check}
            IconProps={{ size: 30, className: "text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Pending Pages" value={totals.pendingPages} Icon={Clock}
            IconProps={{ size: 30, className: "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Skipped Pages" value={totals.skippedPages} Icon={X}
            IconProps={{ size: 30, className: "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/40 p-1.5 rounded-lg" }} />
          {/* Row 2 — sheets & materials */}
          <StatCard title="Sheets Left" value={totals.sheetsLeft} Icon={Sheet}
            IconProps={{ size: 30, className: "text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Laminated Sheets" value={laminatedSheets} Icon={Sheet}
            IconProps={{ size: 30, className: "text-cyan-600 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Sleeves" value={totals.totalSleeves} Icon={Package}
            IconProps={{ size: 30, className: "text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Est. Time Left" value={`${estHours > 0 ? estHours + "h " : ""}${estMins}m`} Icon={Timer}
            IconProps={{ size: 30, className: "text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-lg" }} />
          {/* Row 3 — file attributes */}
          <StatCard title="Avg Completion" value={`${avgCompletion}%`} Icon={Sparkles}
            IconProps={{ size: 30, className: "text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Files Done" value={completedFiles} Icon={Check}
            IconProps={{ size: 30, className: "text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="High Priority" value={highPriorityFiles} Icon={FileText}
            IconProps={{ size: 30, className: "text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Double-Sided" value={doubleSidedFiles} Icon={FileText}
            IconProps={{ size: 30, className: "text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/40 p-1.5 rounded-lg" }} />
          {/* Row 4 — paper attributes */}
          <StatCard title="Bristol Files" value={bristolFiles} Icon={FileText}
            IconProps={{ size: 30, className: "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Laminated Files" value={laminatedFiles} Icon={FileText}
            IconProps={{ size: 30, className: "text-cyan-600 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Color Pages" value={colorPages} Icon={Palette}
            IconProps={{ size: 30, className: "text-pink-600 dark:text-pink-400 bg-pink-100 dark:bg-pink-900/40 p-1.5 rounded-lg" }} />
          <StatCard title="Gloss Sheets" value={glossSheets} Icon={Sparkles}
            IconProps={{ size: 30, className: "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 p-1.5 rounded-lg" }} />
        </div>

        {/* MATERIALS NEEDED TABLE */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <Sheet size={14} className="text-indigo-500" />
              Materials Needed
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50">
                  <th className="text-left px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Type</th>
                  <th className="text-right px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Total</th>
                  <th className="text-right px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Done</th>
                  <th className="text-right px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Left</th>
                  <th className="text-right px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Glossy</th>
                  <th className="text-right px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Laminated</th>
                  <th className="text-right px-4 py-2 font-semibold text-slate-400">Stock</th>
                </tr>
              </thead>
              <tbody>
                {PAPER_TYPES.map((type) => {
                  const m = materialsByType[type] ?? { total: 0, done: 0, left: 0, glossy: 0, laminated: 0 };
                  const stock = stockInput[type] ?? 0;
                  const short = stock > 0 && m.left > stock;
                  return (
                    <tr key={type} className="border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-2 font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full" />
                        {PAPER_TYPE_LABELS[type]}
                      </td>
                      <td className="px-4 py-2 text-right font-semibold text-slate-900 dark:text-slate-100">{m.total}</td>
                      <td className="px-4 py-2 text-right text-green-600 dark:text-green-400">{m.done}</td>
                      <td className={`px-4 py-2 text-right font-bold ${short ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400"}`}>{m.left}</td>
                      <td className="px-4 py-2 text-right text-purple-600 dark:text-purple-400">{m.glossy}</td>
                      <td className="px-4 py-2 text-right text-cyan-600 dark:text-cyan-400">{m.laminated}</td>
                      <td className="px-4 py-2 text-right">
                        <input
                          type="number" min={0} value={stock || ""}
                          onChange={(e) => handleStockChange(type, e.target.value)}
                          placeholder="—"
                          className={`w-16 text-center border rounded-lg px-1 py-0.5 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-1 focus:ring-indigo-500 outline-none
                            ${short ? "border-red-400 dark:border-red-600" : "border-slate-300 dark:border-slate-600"}`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-2 text-[10px] text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-800">
            Enter stock counts in the last column to enable low-supply alerts.
          </p>
        </div>

        {/* SLEEVES BREAKDOWN */}
        {totals.totalSleeves > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <Package size={14} className="text-violet-500" />
                Sleeves per File
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50">
                    <th className="text-left px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">File</th>
                    <th className="text-left px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Category</th>
                    <th className="text-right px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Pages w/ Sleeves</th>
                    <th className="text-right px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Per Copy</th>
                    <th className="text-right px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Copies</th>
                    <th className="text-right px-4 py-2 font-semibold text-slate-500 dark:text-slate-400">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {pdfs
                    .filter((p) => !p.ignored && getEffectiveSleeves(p) > 0)
                    .sort((a, b) => getEffectiveSleeves(b) - getEffectiveSleeves(a))
                    .map((pdf) => {
                      const perCopy = pdf.pagesState.filter((pg) => pg.status !== "skipped" && pg.sleeves > 0).length;
                      const pairSleeves = Math.round(getEffectiveSleeves(pdf) / (pdf.copies ?? 1));
                      return (
                        <tr key={pdf.id} className="border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                          <td className="px-4 py-2 font-medium text-slate-700 dark:text-slate-300 truncate max-w-[180px]">{pdf.name}</td>
                          <td className="px-4 py-2 text-slate-500 dark:text-slate-400">{pdf.folder}</td>
                          <td className="px-4 py-2 text-right">{perCopy}</td>
                          <td className="px-4 py-2 text-right text-violet-600 dark:text-violet-400">{pairSleeves}</td>
                          <td className="px-4 py-2 text-right text-indigo-600 dark:text-indigo-400">{pdf.copies ?? 1}</td>
                          <td className="px-4 py-2 text-right font-bold text-violet-700 dark:text-violet-300">{getEffectiveSleeves(pdf)}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* GRAPHS SECTION */}
        <GraphsSection />

        {/* PRINT QUEUE TOOLBAR */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Print Queue
              <span className="ml-2 text-sm font-normal text-slate-500 dark:text-slate-400">
                ({filteredPdfs.length}{filteredPdfs.length !== pdfs.length ? `/${pdfs.length}` : ""} files)
              </span>
            </h2>
            {/* Collapse/Expand All */}
            <button
              onClick={() => setAllCollapsed(!allCollapsed)}
              title={allCollapsed ? "Expand all" : "Collapse all"}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              {allCollapsed ? <ChevronsUpDown size={14} /> : <ChevronsDownUp size={14} />}
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition disabled:opacity-50 cursor-pointer"
            >
              <Download size={13} />
              {isExporting ? "Exporting…" : "Export .ptt"}
            </button>

            <button
              onClick={() => exportMetadataOnly()}
              title="Export metadata only (no PDF blobs)"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-600 hover:bg-slate-700 text-white text-xs font-medium transition cursor-pointer"
            >
              <List size={13} />
              Meta
            </button>

            <button
              onClick={() => exportPrintChecklist(pdfs, categoryStats)}
              title="Print checklist"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-600 hover:bg-slate-700 text-white text-xs font-medium transition cursor-pointer"
            >
              <Check size={13} />
              Checklist
            </button>

            <label
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition cursor-pointer"
              style={{ opacity: isImporting ? 0.5 : 1, pointerEvents: isImporting ? "none" : "auto" }}
            >
              <Upload size={13} />
              {isImporting ? "Importing…" : "Import"}
              <input type="file" accept=".zip,.ptt,.json" onChange={handleImport} disabled={isImporting} className="hidden" />
            </label>

            <button
              onClick={() => setBatchModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 dark:bg-slate-600 hover:bg-slate-800 dark:hover:bg-slate-500 text-white text-xs font-medium transition cursor-pointer"
            >
              Add Batch
            </button>

            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition cursor-pointer"
            >
              Add PDF
            </button>
          </div>
        </div>

        {/* PROGRESS BARS */}
        {isExporting && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 space-y-2">
            <div className="flex justify-between text-sm font-medium text-emerald-700 dark:text-emerald-400">
              <span>Exporting…</span><span>{Math.round(exportProgress)}%</span>
            </div>
            <div className="w-full bg-emerald-200 dark:bg-emerald-900/50 rounded-full h-2">
              <div className="bg-emerald-600 h-full rounded-full transition-all" style={{ width: `${exportProgress}%` }} />
            </div>
          </div>
        )}
        {isImporting && (
          <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 px-4 py-3 space-y-2">
            <div className="flex justify-between text-sm font-medium text-blue-700 dark:text-blue-400">
              <span>Importing…</span><span>{Math.round(importProgress)}%</span>
            </div>
            <div className="w-full bg-blue-200 dark:bg-blue-900/50 rounded-full h-2">
              <div className="bg-blue-600 h-full rounded-full transition-all" style={{ width: `${importProgress}%` }} />
            </div>
          </div>
        )}

        {/* BATCH SELECTION BAR */}
        {selectedPdfIds.size > 0 && (
          <div className="flex items-center gap-3 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-700 rounded-xl px-4 py-3 flex-wrap">
            <span className="text-sm font-semibold text-indigo-700 dark:text-indigo-400">
              {selectedPdfIds.size} file{selectedPdfIds.size > 1 ? "s" : ""} selected
            </span>
            <button onClick={() => applyBatchStatus("printed")} className="px-3 py-1 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 transition cursor-pointer">
              Mark Printed
            </button>
            <button onClick={() => applyBatchStatus("skipped")} className="px-3 py-1 bg-orange-500 text-white rounded-lg text-xs font-medium hover:bg-orange-600 transition cursor-pointer">
              Mark Skipped
            </button>
            <button onClick={() => applyBatchStatus("pending")} className="px-3 py-1 bg-slate-500 text-white rounded-lg text-xs font-medium hover:bg-slate-600 transition cursor-pointer">
              Reset Pending
            </button>
            <button onClick={addSelectionToSession} className="px-3 py-1 bg-amber-500 text-white rounded-lg text-xs font-medium hover:bg-amber-600 transition cursor-pointer flex items-center gap-1">
              <PlayCircle size={11} /> Add to Session
            </button>
            <button onClick={clearSelection} className="px-3 py-1 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer ml-auto">
              Deselect All
            </button>
          </div>
        )}

        {/* CATEGORY LIST */}
        <div className="space-y-3">
          {categoryStats.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
              <Printer size={40} className="text-slate-300 dark:text-slate-600 mb-3" />
              <p className="text-slate-500 dark:text-slate-400 font-medium">
                {searchQuery || statusFilter !== "all" ? "No files match your filters" : "No PDFs yet"}
              </p>
              {!searchQuery && statusFilter === "all" && (
                <>
                  <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">Add your first PDF to get started</p>
                  <button onClick={() => setModalOpen(true)} className="mt-4 flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition cursor-pointer">
                    Add PDF
                  </button>
                </>
              )}
            </div>
          ) : (
            categoryStats.map((cat) => (
              <CategoryGroup
                key={cat.title}
                title={cat.title}
                fileCount={cat.fileCount}
                printed={cat.printed}
                pageCount={cat.pageCount}
                sheets={cat.sheets}
                sheetsLeft={cat.sheetsLeft}
                sleeves={cat.sleeves}
                progress={cat.pageCount > 0 ? (cat.printed / cat.pageCount) * 100 : 0}
                pdfs={cat.pdfs}
                forceCollapsed={allCollapsed}
              />
            ))
          )}
        </div>

        {/* DB INSPECTOR */}
        {pdfs.length > 0 && <DBTableExpandable pdfs={pdfs} />}
      </div>

      {/* SESSION BAR (sticky bottom) */}
      {sessionPageIds.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-amber-600 dark:bg-amber-700 border-t border-amber-500 shadow-2xl">
          <div className="max-w-5xl mx-auto px-6 py-3 flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <span className="text-white font-semibold text-sm">
                Print Session: {sessionPages} page{sessionPages !== 1 ? "s" : ""} across {sessionFileCount} file{sessionFileCount !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="flex items-center gap-3 text-amber-100 text-sm">
              <span>{sessionSheets} sheet{sessionSheets !== 1 ? "s" : ""}</span>
            </div>
            <div className="flex items-center gap-2 ml-auto flex-wrap">
              <button
                onClick={handleApplySession}
                disabled={isApplyingSession}
                className="flex items-center gap-1.5 px-4 py-2 bg-white text-amber-700 font-semibold rounded-lg text-sm hover:bg-amber-50 transition cursor-pointer disabled:opacity-50 shadow"
              >
                {isApplyingSession ? (
                  <><div className="w-3.5 h-3.5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" /> Applying…</>
                ) : (
                  <><Check size={14} /> Apply Session</>
                )}
              </button>
              <button
                onClick={clearSession}
                className="px-3 py-2 text-amber-100 hover:text-white text-sm transition cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      <AddPDFModal open={modalOpen} onClose={() => setModalOpen(false)} categories={categories} onAdd={handleAdd} />
      <AddBatchPDFModal open={batchModalOpen} onClose={() => setBatchModalOpen(false)} categories={categories} onAddBatch={handleAddBatch} />
    </main>
  );
}
