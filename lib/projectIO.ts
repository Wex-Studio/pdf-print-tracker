import { PDFType, getAllPDFs, addPDF, openDB } from "./db";
import JSZip from 'jszip';

export const VERSION = "1.1";

export interface ProjectData {
  version: string;
  exportTime: number;
  appVersion: string;
  pdfs: PDFType[];
}

export async function exportProject(onProgress?: (progress: number) => void): Promise<void> {
  try {
    // Get all PDFs from IndexedDB
    const pdfs = await getAllPDFs();

    const zip = new JSZip();

    // Process each PDF
    for (let i = 0; i < pdfs.length; i++) {
      const pdf = pdfs[i];

      // Create metadata for this PDF (without binary data)
      const metadata = {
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
        createdAt: pdf.createdAt,
        // File references (will be stored as separate files)
        hasFile: !!pdf.file,
        hasThumbnails: !!pdf.thumbnails && pdf.thumbnails.length > 0,
        thumbnailCount: pdf.thumbnails?.length || 0,
      };

      // Add PDF file if it exists
      if (pdf.file) {
        zip.file(`files/${pdf.id}.pdf`, pdf.file);
      }

      // Add thumbnails if they exist
      if (pdf.thumbnails && pdf.thumbnails.length > 0) {
        for (let j = 0; j < pdf.thumbnails.length; j++) {
          const thumbnail = pdf.thumbnails[j];
          if (thumbnail) {
            zip.file(`thumbnails/${pdf.id}_thumb_${j}.png`, thumbnail);
          }
        }
      }

      // Store metadata for this PDF
      zip.file(`metadata/pdf_${i}.json`, JSON.stringify(metadata, null, 2));

      // Report progress (50% for file collection)
      onProgress?.(Math.round((i / pdfs.length) * 50));
    }

    // Create main metadata file
    const mainMetadata = {
      version: VERSION,
      exportTime: Date.now(),
      appVersion: "1.0.0",
      pdfCount: pdfs.length,
      description: "PDF Print Tracker Export - Contains metadata and binary files"
    };

    zip.file('metadata.json', JSON.stringify(mainMetadata, null, 2));

    // Report progress (75% for zip generation started)
    onProgress?.(75);

    // Generate ZIP file
    const zipBlob = await zip.generateAsync({ type: 'blob' });

    // Report progress (90% for zip generated)
    onProgress?.(90);

    // Create and download file
    const url = URL.createObjectURL(zipBlob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `pdf-tracker-export-${new Date().toISOString().split('T')[0]}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    // Report progress (100% - complete)
    onProgress?.(100);

  } catch (error) {
    console.error('Export failed:', error);
    throw new Error('Failed to export project: ' + (error as Error).message);
  }
}

export async function importProject(file: File, onProgress?: (progress: number) => void): Promise<void> {
  try {
    // Report progress (10%)
    onProgress?.(10);

    // Read ZIP file
    const zip = await JSZip.loadAsync(file);

    // Report progress (20%)
    onProgress?.(20);

    // Read main metadata
    const mainMetadataFile = zip.file('metadata.json');
    if (!mainMetadataFile) {
      throw new Error('Invalid export file: missing metadata.json');
    }

    const mainMetadataText = await mainMetadataFile.async('text');
    const mainMetadata = JSON.parse(mainMetadataText);

    console.log(`Importing ${mainMetadata.pdfCount} PDFs from export version ${mainMetadata.version}`);

    // Report progress (30%)
    onProgress?.(30);

    // Read all PDF metadata files
    const pdfPromises: Promise<PDFType>[] = [];

    for (let i = 0; i < mainMetadata.pdfCount; i++) {
      const metadataFile = zip.file(`metadata/pdf_${i}.json`);
      if (!metadataFile) {
        console.warn(`Missing metadata for PDF ${i}, skipping`);
        continue;
      }

      const metadataPromise = metadataFile.async('text').then(async (text) => {
        const metadata = JSON.parse(text);

        const pdf: PDFType = {
          id: metadata.id,
          name: metadata.name,
          folder: metadata.folder,
          pages: metadata.pages,
          pagesState: metadata.pagesState,
          ignored: metadata.ignored,
          paperType: metadata.paperType,
          doubleSided: metadata.doubleSided,
          gloss: metadata.gloss,
          allPrinted: metadata.allPrinted,
          showT: metadata.showT,
          createdAt: metadata.createdAt,
          file: null as any,
          thumbnails: [],
        };

        // Load PDF file if it exists
        if (metadata.hasFile) {
          const pdfFile = zip.file(`files/${metadata.id}.pdf`);
          if (pdfFile) {
            pdf.file = await pdfFile.async('blob');
          }
        }

        // Load thumbnails if they exist
        if (metadata.hasThumbnails && metadata.thumbnailCount > 0) {
          pdf.thumbnails = [];
          for (let j = 0; j < metadata.thumbnailCount; j++) {
            const thumbFile = zip.file(`thumbnails/${metadata.id}_thumb_${j}.png`);
            if (thumbFile) {
              const thumbnailBlob = await thumbFile.async('blob');
              pdf.thumbnails.push(thumbnailBlob);
            }
          }
        }

        return pdf;
      });

      pdfPromises.push(metadataPromise);
    }

    // Wait for all PDFs to be processed
    const processedPdfs = await Promise.all(pdfPromises);

    // Report progress (50%)
    onProgress?.(50);

    // Clear existing database
    await clearDatabase();

    // Report progress (60%)
    onProgress?.(60);

    // Import new data
    for (let i = 0; i < processedPdfs.length; i++) {
      const pdf = processedPdfs[i];
      await addPDF(pdf);
      // Report incremental progress for adding PDFs (60% to 90%)
      onProgress?.(60 + Math.round((i / processedPdfs.length) * 30));
    }

    // Report progress (100%)
    onProgress?.(100);

    console.log(`Successfully imported ${processedPdfs.length} PDFs`);

  } catch (error) {
    console.error('Import failed:', error);
    throw new Error('Failed to import project: ' + (error as Error).message);
  }
}

async function clearDatabase(): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(["pdfs", "thumbnails"], "readwrite");

  // Clear all object stores
  const pdfStore = tx.objectStore("pdfs");
  pdfStore.clear();

  const thumbnailStore = tx.objectStore("thumbnails");
  thumbnailStore.clear();

  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}