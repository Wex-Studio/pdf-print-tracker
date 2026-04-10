"use client";

import { useState } from "react";
import { PDFType } from "@/lib/db";

type Props = {
  pdfs: PDFType[];
};

export default function DBTableDashboard({ pdfs }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === pdfs.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(pdfs.map((p) => p.id)));
    }
  }

  return (
    <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
      {/* HEADER */}
      <div className="p-4 border-b flex justify-between items-center">
        <div>
          <h2 className="font-semibold text-lg">PDF Database</h2>
          <p className="text-xs text-gray-500">
            {pdfs.length} files • {selected.size} selected
          </p>
        </div>

        <button
          onClick={toggleAll}
          className="text-sm px-3 py-1 border rounded-md hover:bg-gray-100"
        >
          {selected.size === pdfs.length ? "Unselect All" : "Select All"}
        </button>
      </div>

      {/* TABLE */}
      <div className="overflow-auto max-h-[500px]">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 sticky top-0">
            <tr className="text-left">
              <th className="p-2 w-10"></th>
              <th className="p-2">Name</th>
              <th className="p-2">Category</th>
              <th className="p-2">Pages</th>
              <th className="p-2">Printed</th>
              <th className="p-2">Sheets</th>
              <th className="p-2">Paper</th>
              <th className="p-2">Double</th>
              <th className="p-2">Ignored</th>
              <th className="p-2">Created</th>
            </tr>
          </thead>

          <tbody>
            {pdfs.map((pdf) => {
              const printed = pdf.pagesState.filter(
                (p) => p.status === "printed"
              ).length;

              const sheets = pdf.doubleSided
                ? Math.ceil(pdf.pages / 2)
                : pdf.pages;

              const isSelected = selected.has(pdf.id);

              return (
                <tr
                  key={pdf.id}
                  className={`border-t cursor-pointer transition ${
                    isSelected ? "bg-blue-50" : "hover:bg-gray-50"
                  }`}
                  onClick={() => toggleSelect(pdf.id)}
                >
                  {/* CHECKBOX */}
                  <td className="p-2">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(pdf.id)}
                    />
                  </td>

                  {/* NAME */}
                  <td className="p-2 font-medium truncate max-w-[180px]">
                    {pdf.name}
                  </td>

                  {/* CATEGORY */}
                  <td className="p-2">{pdf.folder}</td>

                  {/* PAGES */}
                  <td className="p-2">{pdf.pages}</td>

                  {/* PRINTED */}
                  <td className="p-2">
                    <span className="text-green-600 font-medium">
                      {printed}
                    </span>
                    <span className="text-gray-400">
                      /{pdf.pages}
                    </span>
                  </td>

                  {/* SHEETS */}
                  <td className="p-2">{sheets}</td>

                  {/* PAPER */}
                  <td className="p-2 capitalize">
                    {pdf.paperType}
                  </td>

                  {/* DOUBLE */}
                  <td className="p-2">
                    {pdf.doubleSided ? "Yes" : "No"}
                  </td>

                  {/* IGNORED */}
                  <td className="p-2">
                    {pdf.ignored ? "Yes" : "No"}
                  </td>

                  {/* CREATED */}
                  <td className="p-2 text-xs text-gray-500">
                    {new Date(pdf.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* FOOTER */}
      <div className="p-3 border-t text-xs text-gray-500">
        Tip: Click rows to select • Shift-select can be added later
      </div>
    </div>
  );
}