"use client";

import { PAPER_TYPES, TOGGLE_CONFIG, ToggleKey, getPDFCardBgColor, getPairSleeves } from "@/lib/utils";
import { FileText, X, Sheet, ArrowLeftRight, Package } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import ThumbnailDropdown from "./ThumbnailDropdown";
import ChangeCategoryModal from "../models/ChangeCategoryModal";
import { getCategories } from "@/lib/categoryStats";
import { usePDFStore } from "@/lib/store/pdfStore";
import NewBadge from "../models/NewBadge";
import { FancyToggle } from "./FancyToggle";
import { PageInfo, PDFType } from "@/lib/db";

type PDFFileCardProps = {
  name: string;
  category: string;
  pages: number;
  printed: number;
  sheets: number;
  file: Blob;
  pagesState: PageInfo[];
  thumbnails?: Blob[]; // base64 images
  className?: string;
  pdf: PDFType;
};

export default function PDFFileCard({
  name,
  category,
  pages,
  printed,
  sheets,
  file,
  pagesState,
  thumbnails,
  pdf,
  className = "",
}: PDFFileCardProps) {
  const [swapOpen, setSwapOpen] = useState(false);
  const [paperType, setPaperType] = useState(pdf.paperType || "Normal");

  useEffect(() => {
    setPaperType(pdf.paperType || "Normal");
  }, [pdf.paperType]);
  
  const pdfs = usePDFStore((s) => s.pdfs);
  const categories = useMemo(() => getCategories(pdfs), [pdfs]);

  const printedPagesCount = useMemo(
    () => pdf.pagesState.filter((page) => page.status === "printed").length,
    [pdf.pagesState],
  );

  const nonIgnoredPagesCount = useMemo(
    () => pdf.pagesState.filter((page) => page.status !== "skipped").length,
    [pdf.pagesState],
  );

  const originalSheets = useMemo(() => {
    return pdf.doubleSided ? Math.ceil(pdf.pages / 2) : pdf.pages;
  }, [pdf.doubleSided, pdf.pages]);

  const sheetsTotal = useMemo(() => {
    return pdf.doubleSided ? Math.ceil(nonIgnoredPagesCount / 2) : nonIgnoredPagesCount;
  }, [pdf.doubleSided, nonIgnoredPagesCount]);

  const sheetsDone = useMemo(() => {
    const printedNonIgnored = pdf.pagesState.filter((page) => page.status === "printed").length;
    return pdf.doubleSided ? Math.ceil(printedNonIgnored / 2) : printedNonIgnored;
  }, [pdf.doubleSided, pdf.pagesState]);

  const sleevesTotal = useMemo(() => {
    if (pdf.ignored) return 0;
    return getPairSleeves(pdf.pagesState, pdf.doubleSided);
  }, [pdf.ignored, pdf.doubleSided, pdf.pagesState]);

  const updateCategory = usePDFStore((s) => s.updateCategory);
  const updatePDFField = usePDFStore((s) => s.updatePDFField);
  const removePDF = usePDFStore((s) => s.removePDF);

  // Sync allPrinted based on pagesState
  useEffect(() => {
    const allNonSkippedPrinted = pdf.pagesState.every((page) => page.status === "skipped" || page.status === "printed");
    if (allNonSkippedPrinted !== pdf.allPrinted) {
      updatePDFField(pdf.id, "allPrinted", allNonSkippedPrinted);
    }
  }, [pdf.pagesState, pdf.allPrinted, pdf.id, updatePDFField]);

  const bgColor = useMemo(() => {
    return getPDFCardBgColor(pdf.ignored, pdf.pagesState, printedPagesCount);
  }, [pdf.ignored, pdf.pagesState, printedPagesCount]);

  async function handleToggle(
    pdfId: string,
    key: keyof PDFType,
    value: boolean
  ) {
    if (key === "allPrinted") {
      if (pdf.ignored && value) {
        return;
      }

      await updatePDFField(pdfId, "allPrinted", value);
      if (value) {
        await updatePDFField(
          pdfId,
          "pagesState",
          Array(pdf.pages).fill({ status: "printed", sleeves: 0 }),
        );
      } else if (!pdf.ignored) {
        await updatePDFField(
          pdfId,
          "pagesState",
          Array(pdf.pages).fill({ status: "pending", sleeves: 0 }),
        );
      }

      return;
    }

    if (key === "ignored") {
      await updatePDFField(pdfId, "ignored", value);

      if (value) {
        await updatePDFField(pdfId, "allPrinted", false);
        await updatePDFField(
          pdfId,
          "pagesState",
          Array(pdf.pages).fill({ status: "skipped", sleeves: 0 }),
        );
      } else {
        const nextState = pdf.allPrinted ? "printed" : "pending";
        await updatePDFField(
          pdfId,
          "pagesState",
          Array(pdf.pages).fill({ status: nextState, sleeves: 0 }),
        );
      }

      return;
    }

    await updatePDFField(pdfId, key, value);
  }

  async function handleRemove() {
    const confirmed = confirm(`Delete ${name}? This cannot be undone.`);
    if (!confirmed) return;

    await removePDF(pdf.id);
  }

  async function moveToCategory(newCategory: string) {
    console.log(`Moving "${name}" from "${category}" to "${newCategory}"`);
    await updateCategory(name, newCategory);
  }


  return (
    <div
      className={`${bgColor} border border-gray-200 rounded-2xl p-5 space-y-4 ${className}`}
    >
      
      {/* HEADER */}
      <div className="flex items-start gap-4">
        {/* ICON */}
        <div className="p-3 rounded-xl bg-blue-100">
          <FileText className="size-6 text-blue-600" />
        </div>

        <div className="flex-1 space-y-3">
          {/* TOP ROW */}
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{name}</h3>

              {/* BADGES */}
              <div className="flex gap-2 flex-wrap mt-1 text-xs">
                <span className="px-2 py-0.5 font-medium rounded-full bg-gray-200 text-gray-700">
                  {pages} pages
                </span>

                <span className="px-2 py-0.5 font-medium rounded-full bg-gray-200 text-gray-700">
                  {printedPagesCount}/{pages} printed
                </span>

                <span className="flex font-medium px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 flex items-center gap-1">
                  <Sheet size={12} />
                  {sheetsDone}/{sheetsTotal} sheets done ({originalSheets} total)
                </span>
                <span className="flex font-medium px-2 py-0.5 rounded-full bg-purple-200 text-purple-800 flex items-center gap-1">
                  <Package size={12} />
                  {sleevesTotal} sleeves
                </span>

                <div className="flex flex-wrap gap-1 mt-2">
                  {Object.entries(TOGGLE_CONFIG).map(([key, cfg]) => {
                    const isOn = Boolean(pdf[key as keyof PDFType]);
                    return (
                      <span
                        key={key}
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          isOn
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {cfg.label}: {isOn ? "On" : "Off"}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* DELETE */}
            <div className="flex flex-row gap-3 justify-center items-center">
              <div className="relative">
                <NewBadge duration={5000}/>
              </div>
              <button
                onClick={() => setSwapOpen(true)}
                className="text-xs px-2 py-1 rounded hover:bg-green-50 cursor-pointer transition-transform hover:scale-105"
              >
              <ArrowLeftRight size={16}/>  
              </button>
<button
                  onClick={handleRemove}
                  className="p-2 rounded-md hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
                  type="button"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

          {/* OPTIONS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-sm pt-2">
            {/* PAPER */}

            <div className="space-y-1">
              <p className="text-gray-600 text-sm font-semibold">Paper Type</p>

              <div className="relative">
                <select
                  value={paperType}
                  onChange={(e) => {
                    setPaperType(e.target.value);
                    updatePDFField(pdf.id, "paperType", e.target.value);
                  }}
                  className="
        w-full appearance-none
        bg-gray-200 hover:bg-gray-300
        border border-gray-300
        rounded-lg
        px-3 pr-10 py-2
        text-sm text-gray-800
        focus:outline-none focus:ring-2 focus:ring-blue-500
        transition
      "
                >
                  {PAPER_TYPES.map((type) => (
                    <option key={type} value={type.toLocaleLowerCase()}>
                      {type}
                    </option>
                  ))}
                </select>

                {/* custom arrow */}
                <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                  <svg
                    className="size-4 text-gray-500"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>
              </div>
            </div>

            {Object.entries(TOGGLE_CONFIG).map(([key, cfg]) => {
              const value = Boolean(pdf[key as keyof PDFType]);
              const disabled = key === "allPrinted" && Boolean(pdf.ignored);

              return (
                <FancyToggle
                  key={key}
                  type={key as ToggleKey}
                  value={value}
                  disabled={disabled}
                  onChange={(v) => handleToggle(pdf.id, key as keyof PDFType, v)}
                />
              );
            })}
          </div>

          {/* DIVIDER */}
          <div className="border-t border-gray-200" />


          <ChangeCategoryModal
            open={swapOpen}
            onClose={() => setSwapOpen(false)}
            categories={categories}
            currentCategory={category}
            fileName={name}
            onConfirm={(newCategory) => {moveToCategory(newCategory)}}
          />

          {/* THUMBNAILS */}
          <ThumbnailDropdown
            name={name}
            pages={pages}
            file={file}
            pagesState={pagesState}
            thumbnails={thumbnails}
            showT={pdf.showT}
            doubleSided={pdf.doubleSided}
          />
        </div>
      </div>
    </div>
  );
}
