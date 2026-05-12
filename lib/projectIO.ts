import { PDFType, normalizePDF, getAllPDFs, addPDF, openDB } from "./db";
import { reencodeToWebP } from "./thumbUtils";
import JSZip from "jszip";

export const VERSION = 2;

// ---------- EXPORT ----------

export async function exportProject(onProgress?: (progress: number) => void): Promise<void> {
  try {
    const pdfs = await getAllPDFs();
    const zip = new JSZip();

    const manifest: Record<string, any> = {
      version: VERSION,
      exportedAt: Date.now(),
      pdfCount: pdfs.length,
      pdfs: [],
    };

    for (let i = 0; i < pdfs.length; i++) {
      const pdf = pdfs[i];

      const meta = {
        id: pdf.id,
        name: pdf.name,
        folder: pdf.folder,
        pages: pdf.pages,
        pagesState: pdf.pagesState,
        ignored: pdf.ignored,
        paperType: pdf.paperType,
        doubleSided: pdf.doubleSided,
        gloss: pdf.gloss,
        allPrinted: pdf.allPrinted,
        showT: pdf.showT,
        laminated: pdf.laminated ?? false,
        bleed: pdf.bleed ?? false,
        copies: pdf.copies ?? 1,
        colorMode: pdf.colorMode ?? "color",
        paperWeight: pdf.paperWeight ?? 80,
        priority: pdf.priority ?? "normal",
        notes: pdf.notes ?? "",
        estimatedPrintTime: pdf.estimatedPrintTime ?? 0,
        printRound: pdf.printRound ?? 1,
        tag: pdf.tag ?? "",
        createdAt: pdf.createdAt,
        hasFile: !!pdf.file,
        thumbnailCount: pdf.thumbnails?.length ?? 0,
      };
      manifest.pdfs.push(meta);

      if (pdf.file) {
        zip.file(`pdfs/${pdf.id}.pdf`, pdf.file);
      }

      if (pdf.thumbnails && pdf.thumbnails.length > 0) {
        for (let j = 0; j < pdf.thumbnails.length; j++) {
          const thumb = pdf.thumbnails[j];
          if (thumb) {
            try {
              const webp = await reencodeToWebP(thumb, 0.3);
              zip.file(`thumbs/${pdf.id}/${j}.webp`, webp);
            } catch {
              zip.file(`thumbs/${pdf.id}/${j}.webp`, thumb);
            }
          }
        }
      }

      onProgress?.(Math.round((i / pdfs.length) * 60));
    }

    zip.file("manifest.json", JSON.stringify(manifest, null, 2));
    onProgress?.(70);

    const zipBlob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
    onProgress?.(90);

    const url = URL.createObjectURL(zipBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `print-tracker-${new Date().toISOString().split("T")[0]}.ptt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onProgress?.(100);
  } catch (error) {
    console.error("Export failed:", error);
    throw new Error("Failed to export project: " + (error as Error).message);
  }
}

// ---------- METADATA-ONLY EXPORT ----------

export async function exportMetadataOnly(): Promise<void> {
  const pdfs = await getAllPDFs();
  const manifest = {
    version: VERSION,
    exportedAt: Date.now(),
    metadataOnly: true,
    pdfs: pdfs.map((pdf) => ({
      ...pdf,
      file: undefined,
      thumbnails: undefined,
    })),
  };
  const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `print-tracker-meta-${new Date().toISOString().split("T")[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ---------- IMPORT ----------

export async function importProject(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<void> {
  try {
    onProgress?.(10);

    // JSON metadata-only backup
    if (file.name.endsWith(".json")) {
      const text = await file.text();
      const data = JSON.parse(text);
      await clearDatabase();
      const pdfs: PDFType[] = (data.pdfs ?? []).map((p: any) =>
        normalizePDF({ ...p, file: null, thumbnails: [] }),
      );
      for (const pdf of pdfs) await addPDF(pdf);
      onProgress?.(100);
      return;
    }

    const zip = await JSZip.loadAsync(file);
    onProgress?.(20);

    // Detect version
    const manifestFile = zip.file("manifest.json");
    const legacyFile = zip.file("metadata.json");

    if (manifestFile) {
      await importV2(zip, manifestFile, onProgress);
    } else if (legacyFile) {
      await importV1(zip, legacyFile, onProgress);
    } else {
      throw new Error("Invalid save file: missing manifest");
    }
  } catch (error) {
    console.error("Import failed:", error);
    throw new Error("Failed to import project: " + (error as Error).message);
  }
}

async function importV2(
  zip: JSZip,
  manifestFile: JSZip.JSZipObject,
  onProgress?: (progress: number) => void,
): Promise<void> {
  const text = await manifestFile.async("text");
  const manifest = JSON.parse(text);

  const promises: Promise<PDFType>[] = manifest.pdfs.map(async (meta: any) => {
    const pdf: PDFType = normalizePDF({ ...meta, file: null, thumbnails: [] });

    if (meta.hasFile) {
      const pdfFile = zip.file(`pdfs/${meta.id}.pdf`);
      if (pdfFile) pdf.file = await pdfFile.async("blob");
    }

    if (meta.thumbnailCount > 0) {
      pdf.thumbnails = [];
      for (let j = 0; j < meta.thumbnailCount; j++) {
        const thumbFile = zip.file(`thumbs/${meta.id}/${j}.webp`);
        if (thumbFile) pdf.thumbnails.push(await thumbFile.async("blob"));
      }
    }

    return pdf;
  });

  const pdfs = await Promise.all(promises);
  onProgress?.(60);

  await clearDatabase();
  for (let i = 0; i < pdfs.length; i++) {
    await addPDF(pdfs[i]);
    onProgress?.(60 + Math.round((i / pdfs.length) * 40));
  }
  onProgress?.(100);
}

async function importV1(
  zip: JSZip,
  metaFile: JSZip.JSZipObject,
  onProgress?: (progress: number) => void,
): Promise<void> {
  const text = await metaFile.async("text");
  const mainMeta = JSON.parse(text);

  const promises: Promise<PDFType>[] = [];
  for (let i = 0; i < mainMeta.pdfCount; i++) {
    const mFile = zip.file(`metadata/pdf_${i}.json`);
    if (!mFile) continue;

    const p = mFile.async("text").then(async (t) => {
      const meta = JSON.parse(t);
      const pdf: PDFType = normalizePDF({ ...meta, file: null, thumbnails: [] });

      if (meta.hasFile) {
        const pdfFile = zip.file(`files/${meta.id}.pdf`);
        if (pdfFile) pdf.file = await pdfFile.async("blob");
      }

      if (meta.hasThumbnails && meta.thumbnailCount > 0) {
        pdf.thumbnails = [];
        for (let j = 0; j < meta.thumbnailCount; j++) {
          const thumbFile = zip.file(`thumbnails/${meta.id}_thumb_${j}.png`);
          if (thumbFile) pdf.thumbnails.push(await thumbFile.async("blob"));
        }
      }

      return pdf;
    });
    promises.push(p);
  }

  const pdfs = await Promise.all(promises);
  onProgress?.(60);

  await clearDatabase();
  for (let i = 0; i < pdfs.length; i++) {
    await addPDF(pdfs[i]);
    onProgress?.(60 + Math.round((i / pdfs.length) * 40));
  }
  onProgress?.(100);
}

// ---------- PRINT CHECKLIST ----------

export function exportPrintChecklist(
  pdfs: PDFType[],
  categoryStats: { title: string; pdfs: PDFType[] }[],
): void {
  const rows = categoryStats
    .map((cat) => {
      const fileRows = cat.pdfs
        .filter((p) => !p.ignored)
        .map((pdf) => {
          const sheets = pdf.doubleSided
            ? Math.ceil(pdf.pages / 2)
            : pdf.pages;
          const sheetRows = Array.from({ length: sheets }, (_, i) => {
            const p1 = pdf.pagesState[i * (pdf.doubleSided ? 2 : 1)];
            const done = p1?.status === "printed" ? "✓" : "□";
            const label = pdf.doubleSided
              ? `Sheet ${i + 1} (p${i * 2 + 1}–${i * 2 + 2})`
              : `Page ${i + 1}`;
            return `<tr><td style="padding:2px 8px">${done}</td><td style="padding:2px 8px">${label}</td><td style="padding:2px 8px;color:#888">${p1?.sleeves ? p1.sleeves + " sleeve" : ""}</td></tr>`;
          });
          return `
            <tr style="background:#f8fafc"><td colspan="3" style="padding:4px 8px;font-weight:600">${pdf.name} <span style="font-weight:normal;color:#666">(${pdf.paperType}${pdf.doubleSided ? ", 2-sided" : ""}${pdf.gloss ? ", gloss" : ""})</span></td></tr>
            ${sheetRows.join("")}`;
        });

      return `
        <tr style="background:#1e293b"><td colspan="3" style="padding:6px 8px;color:#fff;font-weight:700">${cat.title}</td></tr>
        ${fileRows.join("")}`;
    })
    .join("");

  const total = pdfs.reduce((a, p) => a + (p.ignored ? 0 : p.doubleSided ? Math.ceil(p.pages / 2) : p.pages) * (p.copies ?? 1), 0);
  const done = pdfs.reduce((a, p) => a + (p.ignored ? 0 : p.pagesState.filter((s) => s.status === "printed").length), 0);

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Print Checklist</title>
  <style>body{font-family:sans-serif;font-size:13px;padding:20px}table{width:100%;border-collapse:collapse}
  @media print{body{padding:0}}</style></head><body>
  <h1 style="margin-bottom:4px">Print Checklist</h1>
  <p style="color:#555;margin-bottom:16px">Total: ${total} sheets · Done: ${done} pages · Generated: ${new Date().toLocaleString()}</p>
  <table>${rows}</table>
  <script>window.onload=()=>window.print()</script></body></html>`;

  const win = window.open("", "_blank");
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

// ---------- INTERNAL ----------

async function clearDatabase(): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(["pdfs", "thumbnails"], "readwrite");
  tx.objectStore("pdfs").clear();
  tx.objectStore("thumbnails").clear();
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
