import mammoth from 'mammoth';
import DOMPurify from 'isomorphic-dompurify';
import { createPage, variablesFromPages } from './documentPages';
import { loadDefaultPageSetup } from './pageSetupStorage';
import { createEmptyTemplate } from './templateStorage';
import type { DocumentTemplate } from './types';

const MAMMOTH_STYLE_MAP = [
  "p[style-name='Title'] => h1:fresh",
  "p[style-name='Judul'] => h1:fresh",
  "p[style-name='Heading 1'] => h1:fresh",
  "p[style-name='Heading 2'] => h2:fresh",
  "p[style-name='Heading 3'] => h3:fresh",
  "p[style-name='Heading 4'] => h4:fresh",
  "p[style-name='Judul 1'] => h1:fresh",
  "p[style-name='Judul 2'] => h2:fresh",
  "p[style-name='Judul 3'] => h3:fresh",
  "br[type='page'] => hr.page-break:fresh",
  "p[style-name='Page Break'] => hr.page-break:fresh",
  "p[style-name='Pemisah Halaman'] => hr.page-break:fresh",
  "r[style-name='Strong'] => strong",
  "r[style-name='Emphasis'] => em",
];

const SANITIZE_OPTIONS = {
  ADD_ATTR: ['style', 'class', 'colspan', 'rowspan', 'align', 'valign', 'data-page-break'],
};

function stripBackgroundFromStyle(style: string): string {
  return style
    .split(';')
    .map((part) => part.trim())
    .filter((part) => {
      if (!part) return false;
      const lower = part.toLowerCase();
      return (
        !lower.startsWith('background') &&
        !lower.startsWith('background-color') &&
        !lower.includes('mso-')
      );
    })
    .join('; ');
}

function stripWordFormatting(doc: Document) {
  doc.querySelectorAll('[style]').forEach((el) => {
    const cleaned = stripBackgroundFromStyle(el.getAttribute('style') || '');
    if (cleaned) el.setAttribute('style', cleaned);
    else el.removeAttribute('style');
  });

  doc.querySelectorAll('[bgcolor]').forEach((el) => el.removeAttribute('bgcolor'));

  doc.querySelectorAll('table').forEach((table) => {
    table.classList.add('doc-table');
    table.removeAttribute('bgcolor');
    table.removeAttribute('cellspacing');
    table.removeAttribute('cellpadding');
    table.removeAttribute('border');

    table.querySelectorAll('td, th').forEach((cell) => {
      cell.removeAttribute('bgcolor');
      cell.removeAttribute('background');
      const htmlCell = cell as HTMLElement;
      htmlCell.style.background = '';
      htmlCell.style.backgroundColor = '';
      if (!htmlCell.getAttribute('style')?.trim()) {
        htmlCell.removeAttribute('style');
      }
    });

    const rows = table.querySelectorAll(':scope > tr');
    if (rows.length > 0 && !table.querySelector('tbody')) {
      const tbody = doc.createElement('tbody');
      rows.forEach((row) => tbody.appendChild(row));
      table.appendChild(tbody);
    }
  });

  doc.querySelectorAll('hr.page-break').forEach((hr) => {
    const marker = doc.createElement('div');
    marker.setAttribute('data-page-break', 'true');
    marker.className = 'word-page-break';
    hr.replaceWith(marker);
  });
}

function splitDocumentIntoPages(doc: Document): string[] {
  const pages: string[] = [];
  let bucket = doc.createElement('div');

  for (const node of Array.from(doc.body.childNodes)) {
    const isBreak =
      node instanceof HTMLElement &&
      (node.classList.contains('word-page-break') || node.dataset.pageBreak === 'true');

    if (isBreak) {
      const html = bucket.innerHTML.trim();
      if (html) pages.push(html);
      bucket = doc.createElement('div');
      continue;
    }
    bucket.appendChild(node.cloneNode(true));
  }

  const last = bucket.innerHTML.trim();
  if (last) pages.push(last);

  return pages.length > 0 ? pages : ['<p></p>'];
}

/** Bersihkan HTML Word & pisah halaman jika ada page break */
export function processWordHtml(html: string): string[] {
  if (typeof window === 'undefined') {
    return [DOMPurify.sanitize(html, SANITIZE_OPTIONS) || '<p></p>'];
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  stripWordFormatting(doc);
  return splitDocumentIntoPages(doc).map((pageHtml) => DOMPurify.sanitize(pageHtml, SANITIZE_OPTIONS));
}

export async function convertDocxToHtml(arrayBuffer: ArrayBuffer): Promise<{
  html: string;
  warnings: string[];
}> {
  const result = await mammoth.convertToHtml(
    { arrayBuffer },
    {
      styleMap: MAMMOTH_STYLE_MAP,
      includeDefaultStyleMap: true,
      convertImage: mammoth.images.imgElement(async (image) => {
        const buffer = await image.read('base64');
        return { src: `data:${image.contentType};base64,${buffer}` };
      }),
    },
  );

  const warnings = result.messages
    .filter((m) => m.type === 'warning')
    .map((m) => m.message);

  return { html: result.value, warnings };
}

export function isWordDocxFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    name.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
}

export async function importFromWordFile(file: File): Promise<{
  template: DocumentTemplate;
  warnings: string[];
}> {
  if (!isWordDocxFile(file)) {
    throw new Error('Hanya file .docx yang didukung. Simpan dokumen Word sebagai .docx terlebih dahulu.');
  }

  const buffer = await file.arrayBuffer();
  const { html, warnings } = await convertDocxToHtml(buffer);
  const pageHtmls = processWordHtml(html);
  const setup = loadDefaultPageSetup();

  const baseName =
    file.name.replace(/\.docx$/i, '').replace(/[_-]+/g, ' ').trim() || 'Dokumen Word';

  const pages = pageHtmls.map((pageHtml) => createPage(pageHtml));

  const template = createEmptyTemplate({
    name: baseName,
    paperSizeId: setup.paperSizeId,
    customPaper: setup.customPaper,
    margins: { ...setup.margins },
    gutterMm: setup.gutterMm,
    gutterPosition: setup.gutterPosition,
    pageGapMm: setup.pageGapMm,
    pages,
    variables: variablesFromPages(pages),
  });

  return { template, warnings };
}
