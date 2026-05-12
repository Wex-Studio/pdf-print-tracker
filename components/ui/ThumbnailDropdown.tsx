"use client";

import { ChevronDown, LayoutGrid } from "lucide-react";
import { useRef, useState } from "react";
import PageButton from "./PageButton";
import { usePDFStore } from "@/lib/store/pdfStore";
import { getPairBgClasses, getPairStatusLabel } from "@/lib/utils";
import { PageInfo } from "@/lib/db";

type ThumbnailDropdownProps = {
  name?: string;
  pdfId?: string;
  pages: number;
  file: Blob;
  pagesState: PageInfo[];
  thumbnails?: Blob[];
  showT?: boolean;
  doubleSided?: boolean;
  pendingCount?: number;
  printedCount?: number;
  skippedCount?: number;
};

export default function ThumbnailDropdown({
  name,
  pdfId,
  pages,
  pagesState,
  thumbnails = [],
  showT,
  doubleSided = false,
  pendingCount = 0,
  printedCount = 0,
  skippedCount = 0,
}: ThumbnailDropdownProps) {
  const [open, setOpen] = useState(false);
  const [jumpInput, setJumpInput] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const updatePageSleeves = usePDFStore((s) => s.updatePageSleeves);
  const sessionPageIds = usePDFStore((s) => s.sessionPageIds);

  const resolvedId = pdfId || name || "unknown-pdf";

  const queuedCount = pagesState.filter(
    (pg, i) => pg.status === "pending" && sessionPageIds.has(`${resolvedId}:${i}`),
  ).length;
  const isInSession = queuedCount > 0;

  const applySleevesToSheet = (sheetIndex: number, count: number) => {
    const page1Index = sheetIndex * 2;
    const page2Index = page1Index + 1;
    updatePageSleeves(name || "unknown-pdf", page1Index, count);
    if (page2Index < pages) {
      updatePageSleeves(name || "unknown-pdf", page2Index, count);
    }
  };

  function handleJump(e: React.FormEvent) {
    e.preventDefault();
    const pageNum = parseInt(jumpInput);
    if (!pageNum || pageNum < 1 || pageNum > pages) return;
    const target = gridRef.current?.querySelector(`[data-page="${pageNum}"]`) as HTMLElement | null;
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    setJumpInput("");
  }

  const total = pages;
  const pctDone = total > 0 ? Math.round((printedCount / total) * 100) : 0;

  return (
    <div>
      {/* STYLED TRIGGER */}
      <button
        onClick={() => setOpen(!open)}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border-2 transition-all cursor-pointer group
          ${open
            ? "border-indigo-400 dark:border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30"
            : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 hover:border-indigo-300 dark:hover:border-indigo-600 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20"
          }`}
      >
        {/* Icon */}
        <div className={`p-1.5 rounded-lg transition-colors ${open ? "bg-indigo-500 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/50 group-hover:text-indigo-600 dark:group-hover:text-indigo-400"}`}>
          <LayoutGrid size={13} />
        </div>

        {/* Label + counts */}
        <div className="flex-1 text-left min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-semibold ${open ? "text-indigo-700 dark:text-indigo-300" : "text-slate-700 dark:text-slate-300"}`}>
              View {pages} Pages
            </span>
            {isInSession && (
              <span className="text-[10px] font-bold px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                {queuedCount} queued
              </span>
            )}
          </div>
          {/* Mini status bar */}
          <div className="flex items-center gap-1.5 mt-0.5">
            <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              {printedCount > 0 && (
                <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${pctDone}%` }} />
              )}
            </div>
            <div className="flex gap-1.5 text-[10px] shrink-0">
              {printedCount > 0 && <span className="text-green-600 dark:text-green-400 font-medium">{printedCount}✓</span>}
              {pendingCount > 0 && <span className="text-slate-500 dark:text-slate-400">{pendingCount}⋯</span>}
              {skippedCount > 0 && <span className="text-orange-500 dark:text-orange-400">{skippedCount}✕</span>}
            </div>
          </div>
        </div>

        <ChevronDown className={`size-3.5 text-slate-400 dark:text-slate-500 transition-transform shrink-0 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          {/* LEGEND + JUMP */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-lg px-3 py-2">
            <span className="flex items-center gap-1"><div className="w-2.5 h-2.5 bg-slate-300 dark:bg-slate-600 rounded" />Pending</span>
            <span className="flex items-center gap-1"><div className="w-2.5 h-2.5 bg-green-500 rounded" />Printed</span>
            <span className="flex items-center gap-1"><div className="w-2.5 h-2.5 bg-orange-500 rounded" />Skipped</span>
            {isInSession && (
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                <div className="w-2.5 h-2.5 rounded border-2 border-amber-400 animate-pulse" />Session queued
              </span>
            )}
            <span className="text-slate-400 dark:text-slate-500 hidden sm:block">Click thumbnail: open preview · ✓: print · ✕: skip</span>
            <form onSubmit={handleJump} className="flex items-center gap-1 ml-auto">
              <input
                type="number" min={1} max={pages}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                placeholder="Go to…"
                className="w-16 px-2 py-0.5 text-xs border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <button type="submit" className="px-2 py-0.5 text-xs bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition cursor-pointer">↵</button>
            </form>
          </div>

          {/* GRID */}
          <div ref={gridRef}>
            {doubleSided ? (
              <div className="grid grid-cols-4 gap-3">
                {Array.from({ length: Math.ceil(pages / 2) }).map((_, pairIndex) => {
                  const p1i = pairIndex * 2;
                  const p2i = p1i + 1;
                  const hasP2 = p2i < pages;
                  const p1 = pagesState[p1i];
                  const p2 = pagesState[p2i];

                  return (
                    <div
                      key={pairIndex}
                      className={`col-span-2 p-3 border-2 rounded-xl ${getPairBgClasses(p1, p2)}`}
                    >
                      <div className="flex items-center justify-between mb-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <span>Sheet {pairIndex + 1}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{getPairStatusLabel(p1, p2)}</span>
                          <span className="text-violet-600 dark:text-violet-400">
                            {p1?.sleeves || 0} sleeves
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <PageButton
                          name={name}
                          pdfId={resolvedId}
                          page={p1i + 1}
                          state={p1}
                          file={new Blob()}
                          thumbnail={thumbnails[p1i]}
                          showT={showT}
                          doubleSided={doubleSided}
                          pagesState={pagesState}

                        />
                        {hasP2 ? (
                          <PageButton
                            name={name}
                            pdfId={resolvedId}
                            page={p2i + 1}
                            state={p2}
                            file={new Blob()}
                            thumbnail={thumbnails[p2i]}
                            showT={showT}
                            doubleSided={doubleSided}
                            pagesState={pagesState}
  
                          />
                        ) : (
                          <div className="rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/30" />
                        )}
                      </div>

                      {/* Sheet sleeve controls */}
                      <div className="mt-2 grid grid-cols-5 gap-1">
                        {[
                          { label: "−", action: () => applySleevesToSheet(pairIndex, Math.max(0, (p1?.sleeves || 0) - 1)) },
                          { label: "0", action: () => applySleevesToSheet(pairIndex, 0) },
                          { label: "1", action: () => applySleevesToSheet(pairIndex, 1) },
                          { label: "9", action: () => applySleevesToSheet(pairIndex, 9) },
                          { label: "+", action: () => applySleevesToSheet(pairIndex, (p1?.sleeves || 0) + 1) },
                        ].map((btn) => (
                          <button
                            key={btn.label}
                            onClick={btn.action}
                            type="button"
                            className="cursor-pointer rounded border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-800 px-1 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/30 transition"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                {Array.from({ length: pages }).map((_, i) => (
                  <PageButton
                    name={name}
                    pdfId={resolvedId}
                    key={i}
                    page={i + 1}
                    state={pagesState[i]}
                    file={new Blob()}
                    thumbnail={thumbnails[i]}
                    showT={showT}
                    doubleSided={doubleSided}
                    pagesState={pagesState}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
