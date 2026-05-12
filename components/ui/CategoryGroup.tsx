"use client";

import { ChevronDown, ChevronRight, Package } from "lucide-react";
import { useMemo, useState } from "react";
import PDFFileCard from "./PDFFileCard";
import { PDFType } from "@/lib/db";

type Props = {
  title: string;
  fileCount: number;
  printed: number;
  pageCount: number;
  sheets: number;
  sheetsLeft?: number;
  sleeves: number;
  progress: number;
  pdfs: PDFType[];
  forceCollapsed?: boolean;
};

export default function CategoryGroup({
  title,
  fileCount,
  pageCount,
  printed,
  sheets,
  sheetsLeft,
  sleeves,
  progress,
  pdfs,
  forceCollapsed,
}: Props) {
  const [open, setOpen] = useState(false);
  const isOpen = forceCollapsed ? false : open;

  const sheetsDone = useMemo(() => {
    return pdfs.reduce((acc, pdf) => {
      if (pdf.ignored) return acc;
      const printedCount = pdf.pagesState.filter((p) => p.status === "printed").length;
      return acc + (pdf.doubleSided ? Math.ceil(printedCount / 2) : printedCount) * (pdf.copies ?? 1);
    }, 0);
  }, [pdfs]);

  const completedFiles = useMemo(() => {
    return pdfs.filter((pdf) => {
      if (pdf.ignored) return false;
      return pdf.pagesState.every((p) => p.status === "skipped" || p.status === "printed");
    }).length;
  }, [pdfs]);

  const pct = Math.min(100, Math.round(isNaN(progress) ? 0 : progress));
  const isComplete = pct === 100 && fileCount > 0;
  const isStarted = pct > 0 && !isComplete;

  // Color scheme based on completion state
  const scheme = isComplete
    ? {
        header: "bg-gradient-to-r from-green-600 to-emerald-600",
        border: "border-green-400 dark:border-green-600",
        bar: "bg-green-300",
        barFill: "bg-white",
        badge: "bg-white/20 text-white",
        text: "text-white",
        subtext: "text-green-100",
        icon: "bg-white/20 text-white",
        expandBg: "bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800",
        expandBorder: "border-green-300 dark:border-green-700",
      }
    : isStarted
    ? {
        header: "bg-gradient-to-r from-amber-500 to-orange-500",
        border: "border-amber-400 dark:border-amber-600",
        bar: "bg-amber-300",
        barFill: "bg-white",
        badge: "bg-white/20 text-white",
        text: "text-white",
        subtext: "text-amber-100",
        icon: "bg-white/20 text-white",
        expandBg: "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800",
        expandBorder: "border-amber-200 dark:border-amber-800",
      }
    : {
        header: "bg-gradient-to-r from-slate-700 to-slate-800 dark:from-slate-800 dark:to-slate-900",
        border: "border-slate-300 dark:border-slate-600",
        bar: "bg-slate-500",
        barFill: "bg-slate-300",
        badge: "bg-white/10 text-slate-200",
        text: "text-white",
        subtext: "text-slate-300",
        icon: "bg-white/10 text-slate-200",
        expandBg: "bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700",
        expandBorder: "border-slate-200 dark:border-slate-700",
      };

  return (
    <div className={`rounded-xl border-2 overflow-hidden shadow-sm ${scheme.border}`}>
      {/* HEADER — colored gradient */}
      <div
        onClick={() => setOpen(!open)}
        className={`cursor-pointer ${scheme.header} select-none`}
      >
        <div className="px-4 pt-3 pb-2 flex items-center gap-3">
          {/* Folder icon block */}
          <div className={`p-2 rounded-lg shrink-0 ${scheme.icon}`}>
            {isOpen
              ? <ChevronDown className="w-4 h-4" />
              : <ChevronRight className="w-4 h-4" />}
          </div>

          {/* Category name */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`font-bold text-sm tracking-wide uppercase ${scheme.text}`}>
                📁 {title}
              </span>
              {isComplete && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${scheme.badge}`}>
                  ✓ DONE
                </span>
              )}
            </div>
            <div className={`flex items-center gap-3 text-xs mt-0.5 ${scheme.subtext}`}>
              <span>{fileCount} files</span>
              <span>·</span>
              <span>{pageCount} pages</span>
              <span>·</span>
              <span>{sheetsDone}/{sheets} sheets
                {sheetsLeft !== undefined && sheetsLeft > 0 && (
                  <span className="ml-1 opacity-80">({sheetsLeft} left)</span>
                )}
              </span>
              {sleeves > 0 && (
                <>
                  <span>·</span>
                  <span className="flex items-center gap-0.5">
                    <Package size={9} />{sleeves} sleeves
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Pct badge */}
          <div className={`shrink-0 text-right`}>
            <span className={`text-2xl font-black tabular-nums ${scheme.text}`}>{pct}%</span>
            <p className={`text-[10px] ${scheme.subtext}`}>{completedFiles}/{fileCount} files</p>
          </div>
        </div>

        {/* Progress bar inside header */}
        <div className={`mx-4 mb-3 rounded-full h-1.5 ${scheme.bar}`}>
          <div
            className={`${scheme.barFill} h-full rounded-full transition-all duration-500`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* EXPANDED CONTENT */}
      {isOpen && (
        <div className={`${scheme.expandBg} border-t-2 ${scheme.expandBorder}`}>
          <div className="flex">
            <div className={`border-l-4 ml-5 my-3 rounded-full ${
              isComplete ? "border-green-400" : isStarted ? "border-amber-400" : "border-slate-300 dark:border-slate-600"
            }`} />
            <div className="flex-1 p-3 space-y-3">
              {pdfs.map(
                (pdf) =>
                  pdf.file && (
                    <PDFFileCard
                      key={pdf.id}
                      category={title}
                      file={pdf.file}
                      pagesState={pdf.pagesState}
                      name={pdf.name}
                      pdf={pdf}
                      pages={pdf.pages}
                      printed={pdf.pagesState.filter((p) => p.status === "printed").length}
                      sheets={pdf.doubleSided ? Math.ceil(pdf.pages / 2) : pdf.pages}
                      thumbnails={pdf.thumbnails}
                    />
                  ),
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
