"use client";

import { useMemo, useState } from "react";
import { usePDFStore } from "@/lib/store/pdfStore";
import { buildCategoryStats, buildMaterialsByPaperType } from "@/lib/categoryStats";
import {
  getProgressOverTime,
  getPrintVelocity,
  getCategoryCompletion,
  getSheetsByPaperType,
  getMaterialsDonut,
  getPriorityBreakdown,
  getRoundBreakdown,
  getStatusDonut,
} from "@/lib/chartDataUtils";
import { PAPER_TYPE_LABELS } from "@/lib/utils";
import dynamic from "next/dynamic";
import { ChevronDown } from "lucide-react";

const Charts = dynamic(() => import("./GraphsCharts"), { ssr: false, loading: () => <GraphsPlaceholder /> });

function GraphsPlaceholder() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="hud-card h-48 flex items-center justify-center rounded-xl">
          <div className="w-6 h-6 border-2 border-cyan-400/50 border-t-cyan-400 rounded-full animate-spin" />
        </div>
      ))}
    </div>
  );
}

export default function GraphsSection() {
  const [open, setOpen] = useState(false);
  const pdfs = usePDFStore((s) => s.pdfs);

  const categoryStats = useMemo(() => buildCategoryStats(pdfs), [pdfs]);
  const materials = useMemo(() => buildMaterialsByPaperType(pdfs), [pdfs]);

  const progressData = useMemo(() => getProgressOverTime(pdfs), [pdfs]);
  const velocityData = useMemo(() => getPrintVelocity(pdfs), [pdfs]);
  const categoryData = useMemo(() => getCategoryCompletion(categoryStats), [categoryStats]);
  const priorityData = useMemo(() => getPriorityBreakdown(pdfs), [pdfs]);
  const roundData = useMemo(() => getRoundBreakdown(pdfs), [pdfs]);
  const statusDonut = useMemo(() => getStatusDonut(pdfs), [pdfs]);

  const glossSheets = useMemo(() =>
    pdfs.reduce((a, p) => a + (p.ignored || !p.gloss ? 0 : (p.doubleSided ? Math.ceil(p.pages / 2) : p.pages) * (p.copies ?? 1)), 0),
    [pdfs]);
  const totalSleeves = useMemo(() =>
    pdfs.reduce((a, p) => a + (p.ignored ? 0 : p.pagesState.reduce((s, pg) => pg.status === "skipped" ? s : s + (pg.sleeves ?? 0), 0) * (p.copies ?? 1)), 0),
    [pdfs]);
  const donutData = useMemo(() => getMaterialsDonut(pdfs, { glossSheets, totalSleeves }), [pdfs, glossSheets, totalSleeves]);
  const sheetsData = useMemo(() => getSheetsByPaperType(
    Object.fromEntries(Object.entries(materials).map(([k, v]) => [k, { total: v.total, done: v.done, left: v.left }])),
    PAPER_TYPE_LABELS,
  ), [materials]);

  const totalPages = useMemo(() => pdfs.reduce((a, p) => a + (!p.ignored ? p.pages : 0), 0), [pdfs]);
  const printedPages = useMemo(() => pdfs.reduce((a, p) => a + (!p.ignored ? p.pagesState.filter((pg) => pg.status === "printed").length : 0), 0), [pdfs]);
  const overallPct = totalPages > 0 ? Math.round((printedPages / totalPages) * 100) : 0;

  return (
    <section>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-700/50 bg-slate-900 dark:bg-slate-950 text-left group hover:border-cyan-500/40 transition"
      >
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_2px_rgba(34,211,238,0.5)]" />
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-cyan-300 dark:text-cyan-400 font-mono">
            Mission Analytics
          </span>
          <span className="text-[10px] font-mono text-cyan-400/60 ml-1">
            {overallPct}% complete
          </span>
        </div>
        <ChevronDown
          size={14}
          className={`text-cyan-400/70 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="mt-3">
          <Charts
            progressData={progressData}
            velocityData={velocityData}
            categoryData={categoryData}
            donutData={donutData}
            sheetsData={sheetsData}
            priorityData={priorityData}
            roundData={roundData}
            statusDonut={statusDonut}
          />
        </div>
      )}
    </section>
  );
}
