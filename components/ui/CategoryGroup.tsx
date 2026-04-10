"use client";

import { ChevronDown, ChevronRight, Folder, Sheet, Package } from "lucide-react";
import { useMemo, useState } from "react";
import PDFFileCard from "./PDFFileCard";
import { PDFType } from "@/lib/db";
import { getCategoryBgColor } from "@/lib/utils";

type Props = {
  title: string;
  fileCount: number;
  printed: number;
  pageCount: number;
  sheets: number;
  sleeves: number;
  progress: number;
  pdfs: PDFType[];
};

export default function CategoryGroup({
  title,
  fileCount,
  pageCount,
  printed,
  sheets,
  sleeves,
  progress,
  pdfs,
}: Props) {
  const [open, setOpen] = useState(false);

  const originalSheets = useMemo(() => {
    return pdfs.reduce((acc, pdf) => {
      return acc + (pdf.doubleSided ? Math.ceil(pdf.pages / 2) : pdf.pages);
    }, 0);
  }, [pdfs]);

  const sheetsDone = useMemo(() => {
    return pdfs.reduce((acc, pdf) => {
      const printedNonIgnored = pdf.pagesState.filter((page) => page.status === "printed").length;
      return acc + (pdf.doubleSided ? Math.ceil(printedNonIgnored / 2) : printedNonIgnored);
    }, 0);
  }, [pdfs]);

  const completedFilesCount = useMemo(() => {
    return pdfs.filter((pdf) => {
      if (pdf.ignored) return false;
      return pdf.pagesState.every((page) => page.status === "skipped" || page.status === "printed");
    }).length;
  }, [pdfs]);

  const bgColor = useMemo(() => {
    return getCategoryBgColor(progress);
  }, [progress]);

  return (
    <div>
      <div 
            onClick={() => setOpen(!open)} className={`cursor-pointer rounded-xl border p-4 ${bgColor} border-indigo-200 shadow-sm hover:shadow-md hover:from-indigo-100/30 hover:to-blue-100/30 transition-shadow space-y-4`}>
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <button
            className="flex items-center gap-3 flex-1 text-left hover:opacity-80 transition-opacity"
          >
            {/* Expand icon */}
            <div className="p-2 bg-indigo-600 rounded-lg">
              {open ? (
                <ChevronDown className="w-5 h-5 text-white" />
              ) : (
                <ChevronRight className="w-5 h-5 text-white" />
              )}
            </div>

            {/* Folder icon */}
            <Folder className="w-6 h-6 text-indigo-600" />

            {/* Text */}
            <div className="flex-1">
              <h3 className="text-xl font-semibold text-gray-900">{title}</h3>

              <div className="flex items-center gap-2 flex-wrap mt-1">
                <span className="text-xs px-2 py-0.5 rounded-md bg-gray-200">
                  {fileCount} files
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-gray-200">
                  {pageCount} pages
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-gray-200 flex items-center gap-1 font-medium">
                  <Sheet size={10}/>
                  {sheetsDone}/{sheets} sheets done ({originalSheets} total)
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-purple-200 text-purple-800 flex items-center gap-1 font-medium">
                  <Package size={10} />
                  {sleeves} sleeves
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-green-200 text-green-800">
                  {completedFilesCount} Completed
                </span>
              </div>
            </div>
          </button>
        </div>



        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Category Progress</span>
            <span className="font-semibold text-gray-900">{progress}%</span>
          </div>

          <div className="w-full bg-indigo-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-indigo-600 h-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
      <div>
        {open && (
          <div className="">
            <div className="flex flex-row">
              <div className="border-l-indigo-200 ml-4 pl-4 border-l-2"></div>
              <div className="space-y-4 flex flex-col w-full mt-4">
                {pdfs.map((pdf) => pdf.file && (
                  <PDFFileCard
                    key={pdf.id}
                    category={title}
                    file={pdf.file}
                    pagesState={pdf.pagesState}
                    name={pdf.name}
                    pdf={pdf}
                    pages={pdf.pages}
                    printed={pdf.pagesState.filter(p => p.status === "printed").length}
                    sheets={pdf.doubleSided ? Math.ceil(pdf.pages / 2) : pdf.pages}
                    thumbnails={pdf.thumbnails}
                  />
                ))}
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
