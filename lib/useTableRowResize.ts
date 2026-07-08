import { useEffect } from 'react';
import type { Editor } from '@tiptap/react';
import { TableMap, findCellPos } from 'prosemirror-tables';
import {
  MIN_COL_PX,
  getRowCells,
  getContentAreaMaxWidthPx,
  writeColumnWidths,
  initPinnedWidths,
  repairCollapsedPinnedTable,
  clearPinnedTableWidths,
} from '@/lib/tableColumnWidths';

const TABLE_EDGE_HIT_PX = 20;
const ROW_HIT_PX = 12;

function syncAutoRowHeights(root: HTMLElement) {
  root.querySelectorAll('table').forEach((table) => {
    table.querySelectorAll('tr').forEach((row) => {
      const cells = Array.from(row.querySelectorAll('td, th')) as HTMLElement[];
      const isManual = cells.some((c) => c.dataset.rowHeightManual === 'true');

      if (!isManual) {
        cells.forEach((c) => {
          c.style.height = 'auto';
          c.style.minHeight = '';
        });
        let maxH = 24;
        cells.forEach((c) => {
          maxH = Math.max(maxH, c.scrollHeight);
        });
        cells.forEach((c) => {
          c.style.minHeight = `${maxH}px`;
        });
        return;
      }

      let maxNeeded = 24;
      cells.forEach((c) => {
        maxNeeded = Math.max(maxNeeded, c.scrollHeight);
      });
      const current = cells[0]?.offsetHeight ?? 24;
      if (maxNeeded > current) {
        cells.forEach((c) => {
          c.style.height = `${maxNeeded}px`;
          c.style.minHeight = `${maxNeeded}px`;
        });
      }
    });
  });
}

interface TableRightEdge {
  table: HTMLTableElement;
  row: HTMLTableRowElement;
  lastCell: HTMLElement;
  lastColIndex: number;
}

/** Ujung kanan luar tabel — bukan garis antar kolom (itu TipTap yang handle) */
function findTableRightEdge(row: HTMLTableRowElement, clientX: number): TableRightEdge | null {
  const table = row.closest('table') as HTMLTableElement | null;
  if (!table) return null;

  const cells = getRowCells(row);
  if (cells.length === 0) return null;

  const tableRight = table.getBoundingClientRect().right;
  if (Math.abs(clientX - tableRight) > TABLE_EDGE_HIT_PX) return null;

  for (let i = 0; i < cells.length - 1; i += 1) {
    const boundaryX = cells[i].getBoundingClientRect().right;
    if (Math.abs(clientX - boundaryX) <= TABLE_EDGE_HIT_PX) return null;
  }

  return {
    table,
    row,
    lastCell: cells[cells.length - 1],
    lastColIndex: cells.length - 1,
  };
}

function applyTableWidthByLastColumn(
  table: HTMLTableElement,
  baseline: number[],
  lastColIndex: number,
  newTotal: number,
) {
  const maxTotal = getContentAreaMaxWidthPx(table);
  let total = Math.round(newTotal);
  if (maxTotal > 0) total = Math.min(total, maxTotal);

  const othersSum = baseline.reduce((sum, w, i) => (i === lastColIndex ? sum : sum + w), 0);
  const minTotal = othersSum + MIN_COL_PX;
  total = Math.max(minTotal, total);

  const next = [...baseline];
  next[lastColIndex] = total - othersSum;
  return writeColumnWidths(table, next, total);
}

function tryPersistTableColumnWidths(editor: Editor, table: HTMLTableElement, widths: number[]) {
  try {
    if (widths.length === 0) return;

    const rect = table.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const coords = editor.view.posAtCoords({
      left: rect.left + Math.min(32, rect.width * 0.3),
      top: rect.top + Math.min(20, rect.height * 0.4),
    });
    if (!coords || coords.pos < 0 || coords.pos > editor.state.doc.content.size) return;

    const $cell = findCellPos(editor.state.doc, coords.pos);
    if (!$cell) return;

    const tableNode = $cell.node(-1);
    const tableStart = $cell.start(-1);
    const map = TableMap.get(tableNode);

    let tr = editor.state.tr;
    let changed = false;

    for (let col = 0; col < map.width; col += 1) {
      const width = Math.round(widths[col] || 0);
      if (width <= 0) continue;

      for (let row = 0; row < map.height; row += 1) {
        const mapIndex = row * map.width + col;
        if (row > 0 && map.map[mapIndex] === map.map[mapIndex - map.width]) continue;

        const cellPos = map.map[mapIndex];
        const cellNode = tableNode.nodeAt(cellPos);
        if (!cellNode) continue;

        const cellCol = map.colCount(cellPos);
        const indexInCell = col - cellCol;
        if (indexInCell < 0 || indexInCell >= cellNode.attrs.colspan) continue;

        const colwidth: number[] = cellNode.attrs.colwidth
          ? [...cellNode.attrs.colwidth]
          : Array(cellNode.attrs.colspan).fill(0);
        if (colwidth[indexInCell] === width) continue;
        colwidth[indexInCell] = width;

        tr = tr.setNodeMarkup(tableStart + cellPos, undefined, {
          ...cellNode.attrs,
          colwidth,
        });
        changed = true;
      }
    }

    if (changed) editor.view.dispatch(tr);
  } catch {
    // DOM/colgroup sudah disimpan
  }
}

export function useTableAutoRowHeight(editor: Editor | null, enabled: boolean) {
  useEffect(() => {
    if (!editor || !enabled) return;

    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => syncAutoRowHeights(editor.view.dom));
    };

    editor.on('update', schedule);
    editor.on('selectionUpdate', schedule);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      editor.off('update', schedule);
      editor.off('selectionUpdate', schedule);
    };
  }, [editor, enabled]);
}

/** Perbaiki tabel pin yang rusak saat resize jendela saja */
export function useTableContentWidthClamp(editor: Editor | null, enabled: boolean) {
  useEffect(() => {
    if (!editor || !enabled) return;
    const root = editor.view.dom;

    const onResize = () => {
      root.querySelectorAll('table').forEach((node) => {
        repairCollapsedPinnedTable(node as HTMLTableElement);
      });
    };

    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [editor, enabled]);
}

/**
 * - Garis antar kolom: TipTap resizable (hanya 2 kolom berpasangan berubah)
 * - Ujung kanan tabel: drag custom (hanya kolom terakhir + lebar total)
 * - Garis bawah sel: tinggi baris
 */
export function useTableRowResize(editor: Editor | null, enabled: boolean) {
  useEffect(() => {
    if (!editor || !enabled) return;

    const root = editor.view.dom;
    let edgeDragging = false;
    let rowDragging = false;
    let startX = 0;
    let startY = 0;
    let startHeight = 0;
    let edgeTable: HTMLTableElement | null = null;
    let edgeLastCell: HTMLElement | null = null;
    let edgeBaselineWidths: number[] = [];
    let edgeLastColIndex = 0;
    let edgeStartTotal = 0;
    let edgeCurrentWidths: number[] = [];
    let rowCells: HTMLElement[] = [];
    let activeRow: HTMLTableRowElement | null = null;

    const nearRowBottom = (cell: HTMLElement, clientY: number) => {
      const rect = cell.getBoundingClientRect();
      return clientY >= rect.bottom - ROW_HIT_PX;
    };

    const isNearColumnBoundary = (row: HTMLTableRowElement, clientX: number) => {
      const cells = getRowCells(row);
      const table = row.closest('table');
      if (!table) return false;

      const tableRight = table.getBoundingClientRect().right;
      if (Math.abs(clientX - tableRight) <= TABLE_EDGE_HIT_PX) return false;

      for (let i = 0; i < cells.length - 1; i += 1) {
        const boundaryX = cells[i].getBoundingClientRect().right;
        if (Math.abs(clientX - boundaryX) <= TABLE_EDGE_HIT_PX) return true;
      }
      return false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (edgeDragging && edgeTable) {
        e.preventDefault();
        const newTotal = edgeStartTotal + (e.clientX - startX);
        edgeCurrentWidths = applyTableWidthByLastColumn(
          edgeTable,
          edgeBaselineWidths,
          edgeLastColIndex,
          newTotal,
        );
        return;
      }

      if (!rowDragging) return;
      const delta = e.clientY - startY;
      const next = Math.max(24, startHeight + delta);
      for (const c of rowCells) {
        c.style.height = `${next}px`;
        c.style.minHeight = `${next}px`;
      }
    };

    const endEdgeDrag = () => {
      if (!edgeDragging || !edgeTable) return;

      const finalWidths =
        edgeCurrentWidths.length > 0
          ? edgeCurrentWidths
          : applyTableWidthByLastColumn(
              edgeTable,
              edgeBaselineWidths,
              edgeLastColIndex,
              edgeStartTotal,
            );
      const tableToPersist = edgeTable;

      edgeLastCell?.classList.remove('doc-table-edge-resize-active');
      edgeDragging = false;
      edgeTable = null;
      edgeLastCell = null;
      edgeBaselineWidths = [];
      edgeLastColIndex = 0;
      edgeStartTotal = 0;
      edgeCurrentWidths = [];
      document.body.classList.remove('doc-col-resizing');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);

      requestAnimationFrame(() => {
        if (tableToPersist.isConnected) {
          tryPersistTableColumnWidths(editor, tableToPersist, finalWidths);
        }
        syncAutoRowHeights(root);
      });
    };

    const onMouseUp = () => {
      if (edgeDragging) {
        endEdgeDrag();
        return;
      }

      if (!rowDragging) return;
      rowDragging = false;
      for (const c of rowCells) {
        c.dataset.rowHeightManual = 'true';
      }
      activeRow?.classList.remove('row-resize-active');
      activeRow = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      rowCells = [];
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      syncAutoRowHeights(root);
    };

    const onMouseMoveHover = (e: MouseEvent) => {
      if (rowDragging || edgeDragging) return;

      const target = e.target as HTMLElement;
      if (target.closest('.column-resize-handle') || root.classList.contains('resize-cursor')) {
        document.body.style.cursor = 'col-resize';
        return;
      }

      const cell = target.closest('td, th') as HTMLElement | null;
      if (!cell || !root.contains(cell)) {
        document.body.style.cursor = '';
        return;
      }

      const row = cell.parentElement as HTMLTableRowElement;

      if (findTableRightEdge(row, e.clientX)) {
        document.body.style.cursor = 'col-resize';
        return;
      }

      if (nearRowBottom(cell, e.clientY)) {
        document.body.style.cursor = 'row-resize';
        return;
      }

      document.body.style.cursor = '';
    };

    const onColumnHandleMouseDown = (e: MouseEvent) => {
      const handle = (e.target as HTMLElement).closest('.column-resize-handle');
      if (!handle || !root.contains(handle)) return;
      const table = handle.closest('table') as HTMLTableElement | null;
      if (table) clearPinnedTableWidths(table);
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;

      const target = e.target as HTMLElement;
      if (target.closest('.column-resize-handle')) return;

      const cell = target.closest('td, th') as HTMLElement | null;
      if (!cell || !root.contains(cell)) return;

      const row = cell.parentElement as HTMLTableRowElement | null;
      if (!row) return;

      if (isNearColumnBoundary(row, e.clientX)) return;

      const tableEdge = findTableRightEdge(row, e.clientX);
      if (tableEdge) {
        e.preventDefault();
        e.stopPropagation();
        edgeDragging = true;
        startX = e.clientX;
        edgeTable = tableEdge.table;
        edgeLastCell = tableEdge.lastCell;
        edgeLastColIndex = tableEdge.lastColIndex;

        const pinned = initPinnedWidths(tableEdge.table);
        edgeBaselineWidths = [...pinned.widths];
        edgeStartTotal = pinned.total;
        edgeCurrentWidths = [...edgeBaselineWidths];

        edgeLastCell.classList.add('doc-table-edge-resize-active');
        document.body.classList.add('doc-col-resizing');
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        return;
      }

      if (!nearRowBottom(cell, e.clientY)) return;

      e.preventDefault();
      e.stopPropagation();
      rowDragging = true;
      startY = e.clientY;
      startHeight = cell.offsetHeight;
      activeRow = row;
      activeRow.classList.add('row-resize-active');
      rowCells = getRowCells(row);
      document.body.style.cursor = 'row-resize';
      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    };

    root.addEventListener('mousemove', onMouseMoveHover);
    root.addEventListener('mousedown', onColumnHandleMouseDown, true);
    root.addEventListener('mousedown', onMouseDown);

    return () => {
      root.removeEventListener('mousemove', onMouseMoveHover);
      root.removeEventListener('mousedown', onColumnHandleMouseDown, true);
      root.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.body.classList.remove('doc-col-resizing');
    };
  }, [editor, enabled]);
}
