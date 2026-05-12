"use client";

import { usePDFStore } from "@/lib/store/pdfStore";
import { Check, ChevronLeft, ChevronRight, Package, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function PageInspectorSidebar() {
  const inspectorPage = usePDFStore((s) => s.inspectorPage);
  const closeInspector = usePDFStore((s) => s.closeInspector);
  const openInspector = usePDFStore((s) => s.openInspector);
  const pdfs = usePDFStore((s) => s.pdfs);
  const updatePageStateById = usePDFStore((s) => s.updatePageStateById);
  const updatePageSleevesById = usePDFStore((s) => s.updatePageSleevesById);
  const updatePageNotesById = usePDFStore((s) => s.updatePageNotesById);

  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [partnerThumbUrl, setPartnerThumbUrl] = useState<string | null>(null);
  const [notesVal, setNotesVal] = useState("");
  const [sleeveVal, setSleeveVal] = useState("0");
  const notesTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pdf = inspectorPage ? pdfs.find((p) => p.id === inspectorPage.pdfId) : null;
  const pageIndex = inspectorPage?.pageIndex ?? 0;
  const page = pdf ? pdf.pagesState[pageIndex] : null;
  const totalPages = pdf?.pages ?? 0;

  const isFront = pdf?.doubleSided ? pageIndex % 2 === 0 : true;
  const partnerPageIndex = pdf?.doubleSided ? (isFront ? pageIndex + 1 : pageIndex - 1) : null;
  const partnerPage = (partnerPageIndex !== null && pdf) ? pdf.pagesState[partnerPageIndex] : null;
  const sheetIndex = pdf?.doubleSided ? Math.floor(pageIndex / 2) + 1 : pageIndex + 1;

  // Keyboard handler
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!inspectorPage) return;
      if (e.key === "Escape") { closeInspector(); return; }
      if (!pdf) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        if (pageIndex > 0) openInspector(pdf.id, pageIndex - 1);
      }
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        if (pageIndex < totalPages - 1) openInspector(pdf.id, pageIndex + 1);
      }
      if (e.key === "p" || e.key === "P") updatePageStateById(pdf.id, pageIndex, "printed");
      if (e.key === "s" || e.key === "S") updatePageStateById(pdf.id, pageIndex, "skipped");
      if (e.key === "r" || e.key === "R") updatePageStateById(pdf.id, pageIndex, "pending");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspectorPage, pdf, pageIndex, totalPages, closeInspector, openInspector, updatePageStateById]);

  // Main thumbnail URL
  useEffect(() => {
    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
    if (!pdf?.thumbnails?.[pageIndex]) { setThumbUrl(null); return; }
    const url = URL.createObjectURL(pdf.thumbnails[pageIndex]);
    setThumbUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pdf?.id, pageIndex]);

  // Partner thumbnail URL (double-sided)
  useEffect(() => {
    if (partnerThumbUrl) URL.revokeObjectURL(partnerThumbUrl);
    if (partnerPageIndex === null || !pdf?.thumbnails?.[partnerPageIndex]) { setPartnerThumbUrl(null); return; }
    const url = URL.createObjectURL(pdf.thumbnails[partnerPageIndex]);
    setPartnerThumbUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pdf?.id, partnerPageIndex]);

  // Sync local state when page changes
  useEffect(() => {
    if (page) {
      setNotesVal(page.notes ?? "");
      setSleeveVal(String(page.sleeves ?? 0));
    }
  }, [pdf?.id, pageIndex]);

  function handleNotesChange(v: string) {
    setNotesVal(v);
    if (notesTimeout.current) clearTimeout(notesTimeout.current);
    notesTimeout.current = setTimeout(() => {
      if (pdf) updatePageNotesById(pdf.id, pageIndex, v);
    }, 500);
  }

  function handleSleevesBlur() {
    const count = Math.max(0, parseInt(sleeveVal) || 0);
    setSleeveVal(String(count));
    if (pdf) {
      const pairStart = pdf.doubleSided ? Math.floor(pageIndex / 2) * 2 : pageIndex;
      updatePageSleevesById(pdf.id, pairStart, count);
      if (pdf.doubleSided && pairStart + 1 < totalPages) {
        updatePageSleevesById(pdf.id, pairStart + 1, count);
      }
    }
  }

  function markWholeSheet(status: "printed" | "skipped" | "pending") {
    if (!pdf) return;
    const pairStart = pdf.doubleSided ? Math.floor(pageIndex / 2) * 2 : pageIndex;
    updatePageStateById(pdf.id, pairStart, status);
    if (pdf.doubleSided && pairStart + 1 < totalPages) {
      updatePageStateById(pdf.id, pairStart + 1, status);
    }
  }

  const statusBorderColors = {
    printed: "border-green-400",
    skipped: "border-orange-400",
    pending: "border-slate-300 dark:border-slate-600",
  };

  const statusBgColors = {
    printed: "bg-green-50 dark:bg-green-950/30",
    skipped: "bg-orange-50 dark:bg-orange-950/20",
    pending: "bg-slate-50 dark:bg-slate-800/50",
  };

  if (!inspectorPage || !pdf || !page) return null;

  const showDoubleSidePreview = pdf.doubleSided && partnerPageIndex !== null && partnerPageIndex < totalPages && partnerPage;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
        onClick={closeInspector}
      />

      {/* Panel — wider to accommodate double-sided 2-page preview */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-150 max-w-[95vw] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">

        {/* Header */}
        <div className="bg-indigo-600 px-4 py-3 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <p className="text-white text-xs font-medium truncate opacity-80">{pdf.name}</p>
            <p className="text-indigo-200 text-xs">{pdf.folder}</p>
          </div>
          <button onClick={closeInspector} className="text-white/70 hover:text-white cursor-pointer transition ml-2 shrink-0">
            <X size={16} />
          </button>
        </div>

        {/* Page nav */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 shrink-0">
          <button
            onClick={() => pageIndex > 0 && openInspector(pdf.id, pageIndex - 1)}
            disabled={pageIndex === 0}
            className="p-1.5 rounded-lg disabled:opacity-30 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer disabled:cursor-default"
          >
            <ChevronLeft size={15} />
          </button>
          <div className="text-center">
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {pdf.doubleSided ? `Sheet ${sheetIndex}` : `Page ${pageIndex + 1}`}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {pdf.doubleSided
                ? `Pages ${Math.floor(pageIndex / 2) * 2 + 1}–${Math.min(Math.floor(pageIndex / 2) * 2 + 2, totalPages)} of ${totalPages}`
                : `Page ${pageIndex + 1} of ${totalPages}`}
            </p>
          </div>
          <button
            onClick={() => pageIndex < totalPages - 1 && openInspector(pdf.id, pageIndex + 1)}
            disabled={pageIndex >= totalPages - 1}
            className="p-1.5 rounded-lg disabled:opacity-30 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer disabled:cursor-default"
          >
            <ChevronRight size={15} />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">

          {/* Preview — 2-up for double-sided */}
          {showDoubleSidePreview ? (
            <div className="grid grid-cols-2 gap-3">
              {/* Front */}
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-center text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {isFront ? "◀ Front (this page)" : "◀ Front"}
                </p>
                <div className={`rounded-xl border-2 overflow-hidden flex items-center justify-center aspect-8.5/11 ${statusBorderColors[isFront ? page.status : (partnerPage?.status ?? "pending")]} ${statusBgColors[isFront ? page.status : (partnerPage?.status ?? "pending")]}`}>
                  {(isFront ? thumbUrl : partnerThumbUrl) ? (
                    <img
                      src={isFront ? thumbUrl! : partnerThumbUrl!}
                      alt="Front"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <PagePlaceholder />
                  )}
                </div>
                <p className="text-[10px] text-center text-slate-400 dark:text-slate-500">
                  Page {isFront ? pageIndex + 1 : (partnerPageIndex! + 1)}
                </p>
              </div>

              {/* Back */}
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-center text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {!isFront ? "Back (this page) ▶" : "Back ▶"}
                </p>
                <div className={`rounded-xl border-2 overflow-hidden flex items-center justify-center aspect-8.5/11 ${statusBorderColors[!isFront ? page.status : (partnerPage?.status ?? "pending")]} ${statusBgColors[!isFront ? page.status : (partnerPage?.status ?? "pending")]}`}>
                  {(!isFront ? thumbUrl : partnerThumbUrl) ? (
                    <img
                      src={!isFront ? thumbUrl! : partnerThumbUrl!}
                      alt="Back"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <PagePlaceholder />
                  )}
                </div>
                <p className="text-[10px] text-center text-slate-400 dark:text-slate-500">
                  Page {!isFront ? pageIndex + 1 : (partnerPageIndex! + 1)}
                </p>
              </div>
            </div>
          ) : (
            /* Single page preview */
            <div className={`rounded-xl border-2 overflow-hidden flex items-center justify-center aspect-8.5/11 ${statusBorderColors[page.status]} ${statusBgColors[page.status]}`}>
              {thumbUrl ? (
                <img src={thumbUrl} alt={`Page ${pageIndex + 1}`} className="w-full h-full object-contain" />
              ) : (
                <PagePlaceholder />
              )}
            </div>
          )}

          {/* Status */}
          <div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
              {pdf.doubleSided ? "This Page Status" : "Status"}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(["pending", "printed", "skipped"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => updatePageStateById(pdf.id, pageIndex, s)}
                  className={`py-2 rounded-lg border-2 text-xs font-semibold transition cursor-pointer
                    ${page.status === s
                      ? s === "printed" ? "bg-green-500 border-green-500 text-white"
                        : s === "skipped" ? "bg-orange-500 border-orange-500 text-white"
                        : "bg-indigo-500 border-indigo-500 text-white"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-500"
                    }`}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Mark whole sheet (double-sided) */}
          {pdf.doubleSided && (
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Mark Whole Sheet</p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => markWholeSheet("printed")}
                  className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 text-xs font-medium hover:bg-green-100 dark:hover:bg-green-900/40 transition cursor-pointer"
                >
                  <Check size={12} /> Both Printed
                </button>
                <button
                  onClick={() => markWholeSheet("skipped")}
                  className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-orange-300 dark:border-orange-700 bg-orange-50 dark:bg-orange-950/20 text-orange-700 dark:text-orange-400 text-xs font-medium hover:bg-orange-100 transition cursor-pointer"
                >
                  <X size={12} /> Both Skip
                </button>
                <button
                  onClick={() => markWholeSheet("pending")}
                  className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <X size={12} /> Reset Both
                </button>
              </div>
            </div>
          )}

          {/* Sleeves */}
          <div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 flex items-center gap-1.5">
              <Package size={12} /> Sleeves {pdf.doubleSided && <span className="font-normal">(shared by sheet)</span>}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { const v = Math.max(0, (page.sleeves ?? 0) - 1); setSleeveVal(String(v)); if (pdf) updatePageSleevesById(pdf.id, pageIndex, v); }}
                className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer flex items-center justify-center"
              >−</button>
              <input
                type="number" min={0} value={sleeveVal}
                onChange={(e) => setSleeveVal(e.target.value)}
                onBlur={handleSleevesBlur}
                onKeyDown={(e) => e.key === "Enter" && handleSleevesBlur()}
                className="flex-1 text-center border border-violet-400 dark:border-violet-600 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-violet-500 outline-none font-semibold"
              />
              <button
                onClick={() => { const v = (page.sleeves ?? 0) + 1; setSleeveVal(String(v)); if (pdf) updatePageSleevesById(pdf.id, pageIndex, v); }}
                className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer flex items-center justify-center"
              >+</button>
            </div>
            <div className="flex gap-1 mt-2">
              {[0, 1, 4, 9].map((v) => (
                <button key={v} onClick={() => { setSleeveVal(String(v)); if (pdf) updatePageSleevesById(pdf.id, pageIndex, v); }}
                  className={`flex-1 py-1 text-xs rounded-lg border transition cursor-pointer
                    ${(page.sleeves ?? 0) === v ? "border-violet-400 bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-400" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}`}
                >{v}</button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Page Notes</p>
            <textarea
              value={notesVal}
              onChange={(e) => handleNotesChange(e.target.value)}
              rows={3}
              placeholder="Notes about this page…"
              className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
            />
          </div>

          {/* Print history */}
          {page.printedAt && (
            <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2 text-xs text-green-700 dark:text-green-400">
              <Check size={11} className="inline mr-1" />
              Printed {new Date(page.printedAt).toLocaleString()}
            </div>
          )}

          {/* Keyboard shortcuts hint */}
          <div className="text-xs text-slate-400 dark:text-slate-500 space-y-0.5 border-t border-slate-200 dark:border-slate-700 pt-3">
            <p><kbd className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-slate-600 dark:text-slate-400">←→</kbd> navigate pages</p>
            <p><kbd className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-slate-600 dark:text-slate-400">P</kbd> printed · <kbd className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-slate-600 dark:text-slate-400">S</kbd> skip · <kbd className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-slate-600 dark:text-slate-400">R</kbd> reset</p>
            <p><kbd className="bg-slate-100 dark:bg-slate-800 px-1 rounded text-slate-600 dark:text-slate-400">Esc</kbd> close</p>
          </div>
        </div>

        {/* Jump footer */}
        <div className="shrink-0 border-t border-slate-200 dark:border-slate-700 px-4 py-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const input = (e.currentTarget.elements.namedItem("jump") as HTMLInputElement);
              const n = parseInt(input.value);
              if (n >= 1 && n <= totalPages) openInspector(pdf.id, n - 1);
              input.value = "";
            }}
            className="flex gap-2"
          >
            <input
              name="jump" type="number" min={1} max={totalPages}
              placeholder={`Jump 1–${totalPages}`}
              className="flex-1 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded-lg hover:bg-indigo-700 transition cursor-pointer font-medium">
              Go
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

function PagePlaceholder() {
  return (
    <div className="w-full h-full flex flex-col gap-2 p-4 justify-center">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-2 rounded bg-slate-300 dark:bg-slate-600" style={{ width: `${60 + (i % 3) * 15}%` }} />
      ))}
    </div>
  );
}
