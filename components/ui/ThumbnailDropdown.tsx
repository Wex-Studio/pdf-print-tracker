"use client";

import { ChevronDown, FileText } from "lucide-react";
import { useState } from "react";
import PageButton from "./PageButton";
import { usePDFStore } from "@/lib/store/pdfStore";
import { getPairBgClasses, getPairStatusLabel } from "@/lib/utils";
import { PageInfo } from "@/lib/db";
type ThumbnailDropdownProps = {
  name?: string;
  pages: number;
  file: Blob;
  pagesState: PageInfo[];
  thumbnails?: Blob[]; // base64 images later
  showT?: boolean;
  doubleSided?: boolean;
};
export default function ThumbnailDropdown({
  name,
  pages,
  file,
  pagesState,
  thumbnails = [],
  showT,
  doubleSided = false,
}: ThumbnailDropdownProps) {

  const [open, setOpen] = useState(false);
  const updatePageSleeves = usePDFStore((s) => s.updatePageSleeves);

  const applySleevesToSheet = (sheetIndex: number, count: number) => {
    const page1Index = sheetIndex * 2;
    const page2Index = page1Index + 1;

    updatePageSleeves(name || "unknown-pdf", page1Index, count);
    if (page2Index < pages) {
      updatePageSleeves(name || "unknown-pdf", page2Index, count);
    }
  };

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex justify-between items-center py-2 hover:bg-gray-100 px-2 rounded-md transition cursor-pointer"
      >
        <span className="flex items-center gap-2 text-sm">
          <FileText className="size-4" />
          View Page Thumbnails
        </span>
        <ChevronDown
          className={`size-4 opacity-70 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="mt-3 space-y-3">

          {/* LEGEND */}
          <div className="flex gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 bg-gray-300 rounded" /> Pending
            </span>
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 bg-green-500 rounded" /> Printed
            </span>
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 bg-red-400 rounded" /> Skipped
            </span>
            <span className="text-gray-500">• Left click: Toggle Print • Right click: Toggle Skip</span>
          </div>

          {/* GRID */}
          {doubleSided ? (
            <div className="grid grid-cols-4 gap-4">
              {Array.from({ length: Math.ceil(pages / 2) }).map((_, pairIndex) => {
                const page1Index = pairIndex * 2;
                const page2Index = page1Index + 1;
                const hasPage2 = page2Index < pages;

                return (
                  <div key={pairIndex} className={`col-span-2 p-3 border-2 rounded-lg ${getPairBgClasses(pagesState[page1Index], pagesState[page2Index])}`}>
                    <div className="flex items-center justify-between mb-3 text-xs font-medium">
                      <span>Sheet {pairIndex + 1}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-700">{getPairStatusLabel(pagesState[page1Index], pagesState[page2Index])}</span>
                        <span className="text-blue-600">Sleeves: {pagesState[page1Index]?.sleeves || 0}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <PageButton
                        name={name}
                        pdfId={name || "unknown-pdf"}
                        key={page1Index}
                        page={page1Index + 1}
                        state={pagesState[page1Index]}
                        file={file}
                        thumbnail={thumbnails[page1Index]}
                        showT={showT}
                        doubleSided={doubleSided}
                        pagesState={pagesState}
                      />
                      {hasPage2 ? (
                        <PageButton
                          name={name}
                          pdfId={name || "unknown-pdf"}
                          key={page2Index}
                          page={page2Index + 1}
                          state={pagesState[page2Index]}
                          file={file}
                          thumbnail={thumbnails[page2Index]}
                          showT={showT}
                          doubleSided={doubleSided}
                          pagesState={pagesState}
                        />
                      ) : (
                        <div className="rounded-lg border border-dashed border-blue-200 bg-white" />
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-5 gap-2">
                      {[
                        { label: "-", action: () => applySleevesToSheet(pairIndex, Math.max(0, pagesState[page1Index]?.sleeves - 1)) },
                        { label: "0", action: () => applySleevesToSheet(pairIndex, 0) },
                        { label: "1", action: () => applySleevesToSheet(pairIndex, 1) },
                        { label: "9", action: () => applySleevesToSheet(pairIndex, 9) },
                        { label: "+", action: () => applySleevesToSheet(pairIndex, (pagesState[page1Index]?.sleeves || 0) + 1) },
                      ].map((button) => (
                        <button
                          key={button.label}
                          onClick={button.action}
                          className="cursor-pointer rounded-full border border-blue-200 bg-white px-2 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                          type="button"
                        >
                          {button.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap space-x-4 space-y-4">
              {Array.from({ length: pages }).map((_, i) => (
                <PageButton
                  name={name}
                  pdfId={name || "unknown-pdf"}
                  key={i}
                  page={i + 1}
                  state={pagesState[i]}
                  file={file}
                  thumbnail={thumbnails[i]}
                  showT={showT}
                  doubleSided={doubleSided}
                  pagesState={pagesState}
                />
              ))}
            </div>
          )}

        </div>
      )}
    </div>
  );
}
