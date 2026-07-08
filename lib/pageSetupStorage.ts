import type { DocumentMargins, GutterPosition } from './types';
import { DEFAULT_MARGINS, DEFAULT_PAGE_GAP_MM } from './types';
import { DEFAULT_PAPER_SIZE_ID } from './paperSizes';

export interface PageSetupValues {
  paperSizeId: string;
  customPaper: { widthMm: number; heightMm: number } | null;
  margins: DocumentMargins;
  gutterMm: number;
  gutterPosition: GutterPosition;
  pageGapMm: number;
}

const STORAGE_KEY = 'lpk-hana-page-setup-default';

export const DEFAULT_PAGE_SETUP: PageSetupValues = {
  paperSizeId: DEFAULT_PAPER_SIZE_ID,
  customPaper: null,
  margins: { ...DEFAULT_MARGINS },
  gutterMm: 0,
  gutterPosition: 'left',
  pageGapMm: DEFAULT_PAGE_GAP_MM,
};

export function loadDefaultPageSetup(): PageSetupValues {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_PAGE_SETUP, margins: { ...DEFAULT_MARGINS } };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PAGE_SETUP, margins: { ...DEFAULT_MARGINS } };
    const parsed = JSON.parse(raw) as Partial<PageSetupValues>;
    return {
      ...DEFAULT_PAGE_SETUP,
      ...parsed,
      margins: { ...DEFAULT_MARGINS, ...parsed.margins },
      customPaper: parsed.customPaper ?? null,
    };
  } catch {
    return { ...DEFAULT_PAGE_SETUP, margins: { ...DEFAULT_MARGINS } };
  }
}

export function saveDefaultPageSetup(values: PageSetupValues) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
}

export function pageSetupFromTemplate(t: {
  paperSizeId: string;
  customPaper?: { widthMm: number; heightMm: number } | null;
  margins: DocumentMargins;
  gutterMm?: number;
  gutterPosition?: GutterPosition;
  pageGapMm?: number;
}): PageSetupValues {
  return {
    paperSizeId: t.paperSizeId,
    customPaper: t.customPaper ?? null,
    margins: { ...t.margins },
    gutterMm: t.gutterMm ?? 0,
    gutterPosition: t.gutterPosition ?? 'left',
    pageGapMm: t.pageGapMm ?? DEFAULT_PAGE_GAP_MM,
  };
}

export function pageSetupToTemplatePatch(values: PageSetupValues) {
  return {
    paperSizeId: values.paperSizeId,
    customPaper: values.customPaper,
    margins: values.margins,
    gutterMm: values.gutterMm,
    gutterPosition: values.gutterPosition,
    pageGapMm: values.pageGapMm,
  };
}
