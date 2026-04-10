"use client";

import AddPDFModal from "@/components/models/AddPDFModal";
import AddBatchPDFModal from "@/components/models/AddBatchPDFModal";
import CategoryGroup from "@/components/ui/CategoryGroup";
import ProgressCard from "@/components/ui/ProgressCard";
import StatCard from "@/components/ui/StatCard";
import { PDFType } from "@/lib/db";
import { generateThumbnails } from "@/lib/pdfThumbnails";
import {
  Check,
  CircleCheck,
  Clock,
  Download,
  FileText,
  Package,
  Plus,
  Printer,
  Sheet,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import { usePDFStore } from "@/lib/store/pdfStore";
import DBTableExpandable from "@/components/models/DBTableExpandable";
import { buildCategoryStats, getCategories } from "@/lib/categoryStats";
import { exportProject, importProject } from "@/lib/projectIO";
import { PAPER_TYPES, PAPER_TYPE_LABELS, getPairSleeves } from "@/lib/utils";

export default function Home() {
  const [modalOpen, setModalOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [importProgress, setImportProgress] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // ✅ Zustand store
  const pdfs = usePDFStore((s) => s.pdfs);
  const loadPDFs = usePDFStore((s) => s.loadPDFs);
  const addPDFToStore = usePDFStore((s) => s.addNewPDF);

  const categoryStats = useMemo(() => {
    return buildCategoryStats(pdfs);
  }, [pdfs]);
  const categories = useMemo(() => getCategories(pdfs), [pdfs]);

  const totals = useMemo(() => {
    return pdfs.reduce(
      (acc, pdf) => {
        const ignored = pdf.ignored;
        const printedPages = ignored
          ? 0
          : pdf.pagesState.filter((p) => p.status === "printed").length;
        const pendingPages = ignored
          ? 0
          : pdf.pagesState.filter((p) => p.status === "pending").length;
        const skippedPages = ignored
          ? 0
          : pdf.pagesState.filter((p) => p.status === "skipped").length;
        const pages = ignored ? 0 : pdf.pages;
        const sheets = ignored
          ? 0
          : pdf.doubleSided
            ? Math.ceil(pdf.pages / 2)
            : pdf.pages;

        return {
          totalFiles: acc.totalFiles + 1,
          printedPages: acc.printedPages + printedPages,
          pendingPages: acc.pendingPages + pendingPages,
          skippedPages: acc.skippedPages + skippedPages,
          totalPages: acc.totalPages + pages,
          sheetsLeft: acc.sheetsLeft + sheets,
        };
      },
      {
        totalFiles: 0,
        printedPages: 0,
        pendingPages: 0,
        skippedPages: 0,
        totalPages: 0,
        sheetsLeft: 0,
      },
    );
  }, [pdfs]);

  const sheetsByPaperType = useMemo(() => {
    const sheetCounts: Record<string, number> = {};

    PAPER_TYPES.forEach((type) => {
      sheetCounts[type] = 0;
    });

    pdfs.forEach((pdf) => {
      if (pdf.ignored) {
        return;
      }

      const sheets = pdf.doubleSided
        ? Math.ceil(pdf.pages / 2)
        : pdf.pages;
      const paperTypeRaw = pdf.paperType?.toLowerCase() || PAPER_TYPES[0];
      const paperType = PAPER_TYPES.includes(paperTypeRaw as typeof PAPER_TYPES[number])
        ? (paperTypeRaw as typeof PAPER_TYPES[number])
        : PAPER_TYPES[0];

      if (!sheetCounts[paperType]) {
        sheetCounts[paperType] = 0;
      }

      sheetCounts[paperType] += sheets;
    });

    return sheetCounts;
  }, [pdfs]);

  const materials = useMemo(() => {
    const glossSheets = pdfs.reduce((acc, pdf) => {
      if (pdf.ignored || !pdf.gloss) return acc;
      const sheets = pdf.doubleSided ? Math.ceil(pdf.pages / 2) : pdf.pages;
      return acc + sheets;
    }, 0);

    const totalSleeves = pdfs.reduce((acc, pdf) => {
      if (pdf.ignored) return acc;
      return acc + getPairSleeves(pdf.pagesState, pdf.doubleSided);
    }, 0);

    return { glossSheets, totalSleeves };
  }, [pdfs]);

  // ---------- ADD PDF ----------
  async function handleAdd(data: {
    file: File;
    category: string;
    paperType: string;
    doubleSided: boolean;
    gloss: boolean;
    allPrinted: boolean;
    showT: boolean;
    ignored: boolean;

  }, onProgress?: (progress: number) => void) {
    const thumbnails = await generateThumbnails(data.file, onProgress);
    const pages = thumbnails.length;

    const newPDF: PDFType = {
      id: crypto.randomUUID(),
      name: data.file.name,
      folder: data.category || "Uncategorized",

      pages,

      pagesState: Array.from(
        { length: pages },
        () => ({ status: "pending" as "pending" | "printed" | "skipped", sleeves: 0 }),
      ),

      ignored: data.ignored,
      paperType: data.paperType,
      doubleSided: data.doubleSided,
      gloss: data.gloss,
      allPrinted: data.allPrinted,
      showT: data.showT,

      file: data.file,
      thumbnails,

      createdAt: Date.now(),
    };

    await addPDFToStore(newPDF); // ✅ handles DB + UI
  }

  // ---------- ADD BATCH PDF ----------
  async function handleAddBatch(files: { file: File; folder: string }[], onProgress?: (progress: number) => void) {
    const totalFiles = files.length;
    let completedFiles = 0;

    for (const batchFile of files) {
      const thumbnails = await generateThumbnails(batchFile.file, (fileProgress) => {
        // Calculate overall progress
        const overallProgress = ((completedFiles + fileProgress / 100) / totalFiles) * 100;
        onProgress?.(overallProgress);
      });

      const pages = thumbnails.length;

      const newPDF: PDFType = {
        id: crypto.randomUUID(),
        name: batchFile.file.name,
        folder: batchFile.folder || "Uncategorized",

        pages,

        pagesState: Array.from(
          { length: pages },
          () => ({ status: "pending" as "pending" | "printed" | "skipped", sleeves: 0 }),
        ),

        // Default values for batch uploads (no toggles)
        ignored: false,
        paperType: "normal",
        doubleSided: false,
        gloss: false,
        allPrinted: false,
        showT: true,

        file: batchFile.file,
        thumbnails,

        createdAt: Date.now(),
      };

      await addPDFToStore(newPDF);
      completedFiles++;
    }
  }

  // ---------- EXPORT/IMPORT ----------
  async function handleExport() {
    setIsExporting(true);
    setExportProgress(0);
    try {
      await exportProject(setExportProgress);
      alert("Project exported successfully!");
      setExportProgress(0);
    } catch (error) {
      alert("Export failed: " + (error as Error).message);
      setExportProgress(0);
    } finally {
      setIsExporting(false);
    }
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!confirm("This will replace all current data. Are you sure?")) {
      return;
    }

    setIsImporting(true);
    setImportProgress(0);
    try {
      await importProject(file, setImportProgress);
      // Reload data
      await loadPDFs();
      alert("Project imported successfully!");
      setImportProgress(0);
    } catch (error) {
      alert("Import failed: " + (error as Error).message);
      setImportProgress(0);
    } finally {
      setIsImporting(false);
    }

    // Reset input
    event.target.value = "";
  }


  return (
    <main className="py-8 max-w-5xl mx-auto">
      <div className="flex space-x-4 justify-center items-center mb-6">
        <Printer
          size={56}
          color="white"
          className="bg-blue-600 p-2 rounded-lg"
        />
        <div className="space-y-1">
          <h1 className="text-4xl font-bold text-gray-900">
            Slay the Board Print Tracker
          </h1>
          <p className="text-gray-600 ">
            Manage Slay the Spire Boardgame Printed
          </p>
        </div>
      </div>

      <div className="mb-6 ">
        <div className="px-8">
          <ProgressCard printed={totals.printedPages} total={totals.totalPages} />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 px-8">
          <StatCard
            title={"Total Files"}
            value={totals.totalFiles}
            Icon={FileText}
            IconProps={{
              size: 32,
              className: "text-blue-600 bg-blue-100 p-1 rounded-lg",
            }}
          />
          <StatCard
            title={"Complete"}
            value={totals.printedPages}
            Icon={Check}
            IconProps={{
              size: 32,
              className: "text-green-600 bg-green-100 p-1 rounded-lg",
            }}
          />
          <StatCard
            title={"Pending"}
            value={totals.pendingPages}
            Icon={Clock}
            IconProps={{
              size: 32,
              className: "text-yellow-600 bg-yellow-100 p-1 rounded-lg",
            }}
          />
          <StatCard
            title={"Skipped"}
            value={totals.skippedPages}
            Icon={X}
            IconProps={{
              size: 32,
              className: "text-red-600 bg-red-100 p-1 rounded-lg",
            }}
          />
          <StatCard
            title={"Sheets Left"}
            value={totals.sheetsLeft}
            Icon={Sheet}
            IconProps={{
              size: 32,
              className: "text-purple-600 bg-purple-100 p-1 rounded-lg",
            }}
          />
          {/* Paper Type Materials */}
          {PAPER_TYPES.map((type) => (
            <StatCard
              key={type}
              title={`${PAPER_TYPE_LABELS[type]} Sheets`}
              value={sheetsByPaperType[type]}
              Icon={Sheet}
              IconProps={{
                size: 32,
                className: "text-blue-600 bg-blue-100 p-1 rounded-lg",
              }}
            />
          ))}
          {/* Gloss Sheets */}
          <StatCard
            title={"Gloss Sheets"}
            value={materials.glossSheets}
            Icon={Sparkles}
            IconProps={{
              size: 32,
              className: "text-yellow-600 bg-yellow-100 p-1 rounded-lg",
            }}
          />
          {/* Sleeves */}
          <StatCard
            title={"Sleeves"}
            value={materials.totalSleeves}
            Icon={Package}
            IconProps={{
              size: 32,
              className: "text-purple-600 bg-purple-100 p-1 rounded-lg",
            }}
          />
        </div>

        <div className="px-8 mb-6">
          <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4">
            <p className="font-medium text-lg">
              Sheets Remaining by Paper Type
            </p>
            <div className="space-y-6">
              {PAPER_TYPES.map((type) => (
                <div key={type} className="flex flex-row justify-between font-medium">
                  <div className="flex flex-row gap-2 items-center justify-center">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                    <span>{PAPER_TYPE_LABELS[type]}</span>
                  </div>
                  <span>{sheetsByPaperType[type] ?? 0} Sheets</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-8 mb-6">
          <div className="flex flex-row justify-between">
            <span className="text-xl font-medium">
              Print Queue ({pdfs.length})
            </span>
            <div className="flex flew-row gap-2">
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="flex flex-row items-center gap-2 p-2 px-4 bg-green-600 text-white rounded-lg border-gray-400 hover:bg-green-700 cursor-pointer text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download size={16} />
                {isExporting ? "Exporting..." : "Export Project"}
              </button>
              <label className="flex flex-row items-center gap-2 p-2 px-4 bg-blue-600 text-white rounded-lg border-gray-400 hover:bg-blue-700 cursor-pointer text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ opacity: isImporting ? 0.5 : 1, pointerEvents: isImporting ? 'none' : 'auto' }}>
                <Upload size={16} />
                {isImporting ? "Importing..." : "Import Project"}
                <input
                  type="file"
                  accept=".zip"
                  onChange={handleImport}
                  disabled={isImporting}
                  className="hidden"
                />
              </label>
              <button
                onClick={() => setBatchModalOpen(true)}
                className="flex flex-row items-center gap-2 p-2 px-4 bg-green-600 text-white rounded-lg border-gray-400 hover:bg-green-700 cursor-pointer text-sm"
              >
                <Plus size={16} />
                Add Batch PDF Files
              </button>
                <button
                onClick={() => setModalOpen(true)}
                className="flex flex-row items-center gap-2 p-2 px-4 bg-black text-white rounded-lg border-gray-400 cursor-pointer text-sm"
              >
                <Plus size={16} />
                Add PDF File
              </button>
            </div>
          </div>
        </div>

        {/* EXPORT PROGRESS */}
        {isExporting && (
          <div className="px-8 mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
            <div className="flex flex-col items-center gap-2">
              <span className="text-sm font-semibold">
                Exporting project...
              </span>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-green-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${exportProgress}%` }}
                ></div>
              </div>
              <span className="text-xs">
                {Math.round(exportProgress)}% complete
              </span>
            </div>
          </div>
        )}

        {/* IMPORT PROGRESS */}
        {isImporting && (
          <div className="px-8 mb-6 bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg">
            <div className="flex flex-col items-center gap-2">
              <span className="text-sm font-semibold">
                Importing project...
              </span>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${importProgress}%` }}
                ></div>
              </div>
              <span className="text-xs">
                {Math.round(importProgress)}% complete
              </span>
            </div>
          </div>
        )}

        <AddPDFModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          categories={categories}
          onAdd={handleAdd}
        />

        <AddBatchPDFModal
          open={batchModalOpen}
          onClose={() => setBatchModalOpen(false)}
          categories={categories}
          onAddBatch={handleAddBatch}
        />

        {/* THE LIST */}

        <div className="px-8 space-y-4">
          {categoryStats.map((cat) => {
            return (
              <CategoryGroup
                key={cat.title}
                title={cat.title}
                fileCount={cat.fileCount}
                printed={cat.printed}
                pageCount={cat.pageCount}
                sheets={cat.sheets}
                sleeves={cat.sleeves}
                progress={(cat.printed / cat.pageCount) * 100}
                pdfs={cat.pdfs}
              />
            );
          })}
        </div>
      </div>

      <div className="px-8">
        <DBTableExpandable pdfs={pdfs} />
      </div>
    </main>
  );
}
