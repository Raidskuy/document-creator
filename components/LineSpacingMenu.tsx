'use client';

import { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlignVerticalSpaceAround,
  ArrowDownFromLine,
  ArrowUpFromLine,
  ChevronDown,
} from 'lucide-react';
import clsx from 'clsx';
import {
  addSpaceBeforeParagraph,
  getActiveLineHeight,
  removeSpaceAfterParagraph,
  setLineHeight,
} from '@/lib/editorExtensions';
import { PARAGRAPH_SPACE_STEP_PT, QUICK_LINE_HEIGHTS, normalizeLineHeight } from '@/lib/documentLineSpacing';
import { LineSpacingModal } from './LineSpacingModal';

interface LineSpacingMenuProps {
  editor: Editor;
  disabled?: boolean;
}

export function LineSpacingMenu({ editor, disabled }: LineSpacingMenuProps) {
  const [open, setOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const active = normalizeLineHeight(getActiveLineHeight(editor));

  const applyLineHeight = (value: string) => {
    setLineHeight(editor, value);
    setOpen(false);
  };

  return (
    <>
      <div ref={rootRef} className="relative">
        <button
          type="button"
          disabled={disabled}
          title="Spasi baris dan paragraf"
          onClick={() => setOpen((v) => !v)}
          className={clsx(
            'flex items-center gap-0.5 h-8 px-1.5 rounded-md border border-transparent transition-colors disabled:opacity-40',
            open ? 'bg-blue-100 text-blue-700 border-blue-200' : 'text-slate-600 hover:bg-slate-100',
          )}
        >
          <AlignVerticalSpaceAround size={16} />
          <ChevronDown size={12} className="opacity-60" />
        </button>

        {open && (
          <div className="absolute left-0 top-full mt-1 z-50 min-w-[15rem] rounded-md border border-slate-200 bg-white shadow-lg py-1 text-sm">
            {QUICK_LINE_HEIGHTS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => applyLineHeight(o.value)}
                className={clsx(
                  'w-full text-left px-4 py-1.5 hover:bg-slate-100',
                  active === o.value && 'bg-blue-50 text-blue-700 font-medium',
                )}
              >
                {o.label}
              </button>
            ))}

            <div className="my-1 border-t border-slate-200" />

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setModalOpen(true);
              }}
              className="w-full text-left px-4 py-1.5 hover:bg-slate-100 text-slate-800"
            >
              Opsi Spasi Baris…
            </button>

            <div className="my-1 border-t border-slate-200" />

            <button
              type="button"
              onClick={() => {
                addSpaceBeforeParagraph(editor, PARAGRAPH_SPACE_STEP_PT);
                setOpen(false);
              }}
              className="w-full text-left px-4 py-2 hover:bg-slate-100 flex items-center gap-2 text-slate-800"
            >
              <ArrowDownFromLine size={15} className="text-slate-500 shrink-0" />
              Tambah Spasi Sebelum Paragraf
            </button>
            <button
              type="button"
              onClick={() => {
                removeSpaceAfterParagraph(editor);
                setOpen(false);
              }}
              className="w-full text-left px-4 py-2 hover:bg-slate-100 flex items-center gap-2 text-slate-800"
            >
              <ArrowUpFromLine size={15} className="text-slate-500 shrink-0" />
              Hapus Spasi Setelah Paragraf
            </button>
          </div>
        )}
      </div>

      <LineSpacingModal open={modalOpen} editor={editor} onClose={() => setModalOpen(false)} />
    </>
  );
}
