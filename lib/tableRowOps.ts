import type { Editor } from '@tiptap/react';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Fragment } from '@tiptap/pm/model';
import type { EditorState } from '@tiptap/pm/state';
import { findTable, isInTable, selectionCell } from 'prosemirror-tables';

interface TableCellContext {
  table: ProseMirrorNode;
  tableStart: number;
  row: ProseMirrorNode;
  rowIndex: number;
  cellIndex: number;
  cell: ProseMirrorNode;
}

function resolveTableCellContext(state: EditorState): TableCellContext | null {
  let $cell;
  try {
    $cell = selectionCell(state);
  } catch {
    return null;
  }

  const tableInfo = findTable($cell);
  if (!tableInfo) return null;

  const row = $cell.parent;
  if (!row || row.type.spec.tableRole !== 'row') return null;

  const cell = $cell.nodeAfter;
  if (!cell || (cell.type.spec.tableRole !== 'cell' && cell.type.spec.tableRole !== 'header_cell')) {
    return null;
  }

  return {
    table: tableInfo.node,
    tableStart: tableInfo.start,
    row,
    rowIndex: $cell.index(tableInfo.depth),
    cellIndex: $cell.index(),
    cell,
  };
}

function replaceTableRow(table: ProseMirrorNode, rowIndex: number, newRow: ProseMirrorNode) {
  const rows: ProseMirrorNode[] = [];
  for (let i = 0; i < table.childCount; i += 1) {
    rows.push(i === rowIndex ? newRow : table.child(i));
  }
  return table.type.create(table.attrs, rows, table.marks);
}

function scaleAllColspans(table: ProseMirrorNode, factor: number): ProseMirrorNode {
  const rows: ProseMirrorNode[] = [];
  for (let r = 0; r < table.childCount; r += 1) {
    const row = table.child(r);
    const cells: ProseMirrorNode[] = [];
    for (let c = 0; c < row.childCount; c += 1) {
      const cell = row.child(c);
      cells.push(
        cell.type.create(
          { ...cell.attrs, colspan: cell.attrs.colspan * factor },
          cell.content,
          cell.marks,
        ),
      );
    }
    rows.push(row.type.create(row.attrs, cells, row.marks));
  }
  return table.type.create(table.attrs, rows, table.marks);
}

function findDonorCellIndex(row: ProseMirrorNode, cellIndex: number): number {
  const preferred = [cellIndex + 1, cellIndex - 1];
  for (const offset of preferred) {
    if (offset >= 0 && offset < row.childCount && row.child(offset).attrs.colspan > 1) {
      return offset;
    }
  }
  for (let i = 0; i < row.childCount; i += 1) {
    if (row.child(i).attrs.colspan > 1) return i;
  }
  return -1;
}

function insertCellInRow(
  row: ProseMirrorNode,
  cellIndex: number,
  donorIndex: number,
): ProseMirrorNode | null {
  const newCells: ProseMirrorNode[] = [];
  const templateCell = row.child(cellIndex);
  const newCell = templateCell.type.createAndFill({ colspan: 1, rowspan: 1 });
  if (!newCell) return null;

  for (let i = 0; i < row.childCount; i += 1) {
    if (i === donorIndex) {
      const donor = row.child(i);
      newCells.push(
        donor.type.create(
          { ...donor.attrs, colspan: donor.attrs.colspan - 1 },
          donor.content,
          donor.marks,
        ),
      );
      continue;
    }

    newCells.push(row.child(i));
    if (i === cellIndex) {
      newCells.push(newCell);
    }
  }

  return row.type.create(row.attrs, newCells, row.marks);
}

function insertCellInSingleCellRow(row: ProseMirrorNode): ProseMirrorNode | null {
  const only = row.child(0);
  if (only.attrs.colspan <= 1) return null;

  const newCells = [
    only.type.create({ ...only.attrs, colspan: only.attrs.colspan - 1 }, only.content, only.marks),
    only.type.createAndFill({ colspan: 1, rowspan: 1 })!,
  ];
  return row.type.create(row.attrs, newCells, row.marks);
}

/** Pisahkan tiap baris jadi tabel sendiri — resize kolom per baris tidak saling geser. */
export function splitTableIntoStackedTables(editor: Editor): boolean {
  const { state, view } = editor;
  const ctx = resolveTableCellContext(state);
  if (!ctx || ctx.table.childCount <= 1) return false;

  const stacked: ProseMirrorNode[] = [];
  for (let i = 0; i < ctx.table.childCount; i += 1) {
    stacked.push(ctx.table.type.create(ctx.table.attrs, [ctx.table.child(i)], ctx.table.marks));
  }

  const tr = state.tr.replaceWith(
    ctx.tableStart,
    ctx.tableStart + ctx.table.nodeSize,
    Fragment.from(stacked),
  );
  view.dispatch(tr);
  return true;
}

/**
 * Tambah satu kolom hanya pada baris tempat kursor berada.
 * Baris lain tetap — ruang diambil dari colspan sel tetangga (atau perlebar grid jika perlu).
 */
export function addColumnToCurrentRow(editor: Editor): boolean {
  const { state, view } = editor;
  if (!isInTable(state)) return false;

  const ctx = resolveTableCellContext(state);
  if (!ctx) return false;

  if (ctx.table.childCount > 1) {
    splitTableIntoStackedTables(editor);
    return addColumnToCurrentRow(editor);
  }

  const { table, tableStart, row, rowIndex, cellIndex, cell } = ctx;

  if (cell.attrs.colspan > 1) {
    return editor.chain().focus().splitCell().run();
  }

  let donorIndex = findDonorCellIndex(row, cellIndex);

  if (donorIndex < 0 && row.childCount === 1) {
    const newRow = insertCellInSingleCellRow(row);
    if (!newRow) return false;
    const tr = state.tr.replaceWith(
      tableStart,
      tableStart + table.nodeSize,
      replaceTableRow(table, rowIndex, newRow),
    );
    view.dispatch(tr);
    return true;
  }

  if (donorIndex < 0) {
    const scaled = scaleAllColspans(table, 2);
    const scaledRow = scaled.child(rowIndex);
    donorIndex = findDonorCellIndex(scaledRow, cellIndex);
    if (donorIndex < 0) return false;

    const newRow = insertCellInRow(scaledRow, cellIndex, donorIndex);
    if (!newRow) return false;
    const tr = state.tr.replaceWith(
      tableStart,
      tableStart + table.nodeSize,
      replaceTableRow(scaled, rowIndex, newRow),
    );
    view.dispatch(tr);
    return true;
  }

  const newRow = insertCellInRow(row, cellIndex, donorIndex);
  if (!newRow) return false;

  const tr = state.tr.replaceWith(
    tableStart,
    tableStart + table.nodeSize,
    replaceTableRow(table, rowIndex, newRow),
  );
  view.dispatch(tr);
  return true;
}

/** Apakah perintah tambah kolom baris ini tersedia di posisi kursor. */
export function canAddColumnToCurrentRow(editor: Editor): boolean {
  return resolveTableCellContext(editor.state) !== null;
}
