import { TableView } from '@tiptap/extension-table';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { EditorView } from '@tiptap/pm/view';
import { BORDERLESS_TABLE_CLASS } from './borderlessTable';

/** Sinkronkan class & data-* ke elemen <table> DOM (TableView bawaan tidak melakukan ini). */
export function syncTableVariantDom(table: HTMLTableElement, node: ProseMirrorNode) {
  const variant = (node.attrs.tableVariant as string | undefined) ?? 'bordered';
  const isBorderless = variant === 'borderless';

  table.classList.add('doc-table');
  table.classList.toggle(BORDERLESS_TABLE_CLASS, isBorderless);
  table.setAttribute('data-table-variant', variant);

  const wrapper = table.parentElement;
  if (wrapper?.classList.contains('tableWrapper')) {
    wrapper.classList.toggle('tableWrapper--borderless', isBorderless);
  }
}

/**
 * TableView kustom — sync class borderless + biarkan TipTap mengatur lebar kolom via colwidth.
 */
export class DocumentTableView extends TableView {
  constructor(
    node: ProseMirrorNode,
    cellMinWidth: number,
    view?: EditorView,
    HTMLAttributes: Record<string, unknown> = {},
  ) {
    super(node, cellMinWidth, view, HTMLAttributes);
    syncTableVariantDom(this.table, node);
  }

  update(node: ProseMirrorNode) {
    if (!super.update(node)) return false;
    syncTableVariantDom(this.table, node);
    return true;
  }
}
