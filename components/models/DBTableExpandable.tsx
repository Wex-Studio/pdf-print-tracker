"use client";

import { useState } from "react";
import { PDFType } from "@/lib/db";
import React from "react";

type Props = {
  pdfs: PDFType[];
};

export default function DBTableExpandable({ pdfs }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [openHeader, setOpenHeader] = useState(false);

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
    <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
      {/* 🔥 STICKY HEADER */}
      <div className="sticky top-0 z-10 bg-white border-b">
        <div className="p-4 flex justify-between items-center">
          <div>
            <h2 className="font-semibold text-lg">PDF Inspector</h2>
            <p className="text-xs text-gray-500">
              {pdfs.length} files • {selected.size} selected
            </p>
          </div>

          <button
            onClick={() => setOpenHeader((p) => !p)}
            className="text-xs px-3 py-1 border rounded hover:bg-gray-100"
          >
            {openHeader ? "Hide Stats" : "Show Stats"}
          </button>
        </div>

        {/* 🔽 EXPANDABLE DASHBOARD */}
        {openHeader && (
          <div className="grid grid-cols-3 gap-3 px-4 pb-4">
            <StatCard label="Total Pages" value={totalPages} />
            <StatCard
              label="Printed"
              value={`${totalPrinted}/${totalPages}`}
              color="green"
            />
            <StatCard label="Selected" value={selected.size} color="blue" />
          </div>
        )}
      </div>

      {/* TABLE */}
      <div className="overflow-auto max-h-[600px]">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 sticky top-0">
            <tr>
              <th className="p-2 w-8"></th>
              <th className="p-2 text-left">Name</th>
              <th className="p-2">Category</th>
              <th className="p-2">Pages</th>
              <th className="p-2">Progress</th>
              <th className="p-2"></th>
            </tr>
          </thead>

          <tbody>
            {pdfs.map((pdf) => {
              const printed = pdf.pagesState.filter(
                (p) => p.status === "printed",
              ).length;

              const isSelected = selected.has(pdf.id);
              const isExpanded = expanded.has(pdf.id);

              return (
                <React.Fragment key={pdf.id}>
                  {/* MAIN ROW */}
                  <tr
                    className={`border-t cursor-pointer ${
                      isSelected ? "bg-blue-50" : "hover:bg-gray-50"
                    }`}
                  >
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(pdf.id)}
                      />
                    </td>

                    <td
                      className="p-2 font-medium"
                      onClick={() => toggleExpand(pdf.id)}
                    >
                      {pdf.name}
                    </td>

                    <td className="p-2">{pdf.folder}</td>

                    <td className="p-2">{pdf.pages}</td>

                    <td className="p-2 text-green-600">
                      {printed}/{pdf.pages}
                    </td>

                    <td className="p-2">
                      <button
                        onClick={() => toggleExpand(pdf.id)}
                        className="text-xs px-2 py-1 border rounded"
                      >
                        {isExpanded ? "Hide" : "Show"}
                      </button>
                    </td>
                  </tr>

                  {/* EXPANDED ROW */}
                  {isExpanded && (
                    <tr className="bg-gray-50">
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
    </div>
  );
}

/* =========================
   EXPANDED CONTENT
========================= */
function ExpandedContent({ pdf }: { pdf: PDFType }) {
  const printed = pdf.pagesState.filter((p) => p.status === "printed").length;
  const skipped = pdf.pagesState.filter((p) => p.status === "skipped").length;
  const pending = pdf.pagesState.filter((p) => p.status === "pending").length;

  return (
    <div className="space-y-6">
      {/* DETAILS */}
      <div>
        <p className="text-xs text-gray-500 mb-2">Details</p>
        <div className="grid md:grid-cols-4 gap-4 text-sm">
          <Info label="Paper" value={pdf.paperType} />
          <Info label="Double" value={pdf.doubleSided ? "Yes" : "No"} />
          <Info label="Ignored" value={pdf.ignored ? "Yes" : "No"} />
          <Info
            label="Created"
            value={new Date(pdf.createdAt).toLocaleString()}
          />
        </div>
      </div>

      {/* STATES */}
      <div>
        <p className="text-xs text-gray-500 mb-2">Page States</p>
        <div className="flex gap-2">
          <Badge label="Printed" value={printed} color="green" />
          <Badge label="Skipped" value={skipped} color="orange" />
          <Badge label="Pending" value={pending} color="gray" />
        </div>
      </div>

      {/* THUMBNAILS */}
      <div>
        <p className="text-xs text-gray-500 mb-2">
          Thumbnails ({pdf.thumbnails?.length || 0})
        </p>

        <div className="grid grid-cols-8 gap-2">
          {pdf.thumbnails?.map((blob, i) => {
            const url = URL.createObjectURL(blob);

            return (
              <img
                key={i}
                src={url}
                className="w-full aspect-[8.5/11] object-cover border rounded hover:scale-105 transition"
              />
            );
          })}
        </div>
      </div>

      {/* RAW */}
      <details className="text-xs">
        <summary className="cursor-pointer text-gray-500">
          View Raw JSON
        </summary>
        <pre className="bg-black text-green-400 p-3 rounded mt-2 overflow-auto">
          {JSON.stringify(pdf, null, 2)}
        </pre>
      </details>
    </div>
  );
}

/* =========================
   SMALL COMPONENTS
========================= */

function Info({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <p className="text-gray-500 text-xs">{label}</p>
      <p className="font-medium break-all">{value}</p>
    </div>
  );
}

function Badge({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: "green" | "orange" | "gray";
}) {
  const styles = {
    green: "bg-green-100 text-green-700",
    orange: "bg-orange-100 text-orange-700",
    gray: "bg-gray-200 text-gray-700",
  };

  return (
    <span className={`px-2 py-1 rounded text-xs ${styles[color]}`}>
      {label}: {value}
    </span>
  );
}

function StatCard({
  label,
  value,
  color = "gray",
}: {
  label: string;
  value: any;
  color?: "gray" | "green" | "blue";
}) {
  const styles = {
    gray: "bg-gray-100 text-gray-700",
    green: "bg-green-100 text-green-700",
    blue: "bg-blue-100 text-blue-700",
  };

  return (
    <div className={`p-3 rounded-lg text-sm ${styles[color]}`}>
      <p className="text-xs opacity-70">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}
