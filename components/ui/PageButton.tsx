"use client";

import { PageInfo } from "@/lib/db";
import { usePDFStore } from "@/lib/store/pdfStore";
import { Check, Eye, X, Package } from "lucide-react";
import { useEffect, useState } from "react";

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
  file,
  pdfId,
  thumbnail,
    showT,
  doubleSided = false,
  pagesState = [],
}: PageButtonProps) {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  
  const updatePageState = usePDFStore((s) => s.updatePageStateByName);
  const updatePageSleeves = usePDFStore((s) => s.updatePageSleeves);

    const changeState = async (newState: "pending" | "printed" | "skipped") => {
        console.log("Changing state of PDF:", pdfId, "Page:", page-1, "to", newState);
        await updatePageState(pdfId, page - 1, newState);
    };

    const togglePrinted = () => {
        const newState = state.status === "printed" ? "pending" : "printed";
        changeState(newState);
    };

    const toggleSkipped = () => {
        const newState = state.status === "skipped" ? "pending" : "skipped";
        changeState(newState);
    };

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

    return () => {
      URL.revokeObjectURL(url); // 🧹 cleanup
    };
  }, [thumbnail]);

    const ACTIONS = {
    printed: {
        base: "border-green-200 bg-green-50 text-green-600 hover:bg-green-100",
        active: "border-green-500 bg-green-200 text-green-800",
        icon: Check,
        action: () => changeState("printed"),
        title: "Toggle Printed",
    },
    preview: {
        base: "border-purple-200 bg-purple-50 text-purple-600 hover:bg-purple-100",
        active: "border-purple-500 bg-purple-200 text-purple-800",
        icon: Package,
        action: () => {
          const newSleeves = prompt(`Set sleeve count for page ${page}:`, state.sleeves.toString());
          if (newSleeves !== null) {
            const count = parseInt(newSleeves) || 0;

            if (doubleSided) {
              // For double-sided, update both pages in the pair
              const pairStart = Math.floor((page - 1) / 2) * 2;
              updatePageSleeves(pdfId, pairStart, count);
              updatePageSleeves(pdfId, pairStart + 1, count);
            } else {
              // For single-sided, just update this page
              updatePageSleeves(pdfId, page - 1, count);
            }
          }
        },
        title: "Set Sleeve Count",
    },
    skipped: {
        base: "border-orange-200 bg-orange-50 text-orange-600 hover:bg-orange-100",
        active: "border-orange-500 bg-orange-200 text-orange-800",
        icon: X,
        action: () => changeState("skipped"),
        title: "Toggle Skipped",
    },
    } as const;


  const stateStyles = {
    pending: "bg-white border-gray-300 hover:border-blue-400",
    printed: "bg-green-100 border-green-500",
    skipped: "bg-orange-100 border-orange-500",
  };

  const stateStylesSmall = {
    pending: "bg-gray-200 text-gray-700",
    printed: "bg-green-600 text-white",
    skipped: "bg-orange-600 text-white",
  };

  return (
    <div className="flex flex-col items-center">
        <button onClick={togglePrinted} onContextMenu={(e) => {e.preventDefault(); toggleSkipped()}}
          className={`relative border-2 w-35 aspect-8.5/11 transition-all text-gray-700 shadow-sm cursor-pointer hover:scale-105 hover:shadow-md
            rounded-lg  ${stateStyles[state.status]}`}
        >
          {/* 🖼️ THUMBNAIL */}
          {thumbUrl && showT ? (
            <img
              src={thumbUrl}
              alt={`Page ${page}`}
              className="absolute inset-0 w-full h-full object-cover p-2"
            />
          ) : (
            <div className="absolute inset-2 flex flex-col gap-1">
              <div className="h-1 rounded w-3/4 bg-gray-300"></div>
              <div className="h-1 rounded w-full bg-gray-300"></div>
              <div className="h-1 rounded w-5/6 bg-gray-300"></div>
              <div className="h-1 rounded w-2/3 bg-gray-300"></div>
            </div>
          )}
          <div
            className={`absolute right-1 bottom-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${stateStylesSmall[state.status]}`}
          >
            {page}
          </div>
          {state.sleeves > 0 && (
            <div className="absolute right-1 top-1 bg-purple-600 text-white text-md font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
              <Package size={10} />
              {state.sleeves}
            </div>
          )}
          {state.status == "printed" && (
            <Check
              size={16}
              color="white"
              className="absolute top-1 left-1 bg-green-600 rounded-full p-0.5 z-10"
            />
          )}
          {state.status == "skipped" && (
            <div className="absolute items-center justify-center flex inset-0">
              <X
                size={18}
                color="white"
                strokeWidth={4}
                className=" p-0.5 z-10 bg-orange-600 rounded-full"
              />
            </div>
          )}
        </button>
        <div className="grid grid-cols-3 gap-3 mt-2">
            {Object.entries(ACTIONS).map(([key, config]) => {
                const Icon = config.icon;

                const isActive =
                (key === "printed" && state.status === "printed") ||
                (key === "skipped" && state.status === "skipped");

                return (
                <button
                    key={key}
                    onClick={config.action}
                    title={config.title}
                    className={`
                    flex items-center justify-center p-1.5 rounded border transition cursor-pointer
                    hover:scale-115
                    ${isActive ? config.active : config.base}
                    `}
                >
                    <Icon className="size-5" />
                </button>
                );
            })}
            </div>
            {!doubleSided && (
              <div className="mt-2 grid grid-cols-5 gap-2">
                {[
                  { label: "-", value: Math.max(0, state.sleeves - 1) },
                  { label: "0", value: 0 },
                  { label: "1", value: 1 },
                  { label: "9", value: 9 },
                  { label: "+", value: state.sleeves + 1 },
                ].map((option) => (
                  <button
                    key={option.label}
                    onClick={() => setSleeves(option.value)}
                    title={`Set sleeves to ${option.value}`}
                    type="button"
                    className={`cursor-pointer rounded-full border border-blue-200 bg-white px-2 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 ${
                      state.sleeves === option.value ? "bg-blue-100 border-blue-400" : ""
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
        </div>
  );
}
