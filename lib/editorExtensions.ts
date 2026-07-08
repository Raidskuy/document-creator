import { Extension } from '@tiptap/core';
import type { Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import { TextStyle } from '@tiptap/extension-text-style';
import { FontFamily } from '@tiptap/extension-font-family';
import { Table, TableRow, TableCell, TableHeader } from '@tiptap/extension-table';
import { BORDERLESS_TABLE_CLASS } from './borderlessTable';
import { DocumentTableView } from './documentTableView';
import { DEFAULT_FONT_SIZE } from './documentFonts';
import { DEFAULT_LINE_HEIGHT, formatPt, parsePt, type ParagraphFormatValues } from './documentLineSpacing';

/** Spasi baris & paragraf pada paragraph & heading */
export const LineHeight = Extension.create({
  name: 'lineHeight',
  addOptions() {
    return {
      types: ['paragraph', 'heading'] as const,
    };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element) => element.style.lineHeight || null,
            renderHTML: (attributes) => {
              if (!attributes.lineHeight) return {};
              return { style: `line-height: ${attributes.lineHeight}` };
            },
          },
          marginTop: {
            default: null,
            parseHTML: (element) => element.style.marginTop || null,
            renderHTML: (attributes) => {
              if (!attributes.marginTop) return {};
              return { style: `margin-top: ${attributes.marginTop}` };
            },
          },
          marginBottom: {
            default: null,
            parseHTML: (element) => element.style.marginBottom || null,
            renderHTML: (attributes) => {
              if (!attributes.marginBottom) return {};
              return { style: `margin-bottom: ${attributes.marginBottom}` };
            },
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setLineHeight:
        (lineHeight: string) =>
        ({ commands }) =>
          this.options.types
            .map((type: (typeof this.options.types)[number]) =>
              commands.updateAttributes(type, { lineHeight }),
            )
            .some((response: boolean) => response),
      unsetLineHeight:
        () =>
        ({ commands }) =>
          this.options.types
            .map((type: (typeof this.options.types)[number]) =>
              commands.updateAttributes(type, { lineHeight: null }),
            )
            .some((response: boolean) => response),
    };
  },
});

/** Ukuran font via mark textStyle (pt) */
export const FontSize = Extension.create({
  name: 'fontSize',
  addOptions() {
    return { types: ['textStyle'] as const };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => element.style.fontSize || null,
            renderHTML: (attributes) => {
              if (!attributes.fontSize) return {};
              return { style: `font-size: ${attributes.fontSize}` };
            },
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setFontSize:
        (fontSize: string) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize }).run(),
      unsetFontSize:
        () =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    };
  },
});

/** Tab seperti Word — sisipkan karakter tab (jarak tetap via tab-size CSS) */
export const TabHandler = Extension.create({
  name: 'tabHandler',
  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (this.editor.isActive('table')) return false;
        return this.editor.commands.insertContent('\t');
      },
      'Shift-Tab': () => {
        if (this.editor.isActive('table')) return false;
        return true;
      },
    };
  },
});

/** Tabel dengan varian bergaris / tanpa garis (label ： nilai) */
const DocumentTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      tableVariant: {
        default: 'bordered',
        parseHTML: (element) => {
          if (element.getAttribute('data-table-variant') === 'borderless') return 'borderless';
          if (element.classList.contains(BORDERLESS_TABLE_CLASS)) return 'borderless';
          return 'bordered';
        },
        renderHTML: (attributes) => {
          if (attributes.tableVariant === 'borderless') {
            return {
              'data-table-variant': 'borderless',
              class: `doc-table ${BORDERLESS_TABLE_CLASS}`,
            };
          }
          return {
            'data-table-variant': 'bordered',
            class: 'doc-table',
          };
        },
      },
    };
  },
});

/** Pertahankan class pada sel tabel (col-label-1, col-colon, dll.) */
const TableCellClassSupport = Extension.create({
  name: 'tableCellClassSupport',
  addGlobalAttributes() {
    return [
      {
        types: ['tableCell', 'tableHeader'],
        attributes: {
          class: {
            default: null,
            parseHTML: (element) => element.getAttribute('class'),
            renderHTML: (attributes) => {
              if (!attributes.class) return {};
              return { class: attributes.class };
            },
          },
        },
      },
    ];
  },
});

export function createEditorExtensions(placeholder: string) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
    }),
    Placeholder.configure({ placeholder }),
    TextStyle,
    FontFamily,
    FontSize,
    LineHeight,
    TextAlign.configure({
      types: ['heading', 'paragraph', 'tableCell', 'tableHeader'],
    }),
    Underline,
    Highlight.configure({ multicolor: false }),
    TabHandler,
    TableCellClassSupport,
    DocumentTable.configure({
      resizable: true,
      renderWrapper: true,
      handleWidth: 14,
      cellMinWidth: 36,
      lastColumnResizable: false,
      View: DocumentTableView,
      HTMLAttributes: { class: 'doc-table' },
    }),
    TableRow,
    TableHeader.configure({
      HTMLAttributes: {
        style: 'white-space: normal; word-wrap: break-word; vertical-align: top;',
      },
    }),
    TableCell.configure({
      HTMLAttributes: {
        style: 'white-space: normal; word-wrap: break-word; vertical-align: top;',
      },
    }),
  ];
}

export function insertTab(editor: { chain: () => { focus: () => { insertContent: (c: string) => { run: () => boolean } } } }) {
  editor.chain().focus().insertContent('\t').run();
}

export function insertTable(
  editor: {
    chain: () => {
      focus: () => {
        insertTable: (o: { rows: number; cols: number; withHeaderRow: boolean }) => { run: () => boolean };
      };
    };
  },
  rows = 3,
  cols = 3,
  withHeaderRow = true,
) {
  editor.chain().focus().insertTable({ rows, cols, withHeaderRow }).run();
}

export function setFontFamily(editor: Editor, fontFamily: string) {
  editor.chain().focus().setFontFamily(fontFamily).run();
}

export function setFontSize(editor: Editor, sizePt: string) {
  const value = sizePt.endsWith('pt') ? sizePt : `${sizePt}pt`;
  editor.chain().focus().setMark('textStyle', { fontSize: value }).run();
}

export function getActiveFontSize(editor: Editor): string {
  const raw = (editor.getAttributes('textStyle').fontSize as string) || DEFAULT_FONT_SIZE;
  return raw.replace(/pt$/i, '');
}

export function getActiveFontFamily(editor: Editor): string {
  return (editor.getAttributes('textStyle').fontFamily as string) || '';
}

export function setLineHeight(editor: Editor, lineHeight: string) {
  editor.chain().focus().setLineHeight(lineHeight).run();
}

function readActiveBlockAttrs(editor: Editor) {
  for (const type of ['paragraph', 'heading'] as const) {
    if (editor.isActive(type)) {
      return editor.getAttributes(type) as {
        lineHeight?: string | null;
        marginTop?: string | null;
        marginBottom?: string | null;
      };
    }
  }
  return null;
}

export function getActiveParagraphFormat(editor: Editor): ParagraphFormatValues {
  const attrs = readActiveBlockAttrs(editor);
  if (!attrs) return { lineHeight: DEFAULT_LINE_HEIGHT, marginTopPt: 0, marginBottomPt: 0 };
  return {
    lineHeight: (attrs.lineHeight as string) || DEFAULT_LINE_HEIGHT,
    marginTopPt: parsePt(attrs.marginTop),
    marginBottomPt: parsePt(attrs.marginBottom),
  };
}

export function getActiveLineHeight(editor: Editor): string {
  return getActiveParagraphFormat(editor).lineHeight;
}

function updateActiveBlockAttrs(editor: Editor, patch: Record<string, string | null>) {
  for (const type of ['paragraph', 'heading'] as const) {
    if (editor.isActive(type)) {
      editor.chain().focus().updateAttributes(type, patch).run();
      return;
    }
  }
  editor.chain().focus().updateAttributes('paragraph', patch).run();
}

export function setParagraphFormat(editor: Editor, values: ParagraphFormatValues) {
  updateActiveBlockAttrs(editor, {
    lineHeight: values.lineHeight,
    marginTop: values.marginTopPt > 0 ? formatPt(values.marginTopPt) : null,
    marginBottom: values.marginBottomPt > 0 ? formatPt(values.marginBottomPt) : null,
  });
}

export function addSpaceBeforeParagraph(editor: Editor, stepPt = 12) {
  const { marginTopPt } = getActiveParagraphFormat(editor);
  updateActiveBlockAttrs(editor, { marginTop: formatPt(marginTopPt + stepPt) });
}

export function removeSpaceAfterParagraph(editor: Editor) {
  updateActiveBlockAttrs(editor, { marginBottom: null });
}

export { insertBorderlessTable, insertBiodataTable, insertFieldRowTable, insertTwoColumnFieldGrid, isTableBorderless, toggleTableBorderless } from './borderlessTable';
export { addColumnToCurrentRow, canAddColumnToCurrentRow, splitTableIntoStackedTables } from './tableRowOps';
