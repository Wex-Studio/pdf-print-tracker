const DB_NAME = "pdf-manager";
const DB_VERSION = 1;

export type PageState = "pending" | "printed" | "skipped";

export type PageInfo = {
  status: PageState;
  sleeves: number;
  notes?: string;
  copiesOverride?: number | null;
  printedAt?: number | null;
};

export type ColorMode = "color" | "bw" | "grayscale";
export type Priority = "low" | "normal" | "high";

export type PDFType = {
  id: string;
  name: string;
  folder: string;
  pages: number;
  pagesState: PageInfo[];

  ignored: boolean;
  paperType: string;
  doubleSided: boolean;
  gloss: boolean;
  allPrinted: boolean;
  showT: boolean;
  laminated: boolean;
  bleed: boolean;

  // v2 fields
  copies: number;
  colorMode: ColorMode;
  paperWeight: number;
  priority: Priority;
  notes: string;
  estimatedPrintTime: number; // 0 = auto-calc
  printRound: number;         // which print batch (1, 2, 3…)
  tag: string;                // free-text custom label

  file?: Blob;
  thumbnails?: Blob[];
  createdAt: number;
};

export function normalizePDF(raw: any): PDFType {
  return {
    id: raw.id,
    name: raw.name,
    folder: raw.folder,
    pages: raw.pages,
    pagesState: (raw.pagesState ?? []).map((p: any) => ({
      status: p.status ?? "pending",
      sleeves: p.sleeves ?? 0,
      notes: p.notes ?? "",
      copiesOverride: p.copiesOverride ?? null,
      printedAt: p.printedAt ?? null,
    })),
    ignored: raw.ignored ?? false,
    paperType: raw.paperType ?? "normal",
    doubleSided: raw.doubleSided ?? false,
    gloss: raw.gloss ?? false,
    allPrinted: raw.allPrinted ?? false,
    showT: raw.showT ?? true,
    laminated: !!(raw.laminated || raw.gloss),
    bleed: raw.bleed ?? false,
    copies: raw.copies ?? 1,
    colorMode: raw.colorMode ?? "color",
    paperWeight: raw.paperWeight ?? 80,
    priority: raw.priority ?? "normal",
    notes: raw.notes ?? "",
    estimatedPrintTime: raw.estimatedPrintTime ?? 0,
    printRound: raw.printRound ?? 1,
    tag: raw.tag ?? "",
    file: raw.file,
    thumbnails: raw.thumbnails,
    createdAt: raw.createdAt ?? Date.now(),
  };
}

// ---------- OPEN DB ----------
export function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("pdfs")) {
        db.createObjectStore("pdfs", { keyPath: "id" });
      }

      if (!db.objectStoreNames.contains("thumbnails")) {
        const store = db.createObjectStore("thumbnails", {
          keyPath: "id",
        });
        store.createIndex("fileId", "fileId", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ---------- PDF CRUD ----------

export async function addPDF(pdf: PDFType) {
  const db = await openDB();
  const tx = db.transaction("pdfs", "readwrite");
  const store = tx.objectStore("pdfs");
  store.add(pdf);
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllPDFs(): Promise<PDFType[]> {
  const db = await openDB();
  const tx = db.transaction("pdfs", "readonly");
  const store = tx.objectStore("pdfs");
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as any[]).map(normalizePDF));
    req.onerror = () => reject(req.error);
  });
}

export async function updatePDF(pdf: PDFType) {
  const db = await openDB();
  const tx = db.transaction("pdfs", "readwrite");
  const store = tx.objectStore("pdfs");
  store.put(pdf);
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePDF(id: string) {
  const db = await openDB();
  const tx = db.transaction("pdfs", "readwrite");
  const store = tx.objectStore("pdfs");
  store.delete(id);
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearDB() {
  const db = await openDB();
  const tx = db.transaction(["pdfs", "thumbnails"], "readwrite");
  tx.objectStore("pdfs").clear();
  tx.objectStore("thumbnails").clear();
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ---------- THUMBNAILS ----------

export async function saveThumbnail(data: {
  id: string;
  fileId: string;
  page: number;
  blob: Blob;
}) {
  const db = await openDB();
  const tx = db.transaction("thumbnails", "readwrite");
  const store = tx.objectStore("thumbnails");
  store.put(data);
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getThumbnails(fileId: string) {
  const db = await openDB();
  const tx = db.transaction("thumbnails", "readonly");
  const store = tx.objectStore("thumbnails");
  const index = store.index("fileId");
  return new Promise<any[]>((resolve, reject) => {
    const req = index.getAll(fileId);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
