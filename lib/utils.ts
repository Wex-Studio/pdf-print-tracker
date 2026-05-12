import { PageInfo, PDFType } from "./db";
import { Check, X, Layers, Layers2 } from "lucide-react";

export function random(max: number) {
  return Math.random() * max;
}

export const PAPER_TYPES = ["normal", "bristol"] as const;

export const PAPER_TYPE_LABELS: Record<typeof PAPER_TYPES[number], string> = {
  normal: "Normal",
  bristol: "Bristol",
};

export const COLOR_MODE_LABELS: Record<string, string> = {
  color: "Color",
  bw: "B&W",
  grayscale: "Grayscale",
};

export const PRIORITY_LABELS: Record<string, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
};

export const switchItems = [
  { key: "doubleSided", label: "Double Sided" },
  { key: "ignored", label: "Ignore" },
  { key: "allPrinted", label: "All Printed" },
  { key: "gloss", label: "Gloss" },
  { key: "showT", label: "Show Thumbnails" },
] as const;

export const TOGGLE_CONFIG = {
  doubleSided: {
    label: "Double Sided",
    field: "doubleSided",
    desc: "Print on both sides of the paper",
    icon: Layers,
    colors: {
      on: "bg-blue-500 border-blue-500 text-white",
      off: "bg-gray-200 border-gray-300 text-gray-600",
      ring: "focus:ring-blue-400",
      bg: "bg-blue-50 ring ring-blue-100 hover:ring-blue-200 hover:ring-3",
    },
  },
  laminated: {
    label: "Laminated",
    field: "laminated",
    desc: "Cold or hot lamination applied after printing",
    icon: Layers2,
    colors: {
      on: "bg-cyan-500 border-cyan-500 text-white",
      off: "bg-gray-200 border-gray-300 text-gray-600",
      ring: "focus:ring-cyan-400",
      bg: "bg-cyan-50 ring ring-cyan-100 hover:ring-cyan-200 hover:ring-3",
    },
  },
  ignored: {
    label: "Ignore",
    field: "ignored",
    desc: "This file will be ignored in stats and progress",
    icon: X,
    colors: {
      on: "bg-gray-700 border-gray-700 text-white",
      off: "bg-gray-200 border-gray-300 text-gray-600",
      ring: "focus:ring-gray-400",
      bg: "bg-gray-50 ring ring-gray-100 hover:ring-gray-200 hover:ring-3",
    },
  },
  allPrinted: {
    label: "All Printed",
    field: "allPrinted",
    desc: "Mark all pages as printed (except ignored ones)",
    icon: Check,
    colors: {
      on: "bg-green-600 border-green-600 text-white",
      off: "bg-gray-200 border-gray-300 text-gray-600",
      ring: "focus:ring-green-500",
      bg: "bg-green-50 ring ring-green-100 hover:ring-green-200 hover:ring-3",
    },
  },
  showT: {
    label: "Show Thumbnails",
    field: "showT",
    desc: "Show page thumbnails in the interface",
    icon: Check,
    colors: {
      on: "bg-orange-600 border-orange-600 text-white",
      off: "bg-gray-200 border-gray-300 text-gray-600",
      ring: "focus:ring-orange-500",
      bg: "bg-orange-50 ring ring-orange-100 hover:ring-orange-200 hover:ring-3",
    },
  },
} as const;

export type ToggleKey = keyof typeof TOGGLE_CONFIG;

// ---------- SHEET CALCULATIONS ----------

export function getTotalSheets(pdf: PDFType): number {
  const nonSkipped = pdf.pagesState.filter((p) => p.status !== "skipped").length;
  const sheets = pdf.doubleSided ? Math.ceil(nonSkipped / 2) : nonSkipped;
  return sheets * (pdf.copies ?? 1);
}

export function getPrintedSheets(pdf: PDFType): number {
  const printed = pdf.pagesState.filter((p) => p.status === "printed").length;
  const sheets = pdf.doubleSided ? Math.ceil(printed / 2) : printed;
  return sheets * (pdf.copies ?? 1);
}

export function getPendingSheets(pdf: PDFType): number {
  const pending = pdf.pagesState.filter((p) => p.status === "pending").length;
  const sheets = pdf.doubleSided ? Math.ceil(pending / 2) : pending;
  return sheets * (pdf.copies ?? 1);
}

export function getAutoEstimatedTime(pdf: PDFType): number {
  // 0.5 minutes per pending sheet
  if (pdf.estimatedPrintTime > 0) return pdf.estimatedPrintTime;
  return Math.round(getPendingSheets(pdf) * 0.5);
}

// ---------- SLEEVE CALCULATIONS ----------

export function getPairSleeves(pagesState: PageInfo[], doubleSided: boolean): number {
  if (!doubleSided) {
    return pagesState.reduce((sum, page) => (page.status === "skipped" ? sum : sum + page.sleeves), 0);
  }
  return Array.from({ length: Math.ceil(pagesState.length / 2) }).reduce((sum: number, _, sheetIndex: number) => {
    const p1 = pagesState[sheetIndex * 2];
    const p2 = pagesState[sheetIndex * 2 + 1];
    const bothSkipped = p1?.status === "skipped" && (!p2 || p2.status === "skipped");
    return sum + (bothSkipped ? 0 : p1?.sleeves || 0);
  }, 0);
}

export function getEffectiveSleeves(pdf: PDFType): number {
  return getPairSleeves(pdf.pagesState, pdf.doubleSided) * (pdf.copies ?? 1);
}

// ---------- COLOR HELPERS ----------

export function getPDFCardBgColor(
  ignored: boolean,
  pagesState: PageInfo[],
  printedPagesCount: number,
): string {
  if (ignored) return "bg-red-50";
  const allNonSkippedPrinted = pagesState.every(
    (page) => page.status === "skipped" || page.status === "printed",
  );
  if (allNonSkippedPrinted) return "bg-green-50";
  if (printedPagesCount > 0) return "bg-yellow-50";
  return "bg-gray-50";
}

export function getCategoryBgColor(progress: number): string {
  if (progress === 100) return "bg-green-50";
  if (progress > 0) return "bg-yellow-50";
  return "bg-gray-50";
}

export function getPairBgClasses(p1: PageInfo, p2?: PageInfo) {
  const bothPrinted = p1?.status === "printed" && p2?.status === "printed";
  const bothSkipped = p1?.status === "skipped" && (!p2 || p2.status === "skipped");
  const anyPrinted = p1?.status === "printed" || p2?.status === "printed";

  if (bothPrinted) return "border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-950/40";
  if (bothSkipped) return "border-orange-300 dark:border-orange-700 bg-orange-50 dark:bg-orange-950/30";
  if (anyPrinted) return "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/20";
  return "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40";
}

export function getPairStatusLabel(p1: PageInfo, p2?: PageInfo) {
  const bothPrinted = p1?.status === "printed" && p2?.status === "printed";
  const bothSkipped = p1?.status === "skipped" && (!p2 || p2.status === "skipped");
  const anyPrinted = p1?.status === "printed" || p2?.status === "printed";

  if (bothPrinted) return "Printed";
  if (bothSkipped) return "Skipped";
  if (anyPrinted) return "Partial";
  return "Pending";
}

export function getPriorityBadge(priority: string): { label: string; classes: string } {
  if (priority === "high") return { label: "HIGH", classes: "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 border border-red-300 dark:border-red-700" };
  if (priority === "low") return { label: "LOW", classes: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-600" };
  return { label: "", classes: "" };
}

export function getColorModeBadge(colorMode: string): { label: string; classes: string } {
  if (colorMode === "color") return { label: "Color", classes: "bg-gradient-to-r from-red-100 via-green-100 to-blue-100 dark:from-red-900/30 dark:via-green-900/30 dark:to-blue-900/30 text-slate-700 dark:text-slate-300" };
  if (colorMode === "bw") return { label: "B&W", classes: "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300" };
  if (colorMode === "grayscale") return { label: "Grayscale", classes: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400" };
  return { label: "", classes: "" };
}
