"use client";

import {
  PAPER_TYPES,
  TOGGLE_CONFIG,
  ToggleKey,
  getEffectiveSleeves,
  getPendingSheets,
  getPrintedSheets,
  getTotalSheets,
  getPriorityBadge,
} from "@/lib/utils";
import {
  AlertCircle,
  ArrowLeftRight,
  ChevronDown,
  FileText,
  LayoutGrid,
  MessageSquare,
  Package,
  PlayCircle,
  Sheet,
  Tag,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import ThumbnailDropdown from "./ThumbnailDropdown";
import ChangeCategoryModal from "../models/ChangeCategoryModal";
import { getCategories } from "@/lib/categoryStats";
import { usePDFStore } from "@/lib/store/pdfStore";
import { FancyToggle } from "./FancyToggle";
import { PDFType } from "@/lib/db";

type PDFFileCardProps = {
  name: string;
  category: string;
  pages: number;
  printed: number;
  sheets: number;
  file: Blob;
  pdf: PDFType;
  className?: string;
};

const QUICK_TOGGLES: ToggleKey[] = ["doubleSided", "laminated", "ignored", "allPrinted", "showT"];

export default function PDFFileCard({
  name,
  category,
  pages,
  file,
  pdf,
  className = "",
}: PDFFileCardProps) {
  const [swapOpen, setSwapOpen] = useState(false);
  const [paperType, setPaperType] = useState(pdf.paperType || "normal");
  const [advancedOpen, setAdvancedOpen] = useState(false);

  useEffect(() => { setPaperType(pdf.paperType || "normal"); }, [pdf.paperType]);

  const pdfs = usePDFStore((s) => s.pdfs);
  const categories = useMemo(() => getCategories(pdfs), [pdfs]);

  const sessionIds = usePDFStore((s) => s.sessionIds);
  const addToSession = usePDFStore((s) => s.addToSession);
  const removeFromSession = usePDFStore((s) => s.removeFromSession);
  const selectedPdfIds = usePDFStore((s) => s.selectedPdfIds);
  const toggleSelectPdf = usePDFStore((s) => s.toggleSelectPdf);
  const isInSession = sessionIds.has(pdf.id);
  const isSelected = selectedPdfIds.has(pdf.id);

  const printedCount = useMemo(
    () => pdf.pagesState.filter((p) => p.status === "printed").length,
    [pdf.pagesState],
  );
  const pendingCount = useMemo(
    () => pdf.pagesState.filter((p) => p.status === "pending").length,
    [pdf.pagesState],
  );
  const skippedCount = useMemo(
    () => pdf.pagesState.filter((p) => p.status === "skipped").length,
    [pdf.pagesState],
  );

  const totalSheets = useMemo(() => getTotalSheets(pdf), [pdf]);
  const printedSheets = useMemo(() => getPrintedSheets(pdf), [pdf]);
  const pendingSheets = useMemo(() => getPendingSheets(pdf), [pdf]);
  const sleevesTotal = useMemo(() => (pdf.ignored ? 0 : getEffectiveSleeves(pdf)), [pdf]);

  const updateCategory = usePDFStore((s) => s.updateCategory);
  const updatePDFField = usePDFStore((s) => s.updatePDFField);
  const removePDF = usePDFStore((s) => s.removePDF);

  useEffect(() => {
    const allDone = pdf.pagesState.every((p) => p.status === "skipped" || p.status === "printed");
    if (allDone !== pdf.allPrinted) updatePDFField(pdf.id, "allPrinted", allDone);
  }, [pdf.pagesState, pdf.allPrinted, pdf.id, updatePDFField]);

  const progress = pages > 0 ? Math.round((printedCount / pages) * 100) : 0;

  // --- Border / glow effects based on attributes ---
  function getCardStyle(): React.CSSProperties {
    if (isInSession) return { boxShadow: "0 0 0 2px rgba(251,191,36,0.7), 0 0 12px rgba(251,191,36,0.3)" };
    if (isSelected) return { boxShadow: "0 0 0 2px rgba(99,102,241,0.7)" };
    if ((pdf.priority ?? "normal") === "high") return { boxShadow: "0 0 0 2px rgba(239,68,68,0.6), 0 0 10px rgba(239,68,68,0.2)" };
    if (pdf.laminated) return { boxShadow: "0 0 0 2px rgba(34,211,238,0.5), 0 0 8px rgba(34,211,238,0.15)" };
    if (pdf.paperType === "bristol") return { boxShadow: "0 0 0 2px rgba(251,191,36,0.4)" };
    return {};
  }

  const cardBorderClass = isInSession
    ? "border-amber-400 dark:border-amber-500"
    : isSelected
    ? "border-indigo-400 dark:border-indigo-500"
    : (pdf.priority ?? "normal") === "high"
    ? "border-red-400 dark:border-red-500"
    : pdf.laminated
    ? "border-cyan-400 dark:border-cyan-600"
    : pdf.paperType === "bristol"
    ? "border-amber-300 dark:border-amber-600"
    : pdf.ignored
    ? "border-slate-300 dark:border-slate-600"
    : printedCount === pages && pages > 0
    ? "border-green-300 dark:border-green-700"
    : printedCount > 0
    ? "border-amber-300 dark:border-amber-700"
    : "border-slate-200 dark:border-slate-700";

  const cardBg = pdf.ignored
    ? "bg-slate-100 dark:bg-slate-800/50"
    : printedCount === pages && pages > 0
    ? "bg-green-50 dark:bg-green-950/20"
    : printedCount > 0
    ? "bg-amber-50 dark:bg-amber-950/10"
    : "bg-white dark:bg-slate-900";

  // Left accent stripe color
  const accentColor = isInSession
    ? "bg-amber-400"
    : (pdf.priority ?? "normal") === "high"
    ? "bg-red-500"
    : pdf.laminated
    ? "bg-cyan-400"
    : pdf.paperType === "bristol"
    ? "bg-amber-400"
    : pdf.doubleSided
    ? "bg-blue-400"
    : "bg-slate-200 dark:bg-slate-700";

  async function handleToggle(pdfId: string, key: keyof PDFType, value: boolean) {
    if (key === "allPrinted") {
      if (pdf.ignored && value) return;
      await updatePDFField(pdfId, "allPrinted", value);
      if (value) {
        const now = Date.now();
        await updatePDFField(pdfId, "pagesState", Array(pdf.pages).fill({ status: "printed", sleeves: 0, printedAt: now }));
      } else if (!pdf.ignored) {
        await updatePDFField(pdfId, "pagesState", Array(pdf.pages).fill({ status: "pending", sleeves: 0, printedAt: null }));
      }
      return;
    }
    if (key === "ignored") {
      await updatePDFField(pdfId, "ignored", value);
      if (value) {
        await updatePDFField(pdfId, "allPrinted", false);
        await updatePDFField(pdfId, "pagesState", Array(pdf.pages).fill({ status: "skipped", sleeves: 0, printedAt: null }));
      } else {
        const next = pdf.allPrinted ? "printed" : "pending";
        await updatePDFField(pdfId, "pagesState", Array(pdf.pages).fill({ status: next, sleeves: 0, printedAt: null }));
      }
      return;
    }
    await updatePDFField(pdfId, key, value);
  }

  async function handleRemove() {
    const confirmed = confirm(`Delete "${name}"? This cannot be undone.`);
    if (!confirmed) return;
    await removePDF(pdf.id);
  }

  const priorityBadge = getPriorityBadge(pdf.priority ?? "normal");

  return (
    <div
      className={`border-2 rounded-xl transition-all overflow-hidden ${cardBorderClass} ${cardBg} ${className}`}
      style={getCardStyle()}
    >
      <div className="flex">
        {/* LEFT ACCENT STRIPE */}
        <div className={`w-1 shrink-0 ${accentColor}`} />

        <div className="flex-1 p-4 min-w-0">
          {/* HEADER */}
          <div className="flex items-start gap-3">
            {/* Select checkbox */}
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => toggleSelectPdf(pdf.id)}
              className="mt-1 w-3.5 h-3.5 rounded border-slate-400 accent-indigo-600 cursor-pointer shrink-0"
              title="Select for batch action"
            />

            <div className={`p-2 rounded-lg shrink-0 ${pdf.ignored ? "bg-slate-200 dark:bg-slate-700" : "bg-blue-100 dark:bg-blue-900/40"}`}>
              <FileText className={`size-4 ${pdf.ignored ? "text-slate-500 dark:text-slate-400" : "text-blue-600 dark:text-blue-400"}`} />
            </div>

            <div className="flex-1 min-w-0">
              {/* Name + badges + actions */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate leading-snug">
                      {name}
                    </h3>
                    {priorityBadge.label && (
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${priorityBadge.classes}`}>
                        {priorityBadge.label}
                      </span>
                    )}
                    {(pdf.printRound ?? 1) > 1 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-400 border border-violet-300 dark:border-violet-700">
                        R{pdf.printRound}
                      </span>
                    )}
                    {pdf.tag && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-400 flex items-center gap-0.5">
                        <Tag size={8} />{pdf.tag}
                      </span>
                    )}
                    {isInSession && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-600 animate-pulse">
                        ▶ IN SESSION
                      </span>
                    )}
                    {pdf.laminated && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-400">
                        Laminated
                      </span>
                    )}
                    {pdf.paperType === "bristol" && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
                        Bristol
                      </span>
                    )}
                  </div>
                  {pdf.ignored && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                      <AlertCircle size={10} /> Ignored in stats
                    </span>
                  )}
                  {pdf.notes && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                      <MessageSquare size={9} />
                      <span className="truncate max-w-xs">{pdf.notes}</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Session queue toggle */}
                  <button
                    onClick={() => isInSession ? removeFromSession(pdf.id) : addToSession(pdf.id)}
                    title={isInSession ? "Remove from print session" : "Add to print session"}
                    className={`p-1.5 rounded-md transition cursor-pointer ${
                      isInSession
                        ? "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 dark:hover:bg-amber-800/50"
                        : "text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                    }`}
                  >
                    <PlayCircle size={13} />
                  </button>
                  <button
                    onClick={() => setSwapOpen(true)}
                    title="Move to category"
                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                  >
                    <ArrowLeftRight size={13} />
                  </button>
                  <button
                    onClick={handleRemove}
                    title="Delete"
                    className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>

              {/* Badges */}
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {pages} pages
                </span>
                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {printedCount}/{pages} printed
                </span>
                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-1">
                  <Sheet size={9} />
                  {printedSheets}/{totalSheets} sheets
                </span>
                {pendingSheets > 0 && (
                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 flex items-center gap-1">
                    {pendingSheets} left
                  </span>
                )}
                {sleevesTotal > 0 && (
                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400 flex items-center gap-1">
                    <Package size={9} /> {sleevesTotal} sleeves
                  </span>
                )}
              </div>

              {/* Mini progress */}
              {!pdf.ignored && (
                <div className="mt-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1">
                  <div
                    className={`h-full rounded-full transition-all ${progress === 100 ? "bg-green-500" : progress > 0 ? "bg-amber-500" : "bg-slate-300 dark:bg-slate-600"}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-700 my-3" />

          {/* QUICK OPTIONS ROW */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 items-start">
            {/* Paper type */}
            <div className="flex flex-col gap-1">
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium text-center">Paper</p>
              <div className="relative">
                <select
                  value={paperType}
                  onChange={(e) => { setPaperType(e.target.value); updatePDFField(pdf.id, "paperType", e.target.value); }}
                  className="w-full appearance-none bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-2 pr-5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition cursor-pointer"
                >
                  {PAPER_TYPES.map((type) => (
                    <option key={type} value={type.toLowerCase()}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-1.5 flex items-center">
                  <svg className="size-3 text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg>
                </div>
              </div>
            </div>

            {/* Quick toggles */}
            {QUICK_TOGGLES.map((key) => {
              const value = Boolean(pdf[key as keyof PDFType]);
              const disabled = key === "allPrinted" && Boolean(pdf.ignored);
              return (
                <FancyToggle
                  key={key}
                  type={key}
                  value={value}
                  disabled={disabled}
                  disabledReason={disabled ? "Disabled while file is ignored" : undefined}
                  onChange={(v) => handleToggle(pdf.id, key as keyof PDFType, v)}
                />
              );
            })}
          </div>

          {/* ADVANCED OPTIONS (collapsible) */}
          <button
            onClick={() => setAdvancedOpen(!advancedOpen)}
            className="mt-2 w-full flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition py-1"
          >
            <ChevronDown size={12} className={`transition-transform ${advancedOpen ? "rotate-180" : ""}`} />
            Advanced (priority, round, tag, notes)
          </button>

          {advancedOpen && (
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl p-3 border border-slate-200 dark:border-slate-700">
              {/* Priority */}
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 font-medium block mb-1">Priority</label>
                <select
                  value={pdf.priority ?? "normal"}
                  onChange={(e) => updatePDFField(pdf.id, "priority", e.target.value)}
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">🔴 High</option>
                </select>
              </div>

              {/* Print Round */}
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 font-medium block mb-1">Print Round</label>
                <input
                  type="number" min={1} max={99}
                  value={pdf.printRound ?? 1}
                  onChange={(e) => updatePDFField(pdf.id, "printRound", Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none text-center"
                />
              </div>

              {/* Tag */}
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400 font-medium block mb-1">Tag</label>
                <input
                  type="text"
                  value={pdf.tag ?? ""}
                  onChange={(e) => updatePDFField(pdf.id, "tag", e.target.value)}
                  placeholder="e.g. Wave 2"
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              {/* Notes */}
              <div className="col-span-2 sm:col-span-3">
                <label className="text-xs text-slate-500 dark:text-slate-400 font-medium block mb-1">Notes</label>
                <textarea
                  value={pdf.notes ?? ""}
                  onChange={(e) => updatePDFField(pdf.id, "notes", e.target.value)}
                  rows={2}
                  placeholder="Notes about this file…"
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                />
              </div>
            </div>
          )}

          <div className="border-t border-slate-200 dark:border-slate-700 my-3" />

          <ChangeCategoryModal
            open={swapOpen}
            onClose={() => setSwapOpen(false)}
            categories={categories}
            currentCategory={category}
            fileName={name}
            onConfirm={(newCategory) => updateCategory(name, newCategory)}
          />

          {/* VIEW PAGES BUTTON — better styled trigger */}
          <ThumbnailDropdown
            name={name}
            pdfId={pdf.id}
            pages={pages}
            file={file}
            pagesState={pdf.pagesState}
            thumbnails={pdf.thumbnails}
            showT={pdf.showT}
            doubleSided={pdf.doubleSided}
            isInSession={isInSession}
            pendingCount={pendingCount}
            printedCount={printedCount}
            skippedCount={skippedCount}
          />
        </div>
      </div>
    </div>
  );
}
