"use client";

import { PDFType } from "@/lib/db";

type Props = {
  pdfs: PDFType[];
};

export default function DBDashboard({ pdfs }: Props) {
  const totalPDFs = pdfs.length;

  const totalPages = pdfs.reduce((sum, p) => sum + p.pages, 0);

  const totalPrinted = pdfs.reduce(
    (sum, p) =>
      sum + p.pagesState.filter((s) => s.status === "printed").length,
    0
  );

  const totalSheets = pdfs.reduce(
    (sum, p) =>
      sum +
      (p.doubleSided ? Math.ceil(p.pages / 2) : p.pages),
    0
  );

  const categories = [...new Set(pdfs.map((p) => p.folder))];

  const biggestPDF = pdfs.reduce<PDFType | null>((max, p) => {
    if (!max || p.pages > max.pages) return p;
    return max;
  }, null);

  const progress =
    totalPages > 0 ? Math.round((totalPrinted / totalPages) * 100) : 0;

  return (
    <div className="bg-white border rounded-xl p-6 space-y-6 shadow-sm">
      {/* HEADER */}
      <div>
        <h2 className="text-xl font-semibold">Database Overview</h2>
        <p className="text-sm text-gray-500">
          Quick stats about your print system
        </p>
      </div>

      {/* MAIN STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat title="PDFs" value={totalPDFs} />
        <Stat title="Pages" value={totalPages} />
        <Stat title="Sheets" value={totalSheets} />
        <Stat title="Progress" value={`${progress}%`} />
      </div>

      {/* EXTRA INFO */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Categories */}
        <div className="border rounded-lg p-4">
          <p className="text-sm text-gray-500 mb-2">Categories</p>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <span
                key={c}
                className="px-2 py-1 text-xs bg-gray-100 rounded-md"
              >
                {c}
              </span>
            ))}
          </div>
        </div>

        {/* Biggest PDF */}
        <div className="border rounded-lg p-4">
          <p className="text-sm text-gray-500 mb-2">
            Biggest File
          </p>
          {biggestPDF ? (
            <div>
              <p className="font-medium">{biggestPDF.name}</p>
              <p className="text-xs text-gray-500">
                {biggestPDF.pages} pages
              </p>
            </div>
          ) : (
            <p className="text-sm text-gray-400">No data</p>
          )}
        </div>
      </div>

      {/* DEBUG LIST (optional but 🔥 useful) */}
      <div className="border rounded-lg p-4 max-h-48 overflow-auto">
        <p className="text-sm text-gray-500 mb-2">
          Files Preview
        </p>

        <div className="space-y-2 text-xs">
          {pdfs.map((p) => {
            const printed = p.pagesState.filter(
              (s) => s.status === "printed"
            ).length;

            return (
              <div
                key={p.id}
                className="flex justify-between border-b pb-1"
              >
                <span className="truncate">{p.name}</span>
                <span className="text-gray-500">
                  {printed}/{p.pages}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- SMALL STAT ----------
function Stat({
  title,
  value,
}: {
  title: string;
  value: number | string;
}) {
  return (
    <div className="border rounded-lg p-4">
      <p className="text-xs text-gray-500">{title}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}