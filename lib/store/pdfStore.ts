import { create } from "zustand";
import {
  PDFType,
  PageState,
  PageInfo,
  getAllPDFs,
  addPDF,
  updatePDF,
  deletePDF,
  clearDB,
} from "@/lib/db";

type ToggleKeys =
  | "doubleSided"
  | "ignored"
  | "allPrinted"
  | "showT"
  | "gloss"
  | "laminated"
  | "bleed"
  | "sleeved";

type Toggles = Record<ToggleKeys, boolean>;

type UndoEntry = {
  pdfId: string;
  pagesState: PageInfo[];
};

type InspectorPage = {
  pdfId: string;
  pageIndex: number;
};

type Store = {
  pdfs: PDFType[];
  loading: boolean;

  // INIT
  loadPDFs: () => Promise<void>;
  closeProject: () => Promise<void>;

  // CRUD
  addNewPDF: (pdf: PDFType) => Promise<void>;
  removePDF: (id: string) => Promise<void>;

  // PAGE STATE (name-based, backward compat)
  updatePageStateByName: (
    pdfName: string,
    pageIndex: number,
    state: PageState,
  ) => Promise<void>;
  updatePageSleeves: (pdfName: string, pageIndex: number, sleeves: number) => Promise<void>;

  // PAGE STATE (id-based, for inspector)
  updatePageStateById: (pdfId: string, pageIndex: number, state: PageState) => Promise<void>;
  updatePageSleevesById: (pdfId: string, pageIndex: number, sleeves: number) => Promise<void>;
  updatePageNotesById: (pdfId: string, pageIndex: number, notes: string) => Promise<void>;

  // CATEGORY UPDATE
  updateCategory: (pdfName: string, newCategory: string) => Promise<void>;

  // Generic PDF field update
  updatePDFField: (pdfId: string, field: keyof PDFType, value: any) => Promise<void>;

  // SESSION QUEUE (page-level: keys are "${pdfId}:${pageIndex}")
  sessionPageIds: Set<string>;
  addPageToSession: (pdfId: string, pageIndex: number) => void;
  removePageFromSession: (pdfId: string, pageIndex: number) => void;
  addAllPendingToSession: (pdfId: string) => void;
  removeAllFromSession: (pdfId: string) => void;
  clearSession: () => void;
  applySession: () => Promise<void>;

  // UNDO / REDO
  undoStack: UndoEntry[];
  redoStack: UndoEntry[];
  undo: () => void;
  redo: () => void;

  // INSPECTOR
  inspectorPage: InspectorPage | null;
  openInspector: (pdfId: string, pageIndex: number) => void;
  closeInspector: () => void;

  // SEARCH / FILTER
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  statusFilter: "all" | "pending" | "printed" | "skipped";
  setStatusFilter: (f: "all" | "pending" | "printed" | "skipped") => void;

  // BATCH SELECT
  selectedPdfIds: Set<string>;
  toggleSelectPdf: (id: string) => void;
  clearSelection: () => void;
  applyBatchStatus: (status: PageState) => Promise<void>;
  addSelectionToSession: () => void;

  // COLLAPSE ALL
  allCollapsed: boolean;
  setAllCollapsed: (v: boolean) => void;

  // Toggles (default values for new PDF modal)
  toggles: Toggles;
  setToggle: (key: ToggleKeys, value?: boolean) => void;
  resetToggles: () => void;
};

const DEFAULT_TOGGLES: Toggles = {
  doubleSided: false,
  ignored: false,
  allPrinted: false,
  showT: true,
  gloss: false,
  laminated: false,
  bleed: false,
  sleeved: false,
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

  // ---------- CLOSE PROJECT ----------
  closeProject: async () => {
    await clearDB();
    set({
      pdfs: [],
      sessionPageIds: new Set(),
      selectedPdfIds: new Set(),
      undoStack: [],
      redoStack: [],
      searchQuery: "",
      statusFilter: "all",
    });
  },

  // ---------- ADD ----------
  addNewPDF: async (pdf) => {
    await addPDF(pdf);
    set((state) => ({ pdfs: [...state.pdfs, pdf] }));
  },

  // ---------- DELETE ----------
  removePDF: async (id) => {
    await deletePDF(id);
    set((state) => ({
      pdfs: state.pdfs.filter((p) => p.id !== id),
      sessionPageIds: new Set([...state.sessionPageIds].filter((key) => !key.startsWith(id + ":"))),
      selectedPdfIds: new Set([...state.selectedPdfIds].filter((sid) => sid !== id)),
    }));
  },

  // ---------- UPDATE PAGE (name-based, backward compat) ----------
  async updatePageStateByName(pdfName, pageIndex, newState) {
    set((state) => {
      const pdf = state.pdfs.find((p) => p.name === pdfName);
      if (!pdf) return state;

      const prevPagesState = [...pdf.pagesState];
      const undoEntry: UndoEntry = { pdfId: pdf.id, pagesState: prevPagesState };

      const updated = state.pdfs.map((p) => {
        if (p.name !== pdfName) return p;
        const pagesState = [...p.pagesState];
        const toggledState = pagesState[pageIndex].status === newState ? "pending" : newState;
        pagesState[pageIndex] = {
          ...pagesState[pageIndex],
          status: toggledState,
          printedAt: toggledState === "printed" ? Date.now() : null,
        };
        const updatedPDF = { ...p, pagesState };
        updatePDF(updatedPDF);
        return updatedPDF;
      });

      return {
        pdfs: updated,
        undoStack: [...state.undoStack, undoEntry].slice(-20),
        redoStack: [],
      };
    });
  },

  async updatePageSleeves(pdfName, pageIndex, sleeves) {
    set((state) => {
      const updated = state.pdfs.map((pdf) => {
        if (pdf.name !== pdfName) return pdf;
        const pagesState = [...pdf.pagesState];
        pagesState[pageIndex] = { ...pagesState[pageIndex], sleeves };
        const updatedPDF = { ...pdf, pagesState };
        updatePDF(updatedPDF);
        return updatedPDF;
      });
      return { pdfs: updated };
    });
  },

  // ---------- UPDATE PAGE (id-based) ----------
  async updatePageStateById(pdfId, pageIndex, newState) {
    set((state) => {
      const pdf = state.pdfs.find((p) => p.id === pdfId);
      if (!pdf) return state;

      const undoEntry: UndoEntry = { pdfId: pdf.id, pagesState: [...pdf.pagesState] };

      const updated = state.pdfs.map((p) => {
        if (p.id !== pdfId) return p;
        const pagesState = [...p.pagesState];
        const toggledState = pagesState[pageIndex].status === newState ? "pending" : newState;
        pagesState[pageIndex] = {
          ...pagesState[pageIndex],
          status: toggledState,
          printedAt: toggledState === "printed" ? Date.now() : null,
        };
        const updatedPDF = { ...p, pagesState };
        updatePDF(updatedPDF);
        return updatedPDF;
      });

      return {
        pdfs: updated,
        undoStack: [...state.undoStack, undoEntry].slice(-20),
        redoStack: [],
      };
    });
  },

  async updatePageSleevesById(pdfId, pageIndex, sleeves) {
    set((state) => {
      const updated = state.pdfs.map((pdf) => {
        if (pdf.id !== pdfId) return pdf;
        const pagesState = [...pdf.pagesState];
        pagesState[pageIndex] = { ...pagesState[pageIndex], sleeves };
        const updatedPDF = { ...pdf, pagesState };
        updatePDF(updatedPDF);
        return updatedPDF;
      });
      return { pdfs: updated };
    });
  },

  async updatePageNotesById(pdfId, pageIndex, notes) {
    set((state) => {
      const updated = state.pdfs.map((pdf) => {
        if (pdf.id !== pdfId) return pdf;
        const pagesState = [...pdf.pagesState];
        pagesState[pageIndex] = { ...pagesState[pageIndex], notes };
        const updatedPDF = { ...pdf, pagesState };
        updatePDF(updatedPDF);
        return updatedPDF;
      });
      return { pdfs: updated };
    });
  },

  // ---------- UPDATE CATEGORY ----------
  async updateCategory(pdfName, newCategory) {
    set((state) => {
      const updated = state.pdfs.map((pdf) => {
        if (pdf.name !== pdfName) return pdf;
        const updatedPDF = { ...pdf, folder: newCategory };
        updatePDF(updatedPDF);
        return updatedPDF;
      });
      return { pdfs: updated };
    });
  },

  // ---------- UPDATE GENERIC FIELD ----------
  async updatePDFField(pdfId, field, value) {
    set((state) => {
      const updated = state.pdfs.map((pdf) => {
        if (pdf.id !== pdfId) return pdf;
        const updatedPDF = { ...pdf, [field]: value };
        updatePDF(updatedPDF);
        return updatedPDF;
      });
      return { pdfs: updated };
    });
  },

  // ---------- SESSION QUEUE ----------
  sessionPageIds: new Set(),

  addPageToSession(pdfId, pageIndex) {
    set((state) => ({
      sessionPageIds: new Set([...state.sessionPageIds, `${pdfId}:${pageIndex}`]),
    }));
  },

  removePageFromSession(pdfId, pageIndex) {
    set((state) => {
      const next = new Set([...state.sessionPageIds]);
      next.delete(`${pdfId}:${pageIndex}`);
      return { sessionPageIds: next };
    });
  },

  addAllPendingToSession(pdfId) {
    set((state) => {
      const pdf = state.pdfs.find((p) => p.id === pdfId);
      if (!pdf) return state;
      const next = new Set([...state.sessionPageIds]);
      pdf.pagesState.forEach((pg, i) => {
        if (pg.status === "pending") next.add(`${pdfId}:${i}`);
      });
      return { sessionPageIds: next };
    });
  },

  removeAllFromSession(pdfId) {
    set((state) => ({
      sessionPageIds: new Set([...state.sessionPageIds].filter((key) => !key.startsWith(pdfId + ":"))),
    }));
  },

  clearSession() {
    set({ sessionPageIds: new Set() });
  },

  async applySession() {
    const { sessionPageIds } = get();
    const now = Date.now();

    set((state) => {
      const updatedPdfs = state.pdfs.map((pdf) => {
        const pageIndexesToMark = new Set<number>();
        state.sessionPageIds.forEach((key) => {
          if (key.startsWith(pdf.id + ":")) {
            pageIndexesToMark.add(parseInt(key.split(":")[1]));
          }
        });
        if (pageIndexesToMark.size === 0) return pdf;

        const pagesState = pdf.pagesState.map((p, i) =>
          pageIndexesToMark.has(i) && p.status === "pending"
            ? { ...p, status: "printed" as const, printedAt: now }
            : p,
        );
        const allDone = pagesState.every((p) => p.status === "skipped" || p.status === "printed");
        const updatedPDF = { ...pdf, pagesState, allPrinted: allDone };
        updatePDF(updatedPDF);
        return updatedPDF;
      });
      return { pdfs: updatedPdfs, sessionPageIds: new Set() };
    });
  },

  // ---------- UNDO / REDO ----------
  undoStack: [],
  redoStack: [],

  undo() {
    set((state) => {
      if (state.undoStack.length === 0) return state;
      const stack = [...state.undoStack];
      const entry = stack.pop()!;
      const pdf = state.pdfs.find((p) => p.id === entry.pdfId);
      if (!pdf) return { undoStack: stack };

      const redoEntry: UndoEntry = { pdfId: pdf.id, pagesState: [...pdf.pagesState] };
      const updated = state.pdfs.map((p) => {
        if (p.id !== entry.pdfId) return p;
        const updatedPDF = { ...p, pagesState: entry.pagesState };
        updatePDF(updatedPDF);
        return updatedPDF;
      });

      return {
        pdfs: updated,
        undoStack: stack,
        redoStack: [...state.redoStack, redoEntry].slice(-20),
      };
    });
  },

  redo() {
    set((state) => {
      if (state.redoStack.length === 0) return state;
      const stack = [...state.redoStack];
      const entry = stack.pop()!;
      const pdf = state.pdfs.find((p) => p.id === entry.pdfId);
      if (!pdf) return { redoStack: stack };

      const undoEntry: UndoEntry = { pdfId: pdf.id, pagesState: [...pdf.pagesState] };
      const updated = state.pdfs.map((p) => {
        if (p.id !== entry.pdfId) return p;
        const updatedPDF = { ...p, pagesState: entry.pagesState };
        updatePDF(updatedPDF);
        return updatedPDF;
      });

      return {
        pdfs: updated,
        undoStack: [...state.undoStack, undoEntry].slice(-20),
        redoStack: stack,
      };
    });
  },

  // ---------- INSPECTOR ----------
  inspectorPage: null,

  openInspector(pdfId, pageIndex) {
    set({ inspectorPage: { pdfId, pageIndex } });
  },

  closeInspector() {
    set({ inspectorPage: null });
  },

  // ---------- SEARCH / FILTER ----------
  searchQuery: "",
  setSearchQuery: (q) => set({ searchQuery: q }),

  statusFilter: "all",
  setStatusFilter: (f) => set({ statusFilter: f }),

  // ---------- BATCH SELECT ----------
  selectedPdfIds: new Set(),

  toggleSelectPdf(id) {
    set((state) => {
      const next = new Set([...state.selectedPdfIds]);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { selectedPdfIds: next };
    });
  },

  clearSelection() {
    set({ selectedPdfIds: new Set() });
  },

  async applyBatchStatus(status) {
    const { pdfs, selectedPdfIds } = get();
    const now = Date.now();
    set((state) => {
      const updated = state.pdfs.map((pdf) => {
        if (!selectedPdfIds.has(pdf.id)) return pdf;
        const pagesState = pdf.pagesState.map((p) => ({
          ...p,
          status,
          printedAt: status === "printed" ? now : null,
        }));
        const updatedPDF = { ...pdf, pagesState };
        updatePDF(updatedPDF);
        return updatedPDF;
      });
      return { pdfs: updated, selectedPdfIds: new Set() };
    });
  },

  addSelectionToSession() {
    set((state) => {
      const next = new Set([...state.sessionPageIds]);
      for (const pdfId of state.selectedPdfIds) {
        const pdf = state.pdfs.find((p) => p.id === pdfId);
        if (!pdf) continue;
        pdf.pagesState.forEach((pg, i) => {
          if (pg.status === "pending") next.add(`${pdfId}:${i}`);
        });
      }
      return { sessionPageIds: next, selectedPdfIds: new Set() };
    });
  },

  // ---------- COLLAPSE ALL ----------
  allCollapsed: false,
  setAllCollapsed: (v) => set({ allCollapsed: v }),

  // ---------- TOGGLES ----------
  toggles: DEFAULT_TOGGLES,

  setToggle(key, value) {
    set((state) => ({
      toggles: {
        ...state.toggles,
        [key]: value !== undefined ? value : !state.toggles[key],
      },
    }));
  },

  resetToggles() {
    set({ toggles: DEFAULT_TOGGLES });
  },
}));
