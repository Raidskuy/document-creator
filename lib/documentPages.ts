import type { DocumentPage, DocumentTemplate, LegacyDocumentTemplate } from './types';
import { DEFAULT_PAGE_GAP_MM } from './types';
import { extractVariables } from './interpolate';

export const EMPTY_PAGE_HTML = '<p></p>';

function normalizePageFields(t: DocumentTemplate): DocumentTemplate {
  return {
    ...t,
    customPaper: t.customPaper ?? null,
    gutterMm: t.gutterMm ?? 0,
    gutterPosition: t.gutterPosition ?? 'left',
    pageGapMm: t.pageGapMm ?? DEFAULT_PAGE_GAP_MM,
    variables: variablesFromPages(t.pages),
  };
}

export function createPage(html = EMPTY_PAGE_HTML): DocumentPage {
  return { id: crypto.randomUUID(), html };
}

export function variablesFromPages(pages: DocumentPage[]): string[] {
  return extractVariables(pages.map((p) => p.html).join('\n'));
}

/** Normalisasi template lama (field `html`) ke `pages[]` */
export function normalizeTemplate(
  raw: DocumentTemplate | LegacyDocumentTemplate,
): DocumentTemplate {
  if ('pages' in raw && Array.isArray(raw.pages) && raw.pages.length > 0) {
    return normalizePageFields({
      ...raw,
      pages: raw.pages,
      variables: variablesFromPages(raw.pages),
    });
  }

  const legacyHtml =
    'html' in raw && typeof raw.html === 'string' ? raw.html : EMPTY_PAGE_HTML;

  const pages = [createPage(legacyHtml)];

  return normalizePageFields({
    id: raw.id,
    name: raw.name,
    paperSizeId: raw.paperSizeId,
    margins: raw.margins,
    pages,
    variables: variablesFromPages(pages),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  });
}

export function addPage(template: DocumentTemplate, afterIndex?: number): DocumentTemplate {
  const newPage = createPage();
  const pages = [...template.pages];
  const insertAt =
    afterIndex !== undefined ? Math.min(afterIndex + 1, pages.length) : pages.length;
  pages.splice(insertAt, 0, newPage);
  return {
    ...template,
    pages,
    variables: variablesFromPages(pages),
  };
}

export function removePage(template: DocumentTemplate, pageId: string): DocumentTemplate {
  if (template.pages.length <= 1) return template;
  const pages = template.pages.filter((p) => p.id !== pageId);
  return {
    ...template,
    pages,
    variables: variablesFromPages(pages),
  };
}

export function updatePageHtml(
  template: DocumentTemplate,
  pageId: string,
  html: string,
): DocumentTemplate {
  const pages = template.pages.map((p) => (p.id === pageId ? { ...p, html } : p));
  return {
    ...template,
    pages,
    variables: variablesFromPages(pages),
  };
}
