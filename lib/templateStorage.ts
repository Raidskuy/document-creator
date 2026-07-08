import type { DocumentTemplate, LpkHanaTemplateExport } from './types';
import { normalizeTemplate, variablesFromPages } from './documentPages';

const STORAGE_KEY = 'lpk-hana-document-templates';

function normalizeExportHtml(html: string): string {
  if (!html) return html;

  // TipTap sering serialize Enter kosong menjadi <p></p>.
  // Ubah ke <p><br></p> agar tinggi baris kosong tetap konsisten saat dirender di app lain.
  let next = html.replace(/<p([^>]*)>\s*<\/p>/gi, '<p$1><br></p>');

  // Sel tabel kosong juga dipastikan punya <br> agar tinggi row tidak kolaps.
  next = next.replace(/<(td|th)([^>]*)>\s*<\/\1>/gi, '<$1$2><p><br></p></$1>');

  return next;
}

function normalizeTemplateForExport(template: DocumentTemplate): DocumentTemplate {
  return {
    ...template,
    pages: template.pages.map((page) => ({
      ...page,
      html: normalizeExportHtml(page.html),
    })),
  };
}

function readAll(): DocumentTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DocumentTemplate[];
    return Array.isArray(parsed) ? parsed.map(normalizeTemplate) : [];
  } catch {
    return [];
  }
}

function writeAll(templates: DocumentTemplate[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function listTemplates(): DocumentTemplate[] {
  return readAll().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export function getTemplate(id: string): DocumentTemplate | null {
  return readAll().find((t) => t.id === id) ?? null;
}

export function saveTemplate(template: DocumentTemplate): DocumentTemplate {
  const all = readAll();
  const idx = all.findIndex((t) => t.id === template.id);
  const normalized = normalizeTemplate({
    ...template,
    variables: variablesFromPages(template.pages),
  });
  const next = { ...normalized, updatedAt: new Date().toISOString() };
  if (idx >= 0) {
    all[idx] = next;
  } else {
    all.push(next);
  }
  writeAll(all);
  return next;
}

export function deleteTemplate(id: string) {
  writeAll(readAll().filter((t) => t.id !== id));
}

export function createEmptyTemplate(
  partial: Pick<DocumentTemplate, 'name' | 'paperSizeId' | 'margins' | 'pages' | 'variables'> &
    Partial<Pick<DocumentTemplate, 'customPaper' | 'gutterMm' | 'gutterPosition' | 'pageGapMm'>>,
): DocumentTemplate {
  const now = new Date().toISOString();
  return normalizeTemplate({
    id: crypto.randomUUID(),
    name: partial.name,
    paperSizeId: partial.paperSizeId,
    customPaper: partial.customPaper,
    margins: partial.margins,
    gutterMm: partial.gutterMm,
    gutterPosition: partial.gutterPosition,
    pageGapMm: partial.pageGapMm,
    pages: partial.pages,
    variables: partial.variables,
    createdAt: now,
    updatedAt: now,
  });
}

export function exportForLpkHana(template: DocumentTemplate): LpkHanaTemplateExport {
  const normalizedForExport = normalizeTemplateForExport(template);
  return {
    lpkHanaTemplateVersion: 2,
    exportedAt: new Date().toISOString(),
    template: normalizeTemplate(normalizedForExport),
  };
}

export function downloadJson(data: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importFromJsonFile(file: File): Promise<LpkHanaTemplateExport | DocumentTemplate> {
  const text = await file.text();
  const parsed = JSON.parse(text) as LpkHanaTemplateExport | DocumentTemplate;
  if ('lpkHanaTemplateVersion' in parsed && parsed.template) {
    return { ...parsed, template: normalizeTemplate(parsed.template) };
  }
  return normalizeTemplate(parsed as DocumentTemplate);
}
