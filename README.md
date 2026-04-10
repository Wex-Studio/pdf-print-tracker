# PDF Print Tracker

PDF Print Tracker is a modern web application for managing PDF print workflows, tracking page-level progress, and organizing documents efficiently.

It is built with a **modern frontend stack** focused on performance, scalability, and clean UI/UX.

---

## 🧰 Tech Stack

- **Next.js (React)** — App framework with server/client components and fast rendering
- **React (Hooks + Client State)** — Dynamic UI and interactive components
- **Tailwind CSS** — Utility-first styling for rapid, consistent UI design
- **Zustand** — Lightweight global state management for PDFs and UI state
- **IndexedDB** — Persistent browser storage for PDFs, thumbnails, and metadata
- **PDF.js (`pdfjs-dist`)** — Rendering PDFs and generating page thumbnails
- **TypeScript** — Strong typing for maintainability and scalability

---

## 🚀 Main Features

### 📦 Export / Import Projects
- Export full projects (PDFs + metadata + thumbnails)
- Import saved projects to fully restore state
- Designed for future ZIP-based project system

---

### 📁 File Management
- Add single or multiple PDF files
- Store original PDFs locally in the browser
- Track and manage documents without external tools

---

### 🗂️ Category Management
- Organize PDFs into custom folders
- View grouped statistics per category
- Dynamic category creation and reassignment

---

### 📥 Bulk Upload
- Upload multiple PDFs at once
- Assign categories during import
- Automatic thumbnail generation

---

### 📄 Page-by-Page Tracking
- Track each page as:
  - ✅ Printed
  - ⏭️ Skipped
  - ⏳ Pending
- Interactive thumbnail grid for fast updates
- Right-click / left-click actions for quick workflows

---

### 🧮 Materials Counter
- Calculate required sheets:
  - Single-sided
  - Double-sided
- Track:
  - Total pages
  - Printed progress
  - Remaining workload

---

### 🖼️ Thumbnail System
- Generate thumbnails using **PDF.js**
- Store thumbnails as blobs in IndexedDB
- Fast visual navigation of documents

---

### 💾 Persistent Storage
- Uses **IndexedDB** for:
  - PDFs (Blob storage)
  - Page states
  - Thumbnails
- Fully client-side (no backend required)

---

## 🧠 Architecture Overview
