import { create } from "zustand";
import {
  PDFType,
  PageState,
  getAllPDFs,
  addPDF,
  updatePDF,
  deletePDF,
} from "@/lib/db";

type ToggleKeys =
  | "doubleSided"
  | "ignored"
  | "allPrinted"
  | "showT"
  | "gloss"
  | "sleeved";

type Toggles = Record<ToggleKeys, boolean>;

type Store = {
  pdfs: PDFType[];
  loading: boolean;

  // INIT
  loadPDFs: () => Promise<void>;

  // CRUD
  addNewPDF: (pdf: PDFType) => Promise<void>;
  removePDF: (id: string) => Promise<void>;

  // PAGE STATE
  updatePageStateByName: (
    pdfId: string,
    pageIndex: number,
    state: PageState,
  ) => Promise<void>;

  updatePageSleeves: (
    pdfId: string,
    pageIndex: number,
    sleeves: number,
  ) => Promise<void>;

  // CATEGORY UPDATE
  updateCategory: (pdfId: string, newCategory: string) => Promise<void>;

  // Toggles
  toggles: Toggles;

  setToggle: (key: ToggleKeys, value?: boolean) => void;
  resetToggles: () => void;

  // Generic PDF field update
  updatePDFField: (
    pdfId: string,
    field: keyof PDFType,
    value: any,
  ) => Promise<void>;
};
type CategoryStats = {
  title: string;
  fileCount: number;
  pageCount: number;
  printed: number;
  sheets: number;
  pdfs: PDFType[];
};

export const usePDFStore = create<Store>((set, get) => ({
  pdfs: [],
  loading: false,

  // ---------- LOAD ----------
  loadPDFs: async () => {
    set({ loading: true });
    const data = await getAllPDFs();
    set({ pdfs: data, loading: false });
  },

  // ---------- ADD ----------
  addNewPDF: async (pdf) => {
    await addPDF(pdf);

    set((state) => ({
      pdfs: [...state.pdfs, pdf],
    }));
  },

  // ---------- DELETE ----------
  removePDF: async (id) => {
    await deletePDF(id);

    set((state) => ({
      pdfs: state.pdfs.filter((p) => p.id !== id),
    }));
  },

  // ---------- UPDATE PAGE ----------
  async updatePageStateByName(name: string, pageIndex: number, newState) {
    set((state) => {
      const updated = state.pdfs.map((pdf) => {
        if (pdf.name !== name) return pdf;

        const pagesState = [...pdf.pagesState];
        pagesState[pageIndex] = {
          ...pagesState[pageIndex],
          status: pagesState[pageIndex].status === newState ? "pending" : newState,
        };

        const updatedPDF = { ...pdf, pagesState };

        // 🔥 VERY IMPORTANT: persist to DB
        updatePDF(updatedPDF);

        return updatedPDF;
      });

      return { pdfs: updated };
    });
  },

  // ---------- UPDATE PAGE SLEEVES ----------
  async updatePageSleeves(pdfId: string, pageIndex: number, sleeves: number) {
    set((state) => {
      const updated = state.pdfs.map((pdf) => {
        if (pdf.name !== pdfId) return pdf;

        const pagesState = [...pdf.pagesState];
        pagesState[pageIndex] = {
          ...pagesState[pageIndex],
          sleeves: sleeves,
        };

        const updatedPDF = { ...pdf, pagesState };

        // 🔥 VERY IMPORTANT: persist to DB
        updatePDF(updatedPDF);

        return updatedPDF;
      });

      return { pdfs: updated };
    });
  },

  // ---------- UPDATE CATEGORY ----------
  async updateCategory(pdfId: string, newCategory: string) {
    set((state) => {
      const updated = state.pdfs.map((pdf) => {
        if (pdf.name !== pdfId) return pdf;

        const updatedPDF = { ...pdf, folder: newCategory };

        // 🔥 persist to IndexedDB
        updatePDF(updatedPDF);

        return updatedPDF;
      });

      return { pdfs: updated };
    });
  },
  // TOGGLES
  toggles: {
    doubleSided: false,
    ignored: false,
    allPrinted: false,
    showT: true,
    gloss: false,
    sleeved: false,
  },

  setToggle: (key, value) => {
    set((state) => ({
      toggles: {
        ...state.toggles,
        [key]: value !== undefined ? value : !state.toggles[key], // toggle if no value passed
      },
    }));
  },

  resetToggles: () => {
    set({
      toggles: {
        doubleSided: false,
        ignored: false,
        allPrinted: false,
        showT: true,
        gloss: false,
        sleeved: false,
      },
    });
  },
  // ---------- UPDATE GENERIC FIELD ----------
  async updatePDFField(pdfId, field, value) {
    set((state) => {
      const updated = state.pdfs.map((pdf) => {
        if (pdf.id !== pdfId) return pdf;

        const updatedPDF = {
          ...pdf,
          [field]: value,
        };

        // 🔥 persist to IndexedDB
        updatePDF(updatedPDF);

        return updatedPDF;
      });

      return { pdfs: updated };
    });
  },
}));
