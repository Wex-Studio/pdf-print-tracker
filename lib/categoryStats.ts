import { PDFType } from "./db";
import { getPairSleeves, getTotalSheets, getPrintedSheets, getPendingSheets, getEffectiveSleeves } from "./utils";
import { PAPER_TYPES } from "./utils";

export type CategoryStats = {
  title: string;
  fileCount: number;
  pageCount: number;
  printed: number;
  sheets: number;
  sheetsLeft: number;
  sleeves: number;
  pdfs: PDFType[];
};

export type MaterialsByType = {
  total: number;
  done: number;
  left: number;
  glossy: number;
  laminated: number;
};

export function buildCategoryStats(pdfs: PDFType[]): CategoryStats[] {
  return Object.values(
    pdfs.reduce<Record<string, CategoryStats>>((acc, pdf) => {
      if (!acc[pdf.folder]) {
        acc[pdf.folder] = {
          title: pdf.folder,
          fileCount: 0,
          pageCount: 0,
          printed: 0,
          sheets: 0,
          sheetsLeft: 0,
          sleeves: 0,
          pdfs: [],
        };
      }

      const cat = acc[pdf.folder];
      const copies = pdf.copies ?? 1;

      const printedPages = pdf.ignored
        ? 0
        : pdf.pagesState.filter((p) => p.status === "printed").length * copies;

      const nonSkippedPages = pdf.pagesState.filter((p) => p.status !== "skipped").length * copies;

      const sheets = getTotalSheets(pdf);
      const sheetsLeft = pdf.ignored ? 0 : getPendingSheets(pdf);
      const sleeves = pdf.ignored ? 0 : getEffectiveSleeves(pdf);

      cat.fileCount += 1;
      cat.pageCount += nonSkippedPages;
      cat.printed += printedPages;
      cat.sheets += sheets;
      cat.sheetsLeft += sheetsLeft;
      cat.sleeves += sleeves;
      cat.pdfs.push(pdf);

      return acc;
    }, {}),
  );
}

export function buildMaterialsByPaperType(pdfs: PDFType[]): Record<string, MaterialsByType> {
  const result: Record<string, MaterialsByType> = {};
  PAPER_TYPES.forEach((type) => {
    result[type] = { total: 0, done: 0, left: 0, glossy: 0, laminated: 0 };
  });

  pdfs.forEach((pdf) => {
    if (pdf.ignored) return;
    const type = PAPER_TYPES.includes(pdf.paperType as any) ? pdf.paperType : PAPER_TYPES[0];
    if (!result[type]) result[type] = { total: 0, done: 0, left: 0, glossy: 0, laminated: 0 };

    const total = getTotalSheets(pdf);
    const done = getPrintedSheets(pdf);
    const left = getPendingSheets(pdf);

    result[type].total += total;
    result[type].done += done;
    result[type].left += left;
    if (pdf.gloss) result[type].glossy += total;
    if (pdf.laminated) result[type].laminated += total;
  });

  return result;
}

export function getCategories(pdfs: PDFType[]): string[] {
  return [...new Set(pdfs.map((p) => p.folder))];
}
