"use client";

import { PageInfo } from "@/lib/db";
import { usePDFStore } from "@/lib/store/pdfStore";
import { Check, Package, PlayCircle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type PageButtonProps = {
  name?: string;
  page: number;
  state: PageInfo;
  file: Blob;
  pdfId: string;
  thumbnail?: Blob;
  showT?: boolean;
  doubleSided?: boolean;
  pagesState?: PageInfo[];
};

export default function PageButton({
  name,
  page,
  state,
  pdfId,
  thumbnail,
  showT,
  doubleSided = false,
  pagesState = [],
}: PageButtonProps) {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [editingSleeves, setEditingSleeves] = useState(false);
  const [sleeveInputVal, setSleeveInputVal] = useState(String(state.sleeves));
  const sleeveInputRef = useRef<HTMLInputElement>(null);

  void name;
  const updatePageState = usePDFStore((s) => s.updatePageStateByName);
  const updatePageSleeves = usePDFStore((s) => s.updatePageSleeves);
  const openInspector = usePDFStore((s) => s.openInspector);
  const sessionPageIds = usePDFStore((s) => s.sessionPageIds);
  const addPageToSession = usePDFStore((s) => s.addPageToSession);
  const removePageFromSession = usePDFStore((s) => s.removePageFromSession);

  const changeState = async (newState: "pending" | "printed" | "skipped") => {
    await updatePageState(pdfId, page - 1, newState);
  };

  const togglePrinted = () => changeState(state.status === "printed" ? "pending" : "printed");
  const toggleSkipped = () => changeState(state.status === "skipped" ? "pending" : "skipped");

  const setSleeves = (count: number) => {
    const pairStart = doubleSided ? Math.floor((page - 1) / 2) * 2 : page - 1;
    updatePageSleeves(pdfId, pairStart, count);
    if (doubleSided && pairStart + 1 < pagesState.length) {
      updatePageSleeves(pdfId, pairStart + 1, count);
    }
  };

  useEffect(() => {
    if (!thumbnail) return;
    const url = URL.createObjectURL(thumbnail);
    setThumbUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [thumbnail]);

  useEffect(() => { setSleeveInputVal(String(state.sleeves)); }, [state.sleeves]);

  useEffect(() => {
    if (editingSleeves) {
      sleeveInputRef.current?.focus();
      sleeveInputRef.current?.select();
    }
  }, [editingSleeves]);

  function commitSleeves() {
    const count = Math.max(0, parseInt(sleeveInputVal) || 0);
    setSleeves(count);
    setEditingSleeves(false);
  }

  function handleOpenInspector() {
    openInspector(pdfId, page - 1);
  }

  const pageKey = `${pdfId}:${page - 1}`;
  const isQueued = state.status === "pending" && sessionPageIds.has(pageKey);

  function toggleSession() {
    if (isQueued) removePageFromSession(pdfId, page - 1);
    else if (state.status === "pending") addPageToSession(pdfId, page - 1);
  }

  const stateStyles = {
    pending: isQueued
      ? "bg-amber-50 dark:bg-amber-950/30 border-amber-400 dark:border-amber-500 hover:border-amber-500"
      : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:border-indigo-400",
    printed: "bg-green-100 dark:bg-green-900/40 border-green-500 dark:border-green-600",
    skipped: "bg-orange-100 dark:bg-orange-900/30 border-orange-500 dark:border-orange-600",
  };

  const pageNumStyles = {
    pending: isQueued
      ? "bg-amber-500 text-white"
      : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300",
    printed: "bg-green-600 text-white",
    skipped: "bg-orange-600 text-white",
  };

  return (
    <div className="flex flex-col items-center" data-page={page}>
      {/* THUMBNAIL — click opens inspector, right-click toggles skipped */}
      <button
        onClick={handleOpenInspector}
        onContextMenu={(e) => { e.preventDefault(); toggleSkipped(); }}
        title={`Page ${page} — click to preview`}
        className={`relative border-2 w-28 aspect-8.5/11 transition-all text-slate-700 shadow-sm cursor-pointer hover:scale-105 hover:shadow-md rounded-lg ${stateStyles[state.status]}`}
      >
        {thumbUrl && showT ? (
          <img src={thumbUrl} alt={`Page ${page}`} className="absolute inset-0 w-full h-full object-cover p-1.5 rounded-md" />
        ) : (
          <div className="absolute inset-2 flex flex-col gap-1">
            <div className="h-1 rounded w-3/4 bg-slate-300 dark:bg-slate-600" />
            <div className="h-1 rounded w-full bg-slate-300 dark:bg-slate-600" />
            <div className="h-1 rounded w-5/6 bg-slate-300 dark:bg-slate-600" />
            <div className="h-1 rounded w-2/3 bg-slate-300 dark:bg-slate-600" />
          </div>
        )}

        {/* Session queued indicator */}
        {isQueued && (
          <div className="absolute inset-0 rounded-md border-2 border-amber-400 animate-pulse pointer-events-none" />
        )}

        <div className={`absolute right-1 bottom-1 text-[9px] font-bold px-1.5 py-0.5 rounded ${pageNumStyles[state.status]}`}>
          {page}
        </div>

        {state.sleeves > 0 && (
          <div className="absolute left-1 top-1 bg-violet-600 text-white text-[9px] font-bold px-1 py-0.5 rounded flex items-center gap-0.5">
            <Package size={8} /> {state.sleeves}
          </div>
        )}

        {state.notes && (
          <div className="absolute left-1 bottom-1 bg-amber-500 text-white text-[9px] font-bold px-1 py-0.5 rounded">
            ✎
          </div>
        )}

        {state.status === "printed" && (
          <Check size={14} color="white" className="absolute top-1 right-1 bg-green-600 rounded-full p-0.5 z-10" />
        )}
        {state.status === "skipped" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <X size={16} color="white" strokeWidth={3} className="bg-orange-600 rounded-full p-0.5 z-10" />
          </div>
        )}
        {isQueued && (
          <div className="absolute top-1 left-1 bg-amber-500 text-white text-[8px] font-bold px-1 py-0.5 rounded leading-tight">
            QUEUE
          </div>
        )}
      </button>

      {/* ACTION BUTTONS */}
      <div className="grid grid-cols-4 gap-1 mt-1.5 w-28">
        {/* Printed toggle */}
        <button
          onClick={togglePrinted}
          title="Toggle printed"
          className={`flex items-center justify-center p-1 rounded border transition cursor-pointer hover:scale-110
            ${state.status === "printed"
              ? "border-green-500 bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200"
              : "border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/40"}`}
        >
          <Check className="size-3" />
        </button>

        {/* Sleeve edit */}
        <button
          onClick={() => setEditingSleeves(true)}
          title="Set sleeve count"
          className="flex items-center justify-center p-1 rounded border transition cursor-pointer hover:scale-110 border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-900/40"
        >
          <Package className="size-3" />
        </button>

        {/* Skip toggle */}
        <button
          onClick={toggleSkipped}
          title="Toggle skipped"
          className={`flex items-center justify-center p-1 rounded border transition cursor-pointer hover:scale-110
            ${state.status === "skipped"
              ? "border-orange-500 bg-orange-200 dark:bg-orange-800 text-orange-800 dark:text-orange-200"
              : "border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/40"}`}
        >
          <X className="size-3" />
        </button>

        {/* Session queue toggle */}
        <button
          onClick={toggleSession}
          disabled={state.status !== "pending"}
          title={isQueued ? "Remove from session" : "Add to session"}
          className={`flex items-center justify-center p-1 rounded border transition cursor-pointer hover:scale-110 disabled:opacity-30 disabled:cursor-default
            ${isQueued
              ? "border-amber-500 bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200"
              : "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40"}`}
        >
          <PlayCircle className="size-3" />
        </button>
      </div>

      {/* SLEEVE INPUT */}
      {editingSleeves ? (
        <div className="mt-1.5 flex items-center gap-1 w-28">
          <input
            ref={sleeveInputRef}
            type="number" min={0}
            value={sleeveInputVal}
            onChange={(e) => setSleeveInputVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitSleeves();
              if (e.key === "Escape") setEditingSleeves(false);
            }}
            onBlur={commitSleeves}
            className="w-full px-2 py-1 text-xs border border-violet-400 dark:border-violet-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500 text-center"
          />
        </div>
      ) : (
        !doubleSided && (
          <div className="mt-1.5 grid grid-cols-5 gap-1 w-28">
            {[
              { label: "−", value: Math.max(0, state.sleeves - 1) },
              { label: "0", value: 0 },
              { label: "1", value: 1 },
              { label: "9", value: 9 },
              { label: "+", value: state.sleeves + 1 },
            ].map((opt) => (
              <button
                key={opt.label}
                onClick={() => setSleeves(opt.value)}
                type="button"
                className={`cursor-pointer rounded border text-[10px] font-semibold py-0.5 transition hover:bg-violet-50 dark:hover:bg-violet-950/30
                  ${state.sleeves === opt.value
                    ? "border-violet-400 dark:border-violet-600 bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400"}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}
