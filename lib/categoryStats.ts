import { PDFType } from "./db";
import { getPairSleeves } from "./utils";


export type CategoryStats = {
  title: string;
  fileCount: number;
  pageCount: number;
  printed: number;
  sheets: number;
  sleeves: number;
  pdfs: PDFType[];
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
          sleeves: 0,
          pdfs: [],
        };
      }

      const cat = acc[pdf.folder];

      const printedPages = pdf.ignored
        ? 0
        : pdf.pagesState.filter((p) => p.status === "printed").length;

      const nonIgnoredPages = pdf.pagesState.filter((p) => p.status !== "skipped").length;

      const effectivePages = nonIgnoredPages;

      const sheets = pdf.doubleSided
        ? Math.ceil(nonIgnoredPages / 2)
        : nonIgnoredPages;

      const sleeves = pdf.ignored ? 0 : getPairSleeves(pdf.pagesState, pdf.doubleSided);

      cat.fileCount += 1;
      cat.pageCount += effectivePages;
      cat.printed += printedPages;
      cat.sheets += sheets;
      cat.sleeves += sleeves;
      cat.pdfs.push(pdf);

      return acc;
    }, {})
  );
}

export function getCategories(pdfs: PDFType[]): string[] {
  return [...new Set(pdfs.map((p) => p.folder))];
}