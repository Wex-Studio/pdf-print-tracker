# PDF Print Tracker

PDF Print Tracker helps you manage PDF projects, track page-level printing progress, and export/import project data.

## Main Features

- **Export / Import Projects**
  - Export a full project package as a ZIP file containing PDF files, metadata, and thumbnails.
  - Import a saved project archive to restore files, categories, page state, and progress.

- **File Management**
  - Add individual PDFs or upload multiple files in bulk.
  - Keep original PDF files inside the app for tracking and review.
  - Download/export project data for backup or transfer.

- **Category Management**
  - Organize PDFs into custom folders/categories.
  - View grouped counts and per-category progress.
  - Filter and sort files by category in the dashboard.

- **Bulk Upload**
  - Upload multiple PDF files at once using batch import.
  - Assign a common folder/category during batch upload.
  - Process many files quickly with automatic thumbnail generation.

- **Page-by-Page Customization**
  - Track each page as printed, skipped, or pending.
  - Adjust status at the page level for accurate print planning.
  - Use per-file and per-page controls to manage print batches.

- **Materials Counter**
  - Calculate sheets required for single- and double-sided printing.
  - Track ink/paper usage with progress-aware counts.
  - Summarize total pages, printed pages, and remaining sheets.

- **Other Capabilities**
  - Generate page thumbnails for visual review.
  - Persist project data in browser IndexedDB.
  - Responsive UI built with Next.js and client-side state.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

- `app/` — main Next.js UI pages
- `components/` — UI components and modals
- `lib/` — project export/import, database storage, thumbnail generation, utilities
- `public/` — static assets

## Notes

- The app stores project files locally in the browser, so export/import is the recommended way to move projects between devices.
- Large exports may grow if many PDF thumbnails are included.
- This repo is designed for tracking print progress rather than editing PDF contents.
