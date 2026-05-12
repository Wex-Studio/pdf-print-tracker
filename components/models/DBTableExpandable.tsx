"use client";

import { useState } from "react";
import { PDFType } from "@/lib/db";
import React from "react";
import { ChevronDown, Database } from "lucide-react";

type Props = {
  pdfs: PDFType[];
};

export default function DBTableExpandable({ pdfs }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [openHeader, setOpenHeader] = useState(false);
  const [open, setOpen] = useState(false);

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const totalPages = pdfs.reduce((a, p) => a + p.pages, 0);
  const totalPrinted = pdfs.reduce(
    (a, p) => a + p.pagesState.filter((s) => s.status === "printed").length,
    0,
  );

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
      {/* COLLAPSIBLE TRIGGER */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Database size={15} className="text-slate-400 dark:text-slate-500" />
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">PDF Inspector</span>
          <span className="text-xs text-slate-400 dark:text-slate-500">{pdfs.length} files</span>
        </div>
        <ChevronDown className={`size-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <>
          {/* STATS TOGGLE */}
          <div className="px-4 pb-2 border-t border-slate-100 dark:border-slate-800 pt-2 flex justify-between items-center">
            <span className="text-xs text-slate-400 dark:text-slate-500">{selected.size} selected</span>
            <button
              onClick={() => setOpenHeader((p) => !p)}
              className="text-xs px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-pointer transition"
            >
              {openHeader ? "Hide Stats" : "Show Stats"}
            </button>
          </div>

          {openHeader && (
            <div className="grid grid-cols-3 gap-2 px-4 pb-3">
              <StatChip label="Total Pages" value={totalPages} />
              <StatChip label="Printed" value={`${totalPrinted}/${totalPages}`} color="green" />
              <StatChip label="Selected" value={selected.size} color="blue" />
            </div>
          )}

          {/* TABLE */}
          <div className="overflow-auto max-h-[500px] border-t border-slate-100 dark:border-slate-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0">
                <tr>
                  <th className="p-2 w-8" />
                  <th className="p-2 text-left font-semibold text-slate-600 dark:text-slate-400">Name</th>
                  <th className="p-2 font-semibold text-slate-600 dark:text-slate-400">Category</th>
                  <th className="p-2 font-semibold text-slate-600 dark:text-slate-400">Pages</th>
                  <th className="p-2 font-semibold text-slate-600 dark:text-slate-400">Progress</th>
                  <th className="p-2" />
                </tr>
              </thead>

              <tbody>
                {pdfs.map((pdf) => {
                  const printed = pdf.pagesState.filter((p) => p.status === "printed").length;
                  const isSelected = selected.has(pdf.id);
                  const isExpanded = expanded.has(pdf.id);

                  return (
                    <React.Fragment key={pdf.id}>
                      <tr className={`border-t border-slate-100 dark:border-slate-800 cursor-pointer transition ${isSelected ? "bg-indigo-50 dark:bg-indigo-950/20" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"}`}>
                        <td className="p-2">
                          <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(pdf.id)}
                            className="cursor-pointer accent-indigo-600" />
                        </td>
                        <td className="p-2 font-medium text-slate-900 dark:text-slate-100 max-w-xs truncate" onClick={() => toggleExpand(pdf.id)}>
                          {pdf.name}
                        </td>
                        <td className="p-2 text-center text-slate-600 dark:text-slate-400">{pdf.folder}</td>
                        <td className="p-2 text-center text-slate-600 dark:text-slate-400">{pdf.pages}</td>
                        <td className="p-2 text-center text-green-600 dark:text-green-400 font-medium">
                          {printed}/{pdf.pages}
                        </td>
                        <td className="p-2">
                          <button onClick={() => toggleExpand(pdf.id)}
                            className="text-xs px-2 py-0.5 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-pointer transition">
                            {isExpanded ? "Hide" : "Show"}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50 dark:bg-slate-800/30">
                          <td colSpan={6} className="p-4">
                            <ExpandedContent pdf={pdf} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function ExpandedContent({ pdf }: { pdf: PDFType }) {
  const printed = pdf.pagesState.filter((p) => p.status === "printed").length;
  const skipped = pdf.pagesState.filter((p) => p.status === "skipped").length;
  const pending = pdf.pagesState.filter((p) => p.status === "pending").length;

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-4 gap-3 text-xs">
        <Info label="Paper" value={pdf.paperType} />
        <Info label="Double-sided" value={pdf.doubleSided ? "Yes" : "No"} />
        <Info label="Ignored" value={pdf.ignored ? "Yes" : "No"} />
        <Info label="Created" value={new Date(pdf.createdAt).toLocaleString()} />
      </div>

      <div className="flex gap-2">
        <StatusBadge label="Printed" value={printed} color="green" />
        <StatusBadge label="Skipped" value={skipped} color="orange" />
        <StatusBadge label="Pending" value={pending} color="gray" />
      </div>

      <div>
        <p className="text-xs text-slate-400 dark:text-slate-500 mb-1.5">Thumbnails ({pdf.thumbnails?.length || 0})</p>
        <div className="grid grid-cols-8 gap-1.5">
          {pdf.thumbnails?.map((blob, i) => {
            const url = URL.createObjectURL(blob);
            return (
              <img key={i} src={url} className="w-full aspect-[8.5/11] object-cover border border-slate-200 dark:border-slate-700 rounded hover:scale-105 transition" />
            );
          })}
        </div>
      </div>

      <details className="text-xs">
        <summary className="cursor-pointer text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition">
          View Raw JSON
        </summary>
        <pre className="bg-slate-950 text-green-400 p-3 rounded-lg mt-2 overflow-auto text-[10px] leading-relaxed">
          {JSON.stringify(pdf, null, 2)}
        </pre>
      </details>
    </div>
  );
}

function Info({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <p className="text-slate-400 dark:text-slate-500 text-xs mb-0.5">{label}</p>
      <p className="font-medium text-slate-800 dark:text-slate-200 break-all">{value}</p>
    </div>
  );
}

function StatusBadge({ label, value, color }: { label: string; value: number; color: "green" | "orange" | "gray" }) {
  const styles = {
    green: "bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400",
    orange: "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400",
    gray: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400",
  };
  return (
    <span className={`px-2 py-1 rounded-lg text-xs font-medium ${styles[color]}`}>
      {label}: {value}
    </span>
  );
}

function StatChip({ label, value, color = "gray" }: { label: string; value: any; color?: "gray" | "green" | "blue" }) {
  const styles = {
    gray: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
    green: "bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400",
    blue: "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400",
  };
  return (
    <div className={`p-2.5 rounded-lg text-xs ${styles[color]}`}>
      <p className="opacity-60 text-[10px]">{label}</p>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  );
}
