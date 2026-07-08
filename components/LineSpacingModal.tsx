'use client';

import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { SpinInput } from './SpinInput';
import {
  clampLineHeight,
  clampParagraphSpacingPt,
  DEFAULT_PARAGRAPH_FORMAT,
  LINE_HEIGHT_OPTIONS,
  PARAGRAPH_SPACING_MAX_PT,
  PARAGRAPH_SPACING_MIN_PT,
  QUICK_LINE_HEIGHTS,
  type ParagraphFormatValues,
} from '@/lib/documentLineSpacing';
import { getActiveParagraphFormat, setParagraphFormat } from '@/lib/editorExtensions';

interface LineSpacingModalProps {
  open: boolean;
  editor: Editor | null;
  onClose: () => void;
}

type LinePreset = 'preset' | 'custom';

export function LineSpacingModal({ open, editor, onClose }: LineSpacingModalProps) {
  const [draft, setDraft] = useState<ParagraphFormatValues>(DEFAULT_PARAGRAPH_FORMAT);
  const [lineMode, setLineMode] = useState<LinePreset>('preset');
  const [customLineHeight, setCustomLineHeight] = useState('1.5');

  useEffect(() => {
    if (!open || !editor) return;
    const current = getActiveParagraphFormat(editor);
    setDraft(current);
    const isPreset = QUICK_LINE_HEIGHTS.some((o) => o.value === current.lineHeight);
    setLineMode(isPreset ? 'preset' : 'custom');
    setCustomLineHeight(current.lineHeight);
  }, [open, editor]);

  if (!open) return null;

  const resolvedLineHeight =
    lineMode === 'custom' ? String(clampLineHeight(Number(customLineHeight) || 1)) : draft.lineHeight;

  const handleOk = () => {
    if (!editor) return;
    setParagraphFormat(editor, {
      lineHeight: resolvedLineHeight,
      marginTopPt: draft.marginTopPt,
      marginBottomPt: draft.marginBottomPt,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <div
        className="bg-[#f0f0f0] rounded-lg shadow-2xl border border-slate-400 w-full max-w-md overflow-hidden"
        role="dialog"
        aria-labelledby="line-spacing-title"
      >
        <div className="bg-white px-5 py-4 border-b border-slate-300">
          <h2 id="line-spacing-title" className="text-base font-semibold text-slate-800">
            Spasi Baris dan Paragraf
          </h2>
          <p className="text-xs text-slate-500 mt-1">Atur spasi baris dan jarak sebelum/sesudah paragraf aktif.</p>
        </div>

        <div className="px-5 py-4 space-y-4 bg-white">
          <div className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-3 items-center">
            <label className="text-sm text-slate-700" htmlFor="line-spacing-preset">
              Spasi baris
            </label>
            <select
              id="line-spacing-preset"
              value={lineMode === 'custom' ? 'custom' : draft.lineHeight}
              onChange={(e) => {
                const v = e.target.value;
                if (v === 'custom') {
                  setLineMode('custom');
                  setCustomLineHeight(draft.lineHeight);
                } else {
                  setLineMode('preset');
                  setDraft((d) => ({ ...d, lineHeight: v }));
                }
              }}
              className="h-8 border border-slate-300 rounded px-2 text-sm bg-white"
            >
              {LINE_HEIGHT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
              <option value="custom">Kustom…</option>
            </select>

            {lineMode === 'custom' && (
              <>
                <span className="text-sm text-slate-700">Pada</span>
                <SpinInput
                  label=""
                  value={Number(customLineHeight) || 1}
                  onChange={(n) => setCustomLineHeight(String(clampLineHeight(n)))}
                  min={0.5}
                  max={5}
                  step={0.05}
                  unit="×"
                  decimals={2}
                />
              </>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4 grid grid-cols-2 gap-4">
            <SpinInput
              label="Sebelum"
              value={draft.marginTopPt}
              onChange={(n) =>
                setDraft((d) => ({ ...d, marginTopPt: clampParagraphSpacingPt(n) }))
              }
              min={PARAGRAPH_SPACING_MIN_PT}
              max={PARAGRAPH_SPACING_MAX_PT}
              step={1}
              unit="pt"
              decimals={0}
            />
            <SpinInput
              label="Sesudah"
              value={draft.marginBottomPt}
              onChange={(n) =>
                setDraft((d) => ({ ...d, marginBottomPt: clampParagraphSpacingPt(n) }))
              }
              min={PARAGRAPH_SPACING_MIN_PT}
              max={PARAGRAPH_SPACING_MAX_PT}
              step={1}
              unit="pt"
              decimals={0}
            />
          </div>

          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm leading-relaxed" style={{ lineHeight: resolvedLineHeight, marginTop: draft.marginTopPt ? `${draft.marginTopPt}pt` : undefined, marginBottom: draft.marginBottomPt ? `${draft.marginBottomPt}pt` : undefined }}>
            Contoh paragraf dengan pengaturan spasi yang dipilih. Teks ini hanya pratinjau di dalam dialog.
          </div>
        </div>

        <div className="bg-[#f0f0f0] px-4 py-3 border-t border-slate-300 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-sm border border-slate-300 rounded bg-white hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleOk}
            disabled={!editor}
            className="px-5 py-1.5 text-sm rounded bg-[#2563eb] text-white hover:bg-blue-700 font-medium disabled:opacity-40"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
