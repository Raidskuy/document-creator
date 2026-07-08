export const MIN_COL_PX = 12;

export function getRowCells(row: HTMLTableRowElement): HTMLElement[] {
  return Array.from(row.querySelectorAll(':scope > td, :scope > th'));
}

export function measureTableColumnWidthsFromCells(table: HTMLTableElement): number[] {
  const firstRow = table.querySelector('tbody > tr, tr');
  if (!firstRow) return [];

  const widths: number[] = [];
  getRowCells(firstRow as HTMLTableRowElement).forEach((cell) => {
    const el = cell as HTMLTableCellElement;
    const span = el.colSpan || 1;
    const w = el.getBoundingClientRect().width;
    if (span === 1) {
      widths.push(Math.round(w));
    } else {
      const part = w / span;
      for (let i = 0; i < span; i += 1) widths.push(Math.round(part));
    }
  });
  return widths;
}

function readStoredColumnWidths(table: HTMLTableElement): number[] | null {
  const raw = table.dataset.colWidthsJson;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as number[];
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((w) => w > 0)) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

/** Baca lebar kolom — jangan percaya colgroup default TipTap (12px) */
export function readColumnWidths(table: HTMLTableElement): number[] {
  const tableW = Math.round(table.getBoundingClientRect().width);
  const fromCells = measureTableColumnWidthsFromCells(table);

  if (table.dataset.colWidthsPinned === 'true') {
    const stored = readStoredColumnWidths(table);
    if (stored) return stored;

    const colgroup = table.querySelector('colgroup');
    if (colgroup && colgroup.children.length > 0) {
      const fromCols = Array.from(colgroup.children).map((col) => {
        const w = parseInt((col as HTMLElement).style.width, 10);
        return Number.isFinite(w) && w > 0 ? w : 0;
      });
      const colSum = fromCols.reduce((sum, w) => sum + w, 0);
      if (fromCols.every((w) => w > 0) && tableW > 0 && Math.abs(colSum - tableW) <= 4) {
        return fromCols;
      }
    }
  }

  return fromCells;
}

export function getContentAreaMaxWidthPx(table: HTMLTableElement): number {
  const area =
    (table.closest('.doc-editor-content') as HTMLElement | null) ??
    (table.closest('.doc-editor-root') as HTMLElement | null);
  return area?.clientWidth ?? 0;
}

function shrinkExcessFromColumns(widths: number[], excess: number, skipIndices: Set<number>): number[] {
  const next = [...widths];
  let remaining = excess;
  for (let i = next.length - 1; i >= 0 && remaining > 0; i -= 1) {
    if (skipIndices.has(i)) continue;
    const drop = Math.min(next[i] - MIN_COL_PX, remaining);
    next[i] -= drop;
    remaining -= drop;
  }
  return next;
}

export function writeColumnWidths(table: HTMLTableElement, widths: number[], totalPx: number) {
  if (widths.length === 0) return widths;

  const maxTotal = getContentAreaMaxWidthPx(table);
  let total = Math.round(totalPx);
  let normalized = widths.map((w) => Math.max(MIN_COL_PX, Math.round(w)));

  if (maxTotal > 0 && total > maxTotal) {
    total = maxTotal;
    const excess = normalized.reduce((sum, w) => sum + w, 0) - total;
    if (excess > 0) {
      normalized = shrinkExcessFromColumns(normalized, excess, new Set());
    }
  }

  table.style.width = `${total}px`;
  table.style.minWidth = `${total}px`;
  table.style.maxWidth = `${total}px`;
  table.dataset.colWidthsPinned = 'true';
  table.dataset.colWidthsJson = JSON.stringify(normalized);

  const wrapper = table.closest('.tableWrapper') as HTMLElement | null;
  if (wrapper) {
    wrapper.style.width = '100%';
    wrapper.style.maxWidth = '100%';
    wrapper.style.overflow = 'hidden';
  }

  const colgroup = table.querySelector('colgroup');
  if (!colgroup) return normalized;

  while (colgroup.children.length < normalized.length) {
    colgroup.appendChild(document.createElement('col'));
  }

  normalized.forEach((w, i) => {
    const col = colgroup.children[i] as HTMLElement | undefined;
    if (!col) return;
    col.style.width = `${w}px`;
    col.style.minWidth = `${w}px`;
    col.style.maxWidth = `${w}px`;
  });

  return normalized;
}

export function clearPinnedTableWidths(table: HTMLTableElement) {
  delete table.dataset.colWidthsPinned;
  delete table.dataset.colWidthsJson;
  table.style.width = '';
  table.style.minWidth = '';
  table.style.maxWidth = '';
}

/** Perbaiki tabel yang sudah ter-pin dengan lebar kolom rusak (mis. 12px) */
export function repairCollapsedPinnedTable(table: HTMLTableElement): boolean {
  if (table.dataset.colWidthsPinned !== 'true') return false;

  const tableW = Math.round(table.getBoundingClientRect().width);
  const widths = readColumnWidths(table);
  if (widths.length < 2 || tableW <= 0) return false;

  const sum = widths.reduce((a, b) => a + b, 0);
  const tinyCols = widths.filter((w) => w <= MIN_COL_PX + 4).length;
  const broken = tinyCols >= 2 && sum < tableW * 0.5;

  if (!broken) return false;

  clearPinnedTableWidths(table);
  return true;
}

/** Snapshot sebelum drag — selalu dari ukuran visual sel, bukan colgroup default */
export function initPinnedWidths(table: HTMLTableElement): { widths: number[]; total: number } {
  repairCollapsedPinnedTable(table);

  const total = Math.round(table.getBoundingClientRect().width);
  let widths = measureTableColumnWidthsFromCells(table);
  if (widths.length === 0 || total <= 0) {
    return { widths: [], total: 0 };
  }

  const sum = widths.reduce((a, b) => a + b, 0);
  if (Math.abs(sum - total) > 2) {
    widths = [...widths];
    const drift = total - sum;
    widths[widths.length - 1] = Math.max(MIN_COL_PX, widths[widths.length - 1] + drift);
  }

  widths = writeColumnWidths(table, widths, total);
  return { widths, total };
}

export function restorePinnedColumnWidths(table: HTMLTableElement) {
  if (table.dataset.colWidthsPinned !== 'true') return;
  const stored = readStoredColumnWidths(table);
  if (!stored) return;
  const total = parseInt(table.style.width, 10) || stored.reduce((a, b) => a + b, 0);
  if (total > 0) writeColumnWidths(table, stored, total);
}
