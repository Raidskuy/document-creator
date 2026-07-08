'use client';

import { useEffect, useState } from 'react';
import clsx from 'clsx';
import type { Editor } from '@tiptap/react';
import { insertTable } from '@/lib/editorExtensions';
import { insertBorderlessTable } from '@/lib/borderlessTable';

const GRID_MAX = 10;
const INPUT_MAX = 20;

interface TableInsertModalProps {
  open: boolean;
  editor: Editor | null;
  onClose: () => void;
}

export function TableInsertModal({ open, editor, onClose }: TableInsertModalProps) {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [hoverRows, setHoverRows] = useState(3);
  const [hoverCols, setHoverCols] = useState(3);
  const [withHeaderRow, setWithHeaderRow] = useState(true);
  const [borderless, setBorderless] = useState(false);
  const [variableCols, setVariableCols] = useState(false);
  const [colsPerRowInput, setColsPerRowInput] = useState('2,2,3');

  useEffect(() => {
    if (!open) return;
    setRows(3);
    setCols(3);
    setHoverRows(3);
    setHoverCols(3);
    setWithHeaderRow(true);
    setBorderless(false);
    setVariableCols(false);
    setColsPerRowInput('2,2,3');
  }, [open]);

  if (!open) return null;

  const previewRows = hoverRows;
  const previewCols = hoverCols;

  const clamp = (n: number) => Math.min(INPUT_MAX, Math.max(1, n));

  const parseColsPerRow = (input: string, rowCount: number): number[] | null => {
    const parts = input
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n >= 1);
    if (parts.length !== rowCount) return null;
    return parts;
  };

  const handleInsert = () => {
    if (!editor) return;
    const r = clamp(rows);
    const c = clamp(cols);
    if (borderless) {
      const colsPerRow = variableCols ? parseColsPerRow(colsPerRowInput, r) : null;
      if (variableCols && !colsPerRow) {
        alert(`Kolom per baris harus berisi ${r} angka, dipisahkan koma.\nContoh untuk 3 baris: 2,2,3`);
        return;
      }
      insertBorderlessTable(editor, r, c, withHeaderRow, colsPerRow ?? undefined);
    } else {
      insertTable(editor, r, c, withHeaderRow);
    }
    onClose();
  };

  const pickFromGrid = (r: number, c: number) => {
    setRows(r);
    setCols(c);
    setHoverRows(r);
    setHoverCols(c);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5">
        <h3 className="text-lg font-semibold text-slate-800 mb-1">Sisipkan Tabel</h3>
        <p className="text-sm text-slate-500 mb-4">
          Pilih ukuran di grid atau ketik manual. Gunakan <strong>Tanpa garis</strong> untuk layout{' '}
          <strong>Label ： Nilai</strong> — titik dua sejajar, teks panjang wrap rapi (aman untuk PDF).
        </p>

        <div className="mb-4">
          <p className="text-xs font-medium text-slate-500 mb-2">
            {previewCols} kolom × {previewRows} baris
            {borderless ? ' · tanpa garis' : ''}
          </p>
          <div
            className="inline-grid gap-0.5 p-2 bg-slate-50 rounded-lg border border-slate-200"
            style={{
              gridTemplateColumns: `repeat(${GRID_MAX}, 1.25rem)`,
            }}
            onMouseLeave={() => {
              setHoverRows(rows);
              setHoverCols(cols);
            }}
          >
            {Array.from({ length: GRID_MAX * GRID_MAX }, (_, i) => {
              const r = Math.floor(i / GRID_MAX) + 1;
              const c = (i % GRID_MAX) + 1;
              const active = r <= previewRows && c <= previewCols;
              return (
                <button
                  key={i}
                  type="button"
                  className={clsx(
                    'w-5 h-5 rounded-sm border transition-colors',
                    active
                      ? borderless
                        ? 'bg-violet-500 border-violet-600'
                        : 'bg-blue-500 border-blue-600'
                      : 'bg-white border-slate-200 hover:border-blue-300',
                  )}
                  onMouseEnter={() => {
                    setHoverRows(r);
                    setHoverCols(c);
                  }}
                  onClick={() => pickFromGrid(r, c)}
                  aria-label={`${c} kolom ${r} baris`}
                />
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <label className="block text-sm">
            <span className="text-slate-600">Baris</span>
            <input
              type="number"
              min={1}
              max={INPUT_MAX}
              value={rows}
              onChange={(e) => {
                const v = clamp(Number(e.target.value) || 1);
                setRows(v);
                setHoverRows(v);
              }}
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="text-slate-600">Kolom</span>
            <input
              type="number"
              min={1}
              max={INPUT_MAX}
              value={cols}
              onChange={(e) => {
                const v = clamp(Number(e.target.value) || 1);
                setCols(v);
                setHoverCols(v);
              }}
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="space-y-2 mb-5">
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={borderless}
              onChange={(e) => {
                setBorderless(e.target.checked);
                if (e.target.checked && cols !== 3) setCols(3);
              }}
              className="rounded border-slate-300"
            />
            <span>
              <strong>Tanpa garis</strong> (Label ： Nilai)
              {borderless && cols === 3 && !variableCols ? (
                <span className="text-slate-500"> — kolom 1 label, kolom 2 ：, kolom 3 isi</span>
              ) : null}
            </span>
          </label>
          {borderless ? (
            <label className="flex items-start gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={variableCols}
                onChange={(e) => {
                  setVariableCols(e.target.checked);
                  if (e.target.checked) {
                    setColsPerRowInput(Array.from({ length: rows }, (_, i) => (i < 2 ? 2 : 3)).join(','));
                  }
                }}
                className="rounded border-slate-300 mt-0.5"
              />
              <span>
                <strong>Kolom berbeda per baris</strong>
                <span className="block text-slate-500 text-xs mt-0.5">
                  Contoh 3 baris: <code className="bg-slate-100 px-1 rounded">2,2,3</code> — baris 1 & 2
                  punya 2 kolom, baris 3 punya 3 kolom
                </span>
              </span>
            </label>
          ) : null}
          {borderless && variableCols ? (
            <label className="block text-sm">
              <span className="text-slate-600">Kolom per baris ({rows} angka, pisahkan koma)</span>
              <input
                type="text"
                value={colsPerRowInput}
                onChange={(e) => setColsPerRowInput(e.target.value)}
                placeholder="2,2,3"
                className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono"
              />
            </label>
          ) : null}
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={withHeaderRow}
              onChange={(e) => setWithHeaderRow(e.target.checked)}
              className="rounded border-slate-300"
            />
            Baris pertama sebagai header
          </label>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-sm rounded-lg text-slate-600 hover:bg-slate-100"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleInsert}
            disabled={!editor}
            className="px-4 py-1.5 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40"
          >
            Sisipkan {cols}×{rows}
          </button>
        </div>
      </div>
    </div>
  );
}
