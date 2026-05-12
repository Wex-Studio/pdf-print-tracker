# PDF Print Tracker — Documentation

A browser-based tool for tracking tabletop component printing (originally built for *Slay the Spire: The Boardgame*). Runs entirely client-side — no server, no account.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router) |
| UI | React 19 + Tailwind CSS v4 |
| State | Zustand v5 |
| Persistence | IndexedDB (via custom CRUD helpers in `lib/db.ts`) |
| PDF Rendering | pdfjs-dist v5 |
| Charts | Recharts (dynamically imported, SSR-disabled) |
| Export/Import | JSZip |

---

## Data Model

### `PDFType` — one record per uploaded file

```ts
{
  id: string;               // crypto.randomUUID() — stable primary key
  name: string;             // original filename (e.g. "MonsterDeck.pdf")
  folder: string;           // category / folder label (user-defined)
  pages: number;            // total page count
  pagesState: PageInfo[];   // one entry per page, index = page number − 1

  // Print configuration
  ignored: boolean;         // excluded from all stat calculations
  paperType: string;        // "normal" | "bristol"
  doubleSided: boolean;     // pages come in front/back pairs
  gloss: boolean;           // glossy finish on this file
  laminated: boolean;       // cold/hot lamination applied
  bleed: boolean;           // needs bleed-margin printing
  allPrinted: boolean;      // shortcut toggle — marks all pages printed

  // v2 fields
  copies: number;           // how many print runs needed (multiplies all sheet/sleeve totals)
  colorMode: "color" | "bw" | "grayscale";
  paperWeight: number;      // in gsm, e.g. 80, 160, 300
  priority: "low" | "normal" | "high";
  notes: string;            // free-text notes per file
  estimatedPrintTime: number; // minutes; 0 = auto-calc from pending sheets

  // Runtime blobs (not stored in IndexedDB directly)
  file?: Blob;              // original PDF binary
  thumbnails?: Blob[];      // WebP page thumbnails, index matches pagesState

  createdAt: number;        // Unix timestamp (ms)
  showT: boolean;           // show thumbnails in the page grid
}
```

### `PageInfo` — per-page state

```ts
{
  status: "pending" | "printed" | "skipped";
  sleeves: number;          // how many card sleeves this page/sheet needs
  notes?: string;           // page-level annotation
  copiesOverride?: number | null; // overrides file-level copies for this page
  printedAt?: number | null;    // Unix timestamp (ms) set when status → "printed"
}
```

### Paper types

| Key | Display | Use case |
|---|---|---|
| `"normal"` | Normal | Standard 80 gsm office paper |
| `"bristol"` | Bristol | Thick card stock for tokens, boards |

Adding a new paper type: add the key to `PAPER_TYPES` in `lib/utils.ts`, add a label to `PAPER_TYPE_LABELS`, then it will appear in all dropdowns, the Materials table, and charts automatically.

### Page status lifecycle

```
pending ──→ printed
   ↑           |
   └──── reset ┘
pending ──→ skipped ──→ pending (reset)
```

- **Pending**: not yet printed, counted in "left" calculations
- **Printed**: done; timestamp recorded in `printedAt`
- **Skipped**: intentionally excluded (e.g. cover page you won't print); not counted in totals

---

## Features

### Adding a PDF

1. Click **+ Add PDF** for a single file or **+ Batch** for multiple files.
2. Choose the category (folder), paper type, and toggles.
3. Thumbnail generation runs automatically in-browser via PDF.js at 0.3× scale in WebP format.
4. If a file with the same name already exists, a duplicate warning appears.

Fields available in the Add modal:
- Category, Paper Type, Color Mode, Priority
- Copies, Paper Weight (gsm)
- Double Sided, Gloss, Laminated, Bleed, Ignore
- Notes (free text)

### Per-page controls

Each page shows as a thumbnail card in the page grid:

| Interaction | Effect |
|---|---|
| Left-click thumbnail | Toggle printed ↔ pending |
| Right-click thumbnail | Toggle skipped ↔ pending |
| Click ✓ button | Mark printed |
| Click ✕ button | Mark skipped |
| Click Package icon | Edit sleeve count inline |
| Click Expand icon | Open Page Inspector sidebar |

Quick sleeve shortcuts: `−`, `0`, `1`, `9`, `+` buttons below each page card.

### Double-sided mode

When `doubleSided = true`:
- Pages are paired: page 1 = front of sheet 1, page 2 = back of sheet 1, etc.
- The page grid shows sheets side-by-side with a shared border
- Sleeve count is shared across the pair (updating one side updates both)
- **Mark Whole Sheet** buttons in the inspector mark both sides at once
- Sheet count = `⌈pages / 2⌉ × copies`

### Copies field

`copies` is a multiplier for all physical material calculations:
- Sheets needed = `(pages ÷ 2 if doubleSided, else pages) × copies`
- Sleeves total = `sum of per-sheet sleeve values × copies`
- Does **not** affect per-page status tracking (you track one logical copy)

### Ignore flag

When `ignored = true`:
- The file is hidden from all stat cards, sheet totals, and the Materials table
- Pages still show in the UI but with a red tint
- Useful for reference files you've included but don't intend to print

### All Printed toggle

Shortcut that marks every non-skipped page in the file as `"printed"` instantly. Toggling it off resets all to `"pending"`.

---

## Session Print Queue

A lightweight "currently printing this batch" workflow:

1. Click the **PlayCircle** icon on any file card to add it to the session queue.
2. A sticky **session bar** appears at the bottom: shows file count, page count, and sheet count.
3. Click **Apply Session** to mark all pending pages in queued files as `"printed"`.
4. The session clears automatically after Apply, or manually via the **✕** button.

Session state lives in Zustand memory only — it resets on page refresh (intentional, it's ephemeral).

---

## Page Inspector Sidebar

Clicking the Expand icon on any page thumbnail opens a right-side slide-in panel.

**Panel sections:**
- **Large preview** — full-res page thumbnail, color-coded border by status
- **Page nav** — ← Previous / Next → arrows; keyboard: `←` `→` or `↑` `↓`
- **Status buttons** — three large buttons: Pending / Printed / Skipped
- **Mark Whole Sheet** — (double-sided only) mark both sides as printed or reset both
- **Sleeves** — +/− buttons plus quick-pick values 0, 1, 4, 9
- **Page Notes** — auto-saves 500ms after you stop typing
- **Print history** — timestamp of when this page was last marked printed
- **Jump to page** — type a page number at the bottom footer and press Go

**Keyboard shortcuts (while inspector is open):**

| Key | Action |
|---|---|
| `←` / `↑` | Previous page |
| `→` / `↓` | Next page |
| `P` | Mark printed |
| `S` | Mark skipped |
| `R` | Reset to pending |
| `Esc` | Close |

---

## Search & Filtering

### Search bar

The search bar (top of page, or via `Ctrl+F`) filters files by name in real time. Matches are case-insensitive substring.

### Status filter chips

Below the search bar: **All · Pending · Printed · Skipped** with per-chip file counts.

- **Pending** — files that have at least one pending page
- **Printed** — files where every non-skipped page is printed
- **Skipped** — files where every page is skipped

---

## Stats & Calculations

### Stat cards

| Card | Calculation |
|---|---|
| Total PDFs | Count of non-ignored files |
| Total Pages | Sum of `pages` across non-ignored files |
| Sheets | `getTotalSheets(pdf)` summed — accounts for `doubleSided` and `copies` |
| Printed | `getPrintedSheets(pdf)` summed |
| Sheets Left | `getPendingSheets(pdf)` summed |
| Sleeves | `getEffectiveSleeves(pdf)` summed |
| Est. Time | `getAutoEstimatedTime(pdf)` summed — 0.5 min/pending sheet, or manual override |
| Gloss Sheets | Non-ignored gloss files: `⌈pages / 2⌉ if doubleSided else pages × copies` |
| Color Pages | Pages in files with `colorMode = "color"` |
| Laminated | Sheet count for `laminated = true` files |

### Materials Needed table

Shows total / done / left sheets per paper type for all non-ignored files.

**Stock input** (per paper type): enter how many sheets you physically have. The table shows a **short** indicator in red when `needed > stock`.

### Sleeves per file table

Expandable table showing per-file sleeve breakdown:
- File name, pages with sleeves, sleeves per copy, copies, grand total

---

## Graphs — Mission Analytics

A collapsible section with a tactical HUD aesthetic (dark background, neon glow via SVG `feDropShadow` filters).

| Chart | Description |
|---|---|
| Print Velocity | Pages printed per day — last 14 days, cyan area chart |
| Cumulative Progress | Total printed pages over time, green area chart |
| Completion by Category | Horizontal bar chart — green if 100%, amber if >50%, red if <50% |
| Materials Overview | Donut chart — normal sheets, bristol, gloss, sleeves |
| Sheets by Paper Type | Grouped bar chart (total / done / left) per paper type |

Charts use Recharts, dynamically imported with `ssr: false` to avoid hydration issues.

---

## Batch Select & Floating Action Bar

- Check the **checkbox** on any file card to select it.
- A floating bar appears at the bottom with:
  - **Mark Printed** / **Mark Skipped** / **Mark Pending** — applies to all selected files
  - **Add to Session** — queues all selected files for the session
  - File count shown

---

## Undo / Redo

`Ctrl+Z` / `Ctrl+Y` (or the buttons in the header) undo/redo page status changes and sleeve edits.

- History is capped at 20 entries
- Undoable actions: page status changes, sleeve updates, Apply All Printed
- History is in-memory only — clears on refresh

---

## Collapse / Expand All

The **Collapse All** / **Expand All** button in the header collapses or expands every category group at once. Individual groups can still be toggled while collapsed mode is off.

---

## Export / Import

### Save (.ptt format, v2)

Click **Export .ptt** to save the full project:

```
save.ptt   (ZIP under the hood)
├── manifest.json      ← version tag + all PDF metadata
├── pdfs/
│   └── <id>.pdf       ← original PDF blobs
└── thumbs/
    └── <id>/
        └── 0.webp, 1.webp, ...   ← WebP thumbnails at 0.3× scale
```

`manifest.json` includes all `PDFType` fields (minus the `file` and `thumbnails` blobs).

### Metadata-only export

Click **Meta Export** to save just `manifest.json` in a ZIP — no PDF blobs, no thumbnails. Useful for quick backup or syncing state between machines when the PDFs are already available.

### Checklist export

Click **Checklist** to generate a printable HTML page with:
- Materials summary at the top
- Category → File → Pages breakdown
- Checkboxes next to each sheet

Open it in the browser and use Print → Save as PDF for a physical reference.

### Import

Click **Import** and select a `.ptt`, `.zip`, or `.json` file.

- **v2 (.ptt)**: detected by `manifest.json` with `"version": 2`
- **v1 (legacy .zip)**: detected by `metadata.json` — imported transparently, thumbnails regenerated as WebP
- **Metadata-only .json**: imports state without blobs; thumbnails will be missing until re-imported with the full file

---

## Development Guide

### File structure

```
app/
  page.tsx              Main page — layout, stat cards, category groups, modals
  globals.css           Global styles + .hud-card utility class
  layout.tsx            Root layout (ThemeProvider)

components/
  models/
    AddPDFModal.tsx     Single-file upload modal
    AddBatchPDFModal.tsx Batch upload modal
    DBTableExpandable.tsx IndexedDB debug viewer
    ChangeCategoryModal.tsx Rename category modal
    OptionsToggle.tsx   Toggle grid component
    PaperTypeSelect.tsx Paper type selector
  ui/
    CategoryGroup.tsx   Collapsible category row with embedded PDFFileCards
    PDFFileCard.tsx     Per-file card with toggles, badges, thumbnail dropdown
    ThumbnailDropdown.tsx Page grid with thumbnail/status buttons
    PageButton.tsx      Single page thumbnail + action buttons
    PageInspectorSidebar.tsx Slide-in page detail panel
    StatCard.tsx        Single stat display card
    ProgressCard.tsx    Progress bar card
    GraphsSection.tsx   Collapsible charts wrapper
    GraphsCharts.tsx    Recharts chart components
    FancyToggle.tsx     Animated toggle switch
    ThumbnailDropdown.tsx Page grid
  ThemeProvider.tsx     Dark/light mode context

lib/
  db.ts                 IndexedDB CRUD + PDFType/PageInfo types + normalizePDF()
  store/
    pdfStore.ts         Zustand store — all app state and actions
  categoryStats.ts      Per-category aggregations
  utils.ts              Sheet/sleeve calculations, toggle config, badge helpers
  chartDataUtils.ts     Transform store data into Recharts series
  pdfThumbnails.ts      PDF.js thumbnail generation (WebP, 0.3× scale)
  thumbUtils.ts         reencodeToWebP() helper
  projectIO.ts          Export (.ptt v2) and import (v1/v2) logic
```

### Adding a new paper type

1. Add the key to `PAPER_TYPES` array in `lib/utils.ts`
2. Add its label to `PAPER_TYPE_LABELS`
3. Done — it propagates to the Materials table, Sheets by Paper Type chart, and all dropdowns

### Adding a new per-PDF toggle field (end-to-end)

1. **`lib/db.ts`** — add the field to `PDFType`; add a default in `normalizePDF()`
2. **`lib/utils.ts`** — add an entry to `TOGGLE_CONFIG` with icon, label, colors
3. **`components/models/AddPDFModal.tsx`** — add to `QUICK_TOGGLES` array
4. **`components/ui/PDFFileCard.tsx`** — add to the quick toggles grid
5. **`lib/store/pdfStore.ts`** — no changes needed (togglePDFField handles all boolean fields generically)

### IndexedDB migration pattern

The app uses DB version 1 and does **not** bump the version for new fields. Instead, `normalizePDF()` in `lib/db.ts` fills in defaults for any missing fields when records are loaded. This avoids the complexity of `onupgradeneeded` migrations while staying fully backward-compatible.

If you ever need a structural DB change (new object store, new index), increment `DB_VERSION` and handle it in `openDB()`'s `onupgradeneeded`.

### Zustand store conventions

- State is split into logical slices but lives in one `usePDFStore`
- All IndexedDB writes happen inside store actions — components never call DB helpers directly
- ID-based updates (`updatePageStateById`) are used by the inspector
- Name-based updates (`updatePageStateByName`) are used by legacy page grid components
- `printedAt` is set to `Date.now()` automatically in `updatePageStateByName` / `updatePageStateById` when the new status is `"printed"`
- Undo stack stores `{ pdfId, pagesState }` snapshots before each mutation

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Z` | Undo last page status change |
| `Ctrl+Y` | Redo |
| `Ctrl+F` | Focus search bar |
| `←` / `→` | Navigate pages in inspector |
| `P` | Mark page printed (inspector) |
| `S` | Mark page skipped (inspector) |
| `R` | Reset page to pending (inspector) |
| `Esc` | Close inspector |
