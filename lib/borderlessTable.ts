import type { Editor } from '@tiptap/react';

export const BORDERLESS_TABLE_CLASS = 'doc-borderless-table';

function cellHtml(
  tag: 'td' | 'th',
  style: string,
  content = '<br>',
  extraAttrs: Record<string, string | number> = {},
) {
  const attrs = Object.entries(extraAttrs)
    .map(([key, value]) => `${key}="${value}"`)
    .join(' ');
  const attrStr = attrs ? ` ${attrs}` : '';
  return `<${tag} style="${style}"${attrStr}><p>${content}</p></${tag}>`;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function lcm(a: number, b: number): number {
  return (a * b) / gcd(a, b);
}

/** Lebar grid seragam agar TipTap/ProseMirror menerima baris dengan jumlah sel berbeda (via colspan). */
export function gridColsFromRowCounts(counts: number[]): number {
  return counts.reduce((acc, n) => lcm(acc, n), 1);
}

function fieldColStyle(col: number, cols: number): string {
  const base = 'vertical-align:top;border:none;';
  if (cols !== 3) return base;
  if (col === 1) return `${base}text-align:center;`;
  return base;
}

/** HTML tabel tanpa garis — titik dua sejajar, teks wrap di kolom nilai */
export function buildBorderlessTableHtml(
  rows: number,
  cols: number,
  withHeaderRow = false,
): string {
  let html = `<table class="doc-table ${BORDERLESS_TABLE_CLASS}" data-table-variant="borderless"><tbody>`;

  for (let r = 0; r < rows; r++) {
    html += '<tr>';
    for (let c = 0; c < cols; c++) {
      const tag = withHeaderRow && r === 0 ? 'th' : 'td';
      const style = fieldColStyle(c, cols);
      const content =
        cols === 3 && c === 1 && (!withHeaderRow || r > 0) ? '：' : '<br>';
      html += cellHtml(tag, style, content);
    }
    html += '</tr>';
  }

  html += '</tbody></table>';
  return html;
}

/**
 * Tabel tanpa garis — tiap baris jadi tabel terpisah agar resize kolom per baris independen.
 */
export function buildVariableRowBorderlessTableHtml(
  colsPerRow: number[],
  withHeaderRow = false,
) {
  let html = '';

  colsPerRow.forEach((cellCount, rowIndex) => {
    html += `<table class="doc-table ${BORDERLESS_TABLE_CLASS}" data-table-variant="borderless"><tbody><tr>`;
    for (let c = 0; c < cellCount; c += 1) {
      const tag = withHeaderRow && rowIndex === 0 ? 'th' : 'td';
      const style = fieldColStyle(c, cellCount === 3 ? 3 : 0) || 'vertical-align:top;border:none;';
      const content =
        cellCount === 3 && c === 1 && (!withHeaderRow || rowIndex > 0) ? '：' : '<br>';
      html += cellHtml(tag, style, content);
    }
    html += '</tr></tbody></table>';
  });

  return html;
}

/** Satu baris 3 kolom: Label ： Nilai */
export function buildFieldRowHtml(label = 'Label', value = 'Isi') {
  return `<table class="doc-table ${BORDERLESS_TABLE_CLASS}" data-table-variant="borderless"><tbody><tr>
${cellHtml('td', fieldColStyle(0, 3), label)}
${cellHtml('td', fieldColStyle(1, 3), '：')}
${cellHtml('td', fieldColStyle(2, 3), value)}
</tr></tbody></table>`;
}

/** Dua kolom berdampingan — masing-masing baris Label ： Nilai (layout surat) */
export function buildTwoColumnFieldGridHtml(
  rows: { left: [string, string]; right: [string, string] }[],
) {
  let html = `<table class="doc-table ${BORDERLESS_TABLE_CLASS}" data-table-variant="borderless" style="width:100%;"><tbody>`;
  for (const row of rows) {
    html += `<tr>
<td colspan="3" style="vertical-align:top;border:none;padding:0 10px 0 0;">${buildFieldRowInner(row.left[0], row.left[1])}</td>
<td colspan="3" style="vertical-align:top;border:none;padding:0;">${buildFieldRowInner(row.right[0], row.right[1])}</td>
</tr>`;
  }
  html += '</tbody></table>';
  return html;
}

function buildFieldRowInner(label: string, value: string) {
  return `<table class="doc-table ${BORDERLESS_TABLE_CLASS}" data-table-variant="borderless" style="width:100%;"><tbody><tr>
${cellHtml('td', fieldColStyle(0, 3), label)}
${cellHtml('td', fieldColStyle(1, 3), '：')}
${cellHtml('td', fieldColStyle(2, 3), value)}
</tr></tbody></table>`;
}

export function insertBorderlessTable(
  editor: Editor,
  rows: number,
  cols: number,
  withHeaderRow = false,
  colsPerRow?: number[],
) {
  const html =
    colsPerRow && colsPerRow.length > 0
      ? buildVariableRowBorderlessTableHtml(colsPerRow, withHeaderRow)
      : buildBorderlessTableHtml(rows, cols, withHeaderRow);
  editor.chain().focus().insertContent(html).run();
}

export function insertFieldRowTable(editor: Editor, label = 'Label', value = 'Isi') {
  editor.chain().focus().insertContent(buildFieldRowHtml(label, value)).run();
}

/** Layout biodata 2 kolom seperti surat tanggungan (gambar referensi) */
export function buildBiodataTableHtml(): string {
  const fieldInner = (label: string, value: string, labelClass = 'col-label-1') =>
    `<table class="doc-borderless-table st-field-inner" data-table-variant="borderless"><tbody><tr>
<td class="${labelClass}"><p>${label}</p></td>
<td class="col-colon"><p>：</p></td>
<td><p>${value}</p></td>
</tr></tbody></table>`;

  return `<table class="doc-table doc-borderless-table st-biodata-grid" data-table-variant="borderless"><tbody>
<tr>
<td colspan="3" class="st-biodata-half" style="vertical-align:top;border:none;padding:0 12px 4px 0;">${fieldInner('Nama', '{{nama_peserta_alfabet}}')}</td>
<td colspan="3" class="st-biodata-half" style="vertical-align:top;border:none;padding:0 0 4px 0;">${fieldInner('Jenis Kelamin', '{{jenis_kelamin}}', 'col-label-2')}</td>
</tr>
<tr>
<td colspan="3" style="vertical-align:top;border:none;padding:0 12px 4px 0;">${fieldInner('Tgl Lahir', '{{tgl_lahir}}')}</td>
<td colspan="3" style="vertical-align:top;border:none;padding:0 0 4px 0;">${fieldInner('Kewarganegaraan', '{{kewarganegaraan}}', 'col-label-2')}</td>
</tr>
<tr>
<td colspan="2" style="vertical-align:top;border:none;padding:0 8px 4px 0;">${fieldInner('NIK', '{{nik}}')}</td>
<td colspan="2" style="vertical-align:top;border:none;padding:0 8px 4px 0;">${fieldInner('Tgl Terbit', '{{tgl_terbit}}', 'col-label-2')}</td>
<td colspan="2" style="vertical-align:top;border:none;padding:0 0 4px 0;">${fieldInner('Penerbit KTP', 'Dinas Kependudukan<br>dan Pencatatan Sipil', 'col-label-2')}</td>
</tr>
</tbody></table>`;
}

export function insertBiodataTable(editor: Editor) {
  editor.chain().focus().insertContent(buildBiodataTableHtml()).run();
}

export function insertTwoColumnFieldGrid(editor: Editor) {
  const html = buildTwoColumnFieldGridHtml([
    {
      left: ['Nama', ''],
      right: ['Jenis Kelamin', ''],
    },
    {
      left: ['Tgl Lahir', ''],
      right: ['Kewarganegaraan', 'Indonesia'],
    },
  ]);
  editor.chain().focus().insertContent(html).run();
}

export function isTableBorderless(editor: Editor): boolean {
  return editor.getAttributes('table').tableVariant === 'borderless';
}

export function toggleTableBorderless(editor: Editor) {
  const current = editor.getAttributes('table').tableVariant as string | undefined;
  const next = current === 'borderless' ? 'bordered' : 'borderless';
  editor.chain().focus().updateAttributes('table', { tableVariant: next }).run();
}
