'use client';

import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import { useEffect, useState } from 'react';
import { FilePlus, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import {
  getPagePaddingCss,
  getPaperDimensionsPx,
  mmToPx,
  resolvePaperSize,
} from '@/lib/paperSizes';
import type { CustomPaperSize, DocumentMargins, DocumentPage, GutterPosition } from '@/lib/types';
import { DEFAULT_PAGE_GAP_MM } from '@/lib/types';
import { createEditorExtensions } from '@/lib/editorExtensions';
import { useTableAutoRowHeight, useTableRowResize, useTableContentWidthClamp } from '@/lib/useTableRowResize';
import { EditorToolbar } from './EditorToolbar';

interface DocumentEditorPaneProps {
  paperSizeId: string;
  customPaper?: CustomPaperSize | null;
  margins: DocumentMargins;
  gutterMm?: number;
  gutterPosition?: GutterPosition;
  pageGapMm?: number;
  pages: DocumentPage[];
  activePageId: string;
  scale: number;
  onSelectPage: (pageId: string) => void;
  onUpdatePage: (pageId: string, html: string) => void;
  onAddPage: () => void;
  onDeletePage: (pageId: string) => void;
  onInsertVariable: () => void;
  onEditorReady?: (insertFn: (varName: string) => void) => void;
}

function PageEditor({
  page,
  isActive,
  paperSizeId,
  customPaper,
  margins,
  gutterMm,
  gutterPosition,
  scale,
  onFocus,
  onChange,
  onRegisterEditor,
}: {
  page: DocumentPage;
  isActive: boolean;
  paperSizeId: string;
  customPaper?: CustomPaperSize | null;
  margins: DocumentMargins;
  gutterMm: number;
  gutterPosition: GutterPosition;
  scale: number;
  onFocus: () => void;
  onChange: (html: string) => void;
  onRegisterEditor: (editor: Editor | null) => void;
}) {
  const paper = resolvePaperSize(paperSizeId, customPaper);
  const { widthPx, heightPx } = getPaperDimensionsPx(paper);
  const padding = getPagePaddingCss(margins, gutterMm, gutterPosition);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: createEditorExtensions(
      isActive ? 'Mulai mengetik… (Tab = jarak, tombol tabel di toolbar)' : 'Klik untuk mengedit halaman ini',
    ),
    content: page.html,
    editable: isActive,
    editorProps: {
      attributes: {
        class: 'doc-editor-content outline-none',
        spellcheck: 'true',
      },
    },
    onUpdate: ({ editor: ed }) => onChange(ed.getHTML()),
    onFocus: () => onFocus(),
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(isActive);
  }, [editor, isActive]);

  useEffect(() => {
    if (!editor) return;
    if (isActive) onRegisterEditor(editor);
    return () => {
      if (isActive) onRegisterEditor(null);
    };
  }, [editor, isActive, onRegisterEditor]);

  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if (page.html !== current) {
      editor.commands.setContent(page.html, { emitUpdate: false });
    }
  }, [editor, page.html]);

  useTableRowResize(editor, isActive);
  useTableAutoRowHeight(editor, isActive);
  useTableContentWidthClamp(editor, isActive);

  return (
    <div
      className="doc-paper-wrapper"
      style={{
        width: widthPx * scale,
        height: heightPx * scale,
        position: 'relative',
        flexShrink: 0,
      }}
      onClick={onFocus}
    >
      <div
        data-page-id={page.id}
        className={clsx(
          'doc-paper doc-paper-page bg-white shadow-lg transition-shadow',
          isActive ? 'ring-2 ring-blue-400 ring-offset-2' : 'hover:shadow-xl cursor-pointer',
        )}
        style={{
          width: widthPx,
          height: heightPx,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        <div
          className="doc-editor-root h-full w-full overflow-hidden relative box-border"
          style={{ padding }}
        >
          <div
            className="doc-margin-guide pointer-events-none absolute inset-0 z-10"
            aria-hidden
          />
          <EditorContent editor={editor} className="h-full w-full relative z-0" />
        </div>
      </div>
    </div>
  );
}

export function DocumentEditorPane({
  paperSizeId,
  customPaper,
  margins,
  gutterMm = 0,
  gutterPosition = 'left',
  pageGapMm = DEFAULT_PAGE_GAP_MM,
  pages,
  activePageId,
  scale,
  onSelectPage,
  onUpdatePage,
  onAddPage,
  onDeletePage,
  onInsertVariable,
  onEditorReady,
}: DocumentEditorPaneProps) {
  const [activeEditor, setActiveEditor] = useState<Editor | null>(null);
  const pageGapPx = mmToPx(pageGapMm);

  useEffect(() => {
    setActiveEditor(null);
  }, [activePageId]);

  useEffect(() => {
    if (!onEditorReady) return;
    onEditorReady((varName: string) => {
      if (!activeEditor) return;
      activeEditor
        .chain()
        .focus()
        .insertContent(
          `<span class="template-var" data-var="${varName}">{{${varName}}}</span>&nbsp;`,
        )
        .run();
    });
  }, [onEditorReady, activeEditor]);

  return (
    <div className="flex flex-col h-full min-h-0">
      <EditorToolbar editor={activeEditor} onInsertVariable={onInsertVariable} />

      <div className="flex items-center gap-2 px-4 py-2 bg-white border-b border-slate-100 overflow-x-auto shrink-0">
        {pages.map((page, i) => (
          <button
            key={page.id}
            type="button"
            onClick={() => onSelectPage(page.id)}
            className={clsx(
              'shrink-0 px-3 py-1 rounded-md text-sm font-medium transition-colors',
              page.id === activePageId
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
            )}
          >
            Halaman {i + 1}
          </button>
        ))}
        <button
          type="button"
          onClick={onAddPage}
          className="shrink-0 flex items-center gap-1 px-3 py-1 rounded-md text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200"
        >
          <FilePlus size={14} />
          Tambah Halaman
        </button>
        {pages.length > 1 && (
          <button
            type="button"
            onClick={() => onDeletePage(activePageId)}
            className="shrink-0 flex items-center gap-1 px-3 py-1 rounded-md text-sm text-red-600 hover:bg-red-50 ml-auto"
            title="Hapus halaman aktif"
          >
            <Trash2 size={14} />
            Hapus Halaman
          </button>
        )}
      </div>

      <div
        id="document-print-area"
        className="flex-1 overflow-y-auto overflow-x-hidden bg-slate-200/80 p-6 flex flex-col items-center"
      >
        {pages.map((page, i) => (
          <div
            key={page.id}
            style={{ marginBottom: i < pages.length - 1 ? pageGapPx * scale : 0 }}
          >
            <p className="text-xs text-slate-500 text-center mb-2 font-medium print:hidden">
              Halaman {i + 1}
            </p>
            <PageEditor
              page={page}
              isActive={page.id === activePageId}
              paperSizeId={paperSizeId}
              customPaper={customPaper}
              margins={margins}
              gutterMm={gutterMm}
              gutterPosition={gutterPosition}
              scale={scale}
              onFocus={() => onSelectPage(page.id)}
              onChange={(html) => onUpdatePage(page.id, html)}
              onRegisterEditor={(ed) => {
                if (page.id === activePageId) setActiveEditor(ed);
              }}
            />
          </div>
        ))}

        <button
          type="button"
          onClick={onAddPage}
          className="mt-6 flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-slate-300 text-slate-500 hover:border-emerald-400 hover:text-emerald-700 hover:bg-emerald-50/50 transition-colors print:hidden"
        >
          <FilePlus size={18} />
          Tambah Halaman
        </button>
      </div>
    </div>
  );
}
