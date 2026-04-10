import { PageInfo } from "./db";

export function random(max: number) {
  return Math.random() * max;
}

export const PAPER_TYPES = ["normal", "bristol"] as const;

export const PAPER_TYPE_LABELS: Record<typeof PAPER_TYPES[number], string> = {
  normal: "Normal",
  bristol: "Bristol",
};

export const switchItems = [
  { key: "doubleSided", label: "Double Sided" },
  { key: "ignored", label: "Ignore" },
  { key: "allPrinted", label: "All Printed" },
  { key: "gloss", label: "Gloss" },
  { key: "showT", label: "Show Thumbnails" },
] as const;


import { Check, X, Shield, Sparkles, Layers } from "lucide-react";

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
  gloss: {
    label: "Gloss",
    field: "gloss",
    desc: "Glossy coating is applied to the paper",
    icon: Sparkles,
    colors: {
      on: "bg-purple-500 border-purple-500 text-white",
      off: "bg-gray-200 border-gray-300 text-gray-600",
      ring: "focus:ring-purple-400",
      bg: "bg-purple-50 ring ring-purple-100 hover:ring-purple-200 hover:ring-3",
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

export function getPDFCardBgColor(
  ignored: boolean,
  pagesState: PageInfo[],
  printedPagesCount: number
): string {
  if (ignored) return "bg-red-50";
  const allNonSkippedPrinted = pagesState.every((page) => page.status === "skipped" || page.status === "printed");
  if (allNonSkippedPrinted) return "bg-green-50";
  if (printedPagesCount > 0) return "bg-yellow-50";
  return "bg-gray-50";
}

export function getCategoryBgColor(progress: number): string {
  if (progress === 100) return "bg-green-50";
  if (progress > 0) return "bg-yellow-50";
  return "bg-gray-50";
}

export function getPairSleeves(pagesState: PageInfo[], doubleSided: boolean): number {
  if (!doubleSided) {
    return pagesState.reduce((sum, page) => page.status === "skipped" ? sum : sum + page.sleeves, 0);
  }

  return Array.from({ length: Math.ceil(pagesState.length / 2) }).reduce((sum: number, _, sheetIndex: number) => {
    const p1 = pagesState[sheetIndex * 2];
    const p2 = pagesState[sheetIndex * 2 + 1];
    const bothSkipped = p1?.status === "skipped" && (!p2 || p2.status === "skipped");
    return sum + (bothSkipped ? 0 : p1?.sleeves || 0);
  }, 0);
}

export function getPairBgClasses(p1: PageInfo, p2?: PageInfo) {
  const bothPrinted = p1?.status === "printed" && p2?.status === "printed";
  const bothSkipped = p1?.status === "skipped" && (!p2 || p2.status === "skipped");
  const anyPrinted = p1?.status === "printed" || p2?.status === "printed";

  if (bothPrinted) return "border-green-300 bg-green-50";
  if (bothSkipped) return "border-red-300 bg-red-50";
  if (anyPrinted) return "border-yellow-300 bg-yellow-50";
  return "border-gray-200 bg-gray-50";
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
