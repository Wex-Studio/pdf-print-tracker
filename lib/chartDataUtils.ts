import { PDFType } from "./db";
import { CategoryStats } from "./categoryStats";

export function getProgressOverTime(pdfs: PDFType[]) {
  const byDay: Record<string, number> = {};

  pdfs.forEach((pdf) => {
    if (pdf.ignored) return;
    pdf.pagesState.forEach((page) => {
      if (page.status === "printed" && page.printedAt) {
        const day = new Date(page.printedAt).toISOString().split("T")[0];
        byDay[day] = (byDay[day] || 0) + 1;
      }
    });
  });

  const sorted = Object.entries(byDay).sort(([a], [b]) => a.localeCompare(b));
  let cumulative = 0;
  return sorted.map(([date, count]) => {
    cumulative += count;
    return { date: date.slice(5), full: date, daily: count, cumulative };
  });
}

export function getPrintVelocity(pdfs: PDFType[]) {
  const days: Record<string, number> = {};
  const now = Date.now();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now - i * 86_400_000).toISOString().split("T")[0];
    days[d] = 0;
  }
  pdfs.forEach((pdf) => {
    if (pdf.ignored) return;
    pdf.pagesState.forEach((page) => {
      if (page.status === "printed" && page.printedAt) {
        const d = new Date(page.printedAt).toISOString().split("T")[0];
        if (d in days) days[d]++;
      }
    });
  });
  return Object.entries(days).map(([date, pages]) => ({ date: date.slice(5), pages }));
}

export function getCategoryCompletion(stats: CategoryStats[]) {
  return stats
    .filter((cat) => cat.pageCount > 0)
    .map((cat) => ({
      name: cat.title.length > 14 ? cat.title.slice(0, 13) + "…" : cat.title,
      pct: Math.round((cat.printed / cat.pageCount) * 100),
      printed: cat.printed,
      total: cat.pageCount,
    }));
}

export function getSheetsByPaperType(
  materials: Record<string, { total: number; done: number; left: number }>,
  labels: Record<string, string>,
) {
  return Object.entries(materials).map(([type, data]) => ({
    name: labels[type] ?? type,
    total: data.total,
    done: data.done,
    left: data.left,
  }));
}

export function getPriorityBreakdown(pdfs: PDFType[]) {
  const counts: Record<string, { total: number; done: number }> = {
    high: { total: 0, done: 0 },
    normal: { total: 0, done: 0 },
    low: { total: 0, done: 0 },
  };
  pdfs.forEach((pdf) => {
    if (pdf.ignored) return;
    const p = pdf.priority ?? "normal";
    if (!(p in counts)) counts[p] = { total: 0, done: 0 };
    counts[p].total += pdf.pages;
    counts[p].done += pdf.pagesState.filter((pg) => pg.status === "printed").length;
  });
  return [
    { name: "High", total: counts.high.total, done: counts.high.done, color: "#ef4444" },
    { name: "Normal", total: counts.normal.total, done: counts.normal.done, color: "#6366f1" },
    { name: "Low", total: counts.low.total, done: counts.low.done, color: "#64748b" },
  ].filter((d) => d.total > 0);
}

export function getRoundBreakdown(pdfs: PDFType[]) {
  const rounds: Record<number, { total: number; done: number }> = {};
  pdfs.forEach((pdf) => {
    if (pdf.ignored) return;
    const r = pdf.printRound ?? 1;
    if (!rounds[r]) rounds[r] = { total: 0, done: 0 };
    rounds[r].total += pdf.pages;
    rounds[r].done += pdf.pagesState.filter((pg) => pg.status === "printed").length;
  });
  return Object.entries(rounds)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([round, data]) => ({
      name: `Round ${round}`,
      total: data.total,
      done: data.done,
      pct: data.total > 0 ? Math.round((data.done / data.total) * 100) : 0,
    }));
}

export function getStatusDonut(pdfs: PDFType[]) {
  let pending = 0, printed = 0, skipped = 0;
  pdfs.forEach((pdf) => {
    if (pdf.ignored) return;
    pdf.pagesState.forEach((pg) => {
      if (pg.status === "printed") printed++;
      else if (pg.status === "skipped") skipped++;
      else pending++;
    });
  });
  return [
    { name: "Printed", value: printed, color: "#4ade80" },
    { name: "Pending", value: pending, color: "#64748b" },
    { name: "Skipped", value: skipped, color: "#f97316" },
  ].filter((d) => d.value > 0);
}

export function getMaterialsDonut(
  pdfs: PDFType[],
  materials: { glossSheets: number; totalSleeves: number },
) {
  const normalSheets = pdfs.reduce((acc, pdf) => {
    if (pdf.ignored || pdf.gloss || pdf.laminated) return acc;
    return acc + (pdf.doubleSided ? Math.ceil(pdf.pages / 2) : pdf.pages) * (pdf.copies ?? 1);
  }, 0);
  const laminatedSheets = pdfs.reduce((acc, pdf) => {
    if (pdf.ignored || !pdf.laminated) return acc;
    return acc + (pdf.doubleSided ? Math.ceil(pdf.pages / 2) : pdf.pages) * (pdf.copies ?? 1);
  }, 0);

  return [
    { name: "Normal", value: normalSheets, color: "#64748b" },
    { name: "Glossy", value: materials.glossSheets, color: "#a855f7" },
    { name: "Laminated", value: laminatedSheets, color: "#06b6d4" },
    { name: "Sleeves", value: materials.totalSleeves, color: "#8b5cf6" },
  ].filter((d) => d.value > 0);
}
