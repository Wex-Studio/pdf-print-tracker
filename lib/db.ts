const DB_NAME = "pdf-manager";
const DB_VERSION = 1;

export type PageState = "pending" | "printed" | "skipped";

export type PageInfo = {
  status: PageState;
  sleeves: number;
};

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
  

  file?: Blob;
  thumbnails?: Blob[]; // base64 images
  createdAt: number;
};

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

// CREATE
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

// READ ALL
export async function getAllPDFs(): Promise<PDFType[]> {
  const db = await openDB();
  const tx = db.transaction("pdfs", "readonly");
  const store = tx.objectStore("pdfs");

  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as PDFType[]);
    req.onerror = () => reject(req.error);
  });
}

// UPDATE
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

// DELETE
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

// CLEAR ALL (useful for dev)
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
  id: string; // unique per page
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