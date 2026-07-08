'use client';

import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Braces,
  Columns2,
  Heading1,
  Heading2,
  Highlighter,
  IndentIncrease,
  Italic,
  List,
  ListOrdered,
  Minus,
  Plus,
  Redo,
  Strikethrough,
  Table2,
  TableProperties,
  Trash2,
  UserRound,
  Underline,
  Undo,
} from 'lucide-react';
import clsx from 'clsx';
import {
  getActiveFontFamily,
  getActiveFontSize,
  insertBiodataTable,
  insertFieldRowTable,
  insertTab,
  insertTwoColumnFieldGrid,
  isTableBorderless,
  setFontFamily,
  setFontSize,
  splitTableIntoStackedTables,
  toggleTableBorderless,
} from '@/lib/editorExtensions';
import { DOCUMENT_FONTS, FONT_SIZES_PT, fontFamilyById } from '@/lib/documentFonts';
import { addColumnToCurrentRow, canAddColumnToCurrentRow } from '@/lib/tableRowOps';
import { LineSpacingMenu } from './LineSpacingMenu';
import { TableInsertModal } from './TableInsertModal';

interface EditorToolbarProps {
  editor: Editor | null;
  onInsertVariable: () => void;
  disabled?: boolean;
}

function ToolBtn({
  onClick,
  active,
  disabled,
  title,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={clsx(
        'p-1.5 rounded-md transition-colors disabled:opacity-40',
        active ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100',
      )}
    >
      {children}
    </button>
  );
}

function TableToolBtn({
  onClick,
  disabled,
  title,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function matchFontId(activeFamily: string): string {
  const lower = activeFamily.toLowerCase();
  if (
    lower.includes('yu gothic') ||
    lower.includes('yugothic') ||
    lower.includes('meiryo') ||
    lower.includes('hiragino')
  ) {
    return 'yu-gothic';
  }
  return 'aptos';
}

export function EditorToolbar({ editor, onInsertVariable, disabled }: EditorToolbarProps) {
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [, bump] = useState(0);

  useEffect(() => {
    if (!editor) return;
    const refresh = () => bump((n) => n + 1);
    editor.on('selectionUpdate', refresh);
    editor.on('transaction', refresh);
    return () => {
      editor.off('selectionUpdate', refresh);
      editor.off('transaction', refresh);
    };
  }, [editor]);

  if (!editor) return null;

  const off = disabled ?? false;
  const inTable = editor.isActive('table');
  const tableBorderless = inTable && isTableBorderless(editor);
  const canAddRowColumn = inTable && canAddColumnToCurrentRow(editor);
  const activeFontId = matchFontId(getActiveFontFamily(editor));
  const activeSize = getActiveFontSize(editor);

  return (
    <>
      <div className="flex flex-col border-b border-slate-200 bg-white">
        <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5">
          <ToolBtn title="Undo" disabled={off || !editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>
            <Undo size={16} />
          </ToolBtn>
          <ToolBtn title="Redo" disabled={off || !editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>
            <Redo size={16} />
          </ToolBtn>

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <label className="flex items-center gap-1 text-xs text-slate-600">
            <span className="sr-only">Font</span>
            <select
              value={activeFontId}
              disabled={off}
              onChange={(e) => setFontFamily(editor, fontFamilyById(e.target.value))}
              className="h-8 max-w-[11rem] border border-slate-200 rounded-md px-2 text-xs bg-white"
              title="Jenis font"
            >
              {DOCUMENT_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1 text-xs text-slate-600">
            <span className="sr-only">Ukuran</span>
            <select
              value={activeSize}
              disabled={off}
              onChange={(e) => setFontSize(editor, e.target.value)}
              className="h-8 w-[4.5rem] border border-slate-200 rounded-md px-2 text-xs bg-white"
              title="Ukuran font (pt)"
            >
              {FONT_SIZES_PT.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <span className="text-slate-400">pt</span>
          </label>

          <LineSpacingMenu editor={editor} disabled={off} />

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <ToolBtn
            title="Heading 1"
            active={editor.isActive('heading', { level: 1 })}
            disabled={off}
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          >
            <Heading1 size={16} />
          </ToolBtn>
          <ToolBtn
            title="Heading 2"
            active={editor.isActive('heading', { level: 2 })}
            disabled={off}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 size={16} />
          </ToolBtn>

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <ToolBtn title="Bold" active={editor.isActive('bold')} disabled={off} onClick={() => editor.chain().focus().toggleBold().run()}>
            <Bold size={16} />
          </ToolBtn>
          <ToolBtn title="Italic" active={editor.isActive('italic')} disabled={off} onClick={() => editor.chain().focus().toggleItalic().run()}>
            <Italic size={16} />
          </ToolBtn>
          <ToolBtn title="Underline" active={editor.isActive('underline')} disabled={off} onClick={() => editor.chain().focus().toggleUnderline().run()}>
            <Underline size={16} />
          </ToolBtn>
          <ToolBtn title="Strikethrough" active={editor.isActive('strike')} disabled={off} onClick={() => editor.chain().focus().toggleStrike().run()}>
            <Strikethrough size={16} />
          </ToolBtn>
          <ToolBtn title="Highlight" active={editor.isActive('highlight')} disabled={off} onClick={() => editor.chain().focus().toggleHighlight().run()}>
            <Highlighter size={16} />
          </ToolBtn>

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <ToolBtn title="Align left" active={editor.isActive({ textAlign: 'left' })} disabled={off} onClick={() => editor.chain().focus().setTextAlign('left').run()}>
            <AlignLeft size={16} />
          </ToolBtn>
          <ToolBtn title="Align center" active={editor.isActive({ textAlign: 'center' })} disabled={off} onClick={() => editor.chain().focus().setTextAlign('center').run()}>
            <AlignCenter size={16} />
          </ToolBtn>
          <ToolBtn title="Align right" active={editor.isActive({ textAlign: 'right' })} disabled={off} onClick={() => editor.chain().focus().setTextAlign('right').run()}>
            <AlignRight size={16} />
          </ToolBtn>
          <ToolBtn title="Justify" active={editor.isActive({ textAlign: 'justify' })} disabled={off} onClick={() => editor.chain().focus().setTextAlign('justify').run()}>
            <AlignJustify size={16} />
          </ToolBtn>

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <ToolBtn title="Bullet list" active={editor.isActive('bulletList')} disabled={off} onClick={() => editor.chain().focus().toggleBulletList().run()}>
            <List size={16} />
          </ToolBtn>
          <ToolBtn title="Numbered list" active={editor.isActive('orderedList')} disabled={off} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
            <ListOrdered size={16} />
          </ToolBtn>

          <ToolBtn
            title="Tab — jarak seperti Word (atau tombol Tab di keyboard)"
            disabled={off || inTable}
            onClick={() => insertTab(editor)}
          >
            <IndentIncrease size={16} />
          </ToolBtn>

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <ToolBtn
            title="Sisipkan tabel — pilih baris & kolom"
            disabled={off}
            onClick={() => setTableModalOpen(true)}
          >
            <Table2 size={16} />
          </ToolBtn>

          <ToolBtn
            title="Baris Label ： Nilai (3 kolom tanpa garis)"
            disabled={off}
            onClick={() => insertFieldRowTable(editor)}
          >
            <TableProperties size={16} />
          </ToolBtn>

          <button
            type="button"
            disabled={off}
            title="Sisipkan blok biodata (2 kolom — seperti surat tanggungan)"
            onClick={() => insertBiodataTable(editor)}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-40"
          >
            <UserRound size={14} />
            Biodata
          </button>

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <button
            type="button"
            disabled={off}
            title="Sisipkan variabel {{nama}}"
            onClick={onInsertVariable}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-sm font-medium text-violet-700 bg-violet-50 hover:bg-violet-100 disabled:opacity-40"
          >
            <Braces size={15} />
            Variabel
          </button>
        </div>

        {inTable && (
          <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-blue-50/80 border-t border-blue-100">
            <span className="text-xs font-semibold text-blue-800 shrink-0">Tabel</span>

            <TableToolBtn title="Tambah baris di bawah" disabled={off} onClick={() => editor.chain().focus().addRowAfter().run()}>
              <Plus size={12} /> Baris
            </TableToolBtn>
            <TableToolBtn title="Hapus baris ini" disabled={off} onClick={() => editor.chain().focus().deleteRow().run()}>
              <Minus size={12} /> Baris
            </TableToolBtn>

            <TableToolBtn
              title="Tambah kolom pada baris ini saja (di kanan sel aktif)"
              disabled={off || !canAddRowColumn}
              onClick={() => addColumnToCurrentRow(editor)}
            >
              <Columns2 size={12} /> Kolom baris ini
            </TableToolBtn>

            <TableToolBtn title="Tambah kolom di kanan (seluruh tabel)" disabled={off} onClick={() => editor.chain().focus().addColumnAfter().run()}>
              <Plus size={12} /> Kolom
            </TableToolBtn>
            <TableToolBtn title="Hapus kolom ini" disabled={off} onClick={() => editor.chain().focus().deleteColumn().run()}>
              <Minus size={12} /> Kolom
            </TableToolBtn>

            <TableToolBtn
              title={tableBorderless ? 'Tampilkan garis tabel' : 'Tanpa garis (Label ： Nilai)'}
              disabled={off}
              onClick={() => toggleTableBorderless(editor)}
            >
              <TableProperties size={12} />
              {tableBorderless ? 'Bergaris' : 'Tanpa garis'}
            </TableToolBtn>

            <TableToolBtn
              title="Grid 2 kolom sederhana (Nama / Jenis Kelamin)"
              disabled={off}
              onClick={() => insertTwoColumnFieldGrid(editor)}
            >
              <Plus size={12} /> Grid 2 kolom
            </TableToolBtn>

            <TableToolBtn
              title="Blok biodata lengkap (layout surat)"
              disabled={off}
              onClick={() => insertBiodataTable(editor)}
            >
              <UserRound size={12} /> Biodata
            </TableToolBtn>

            <TableToolBtn
              title="Pisahkan tiap baris jadi tabel sendiri — resize kolom per baris tidak saling geser"
              disabled={off}
              onClick={() => splitTableIntoStackedTables(editor)}
            >
              <Columns2 size={12} /> Pisah baris
            </TableToolBtn>

            <span className="text-xs text-blue-800/80 hidden sm:inline ml-1">
              Garis antar kolom (TipTap, 2 kolom saja) · ujung kanan tabel (lebar total) · garis bawah (tinggi)
            </span>

            <TableToolBtn
              title="Hapus seluruh tabel"
              disabled={off}
              onClick={() => editor.chain().focus().deleteTable().run()}
            >
              <Trash2 size={12} /> Hapus
            </TableToolBtn>
          </div>
        )}
      </div>

      <TableInsertModal
        open={tableModalOpen}
        editor={editor}
        onClose={() => setTableModalOpen(false)}
      />
    </>
  );
}
