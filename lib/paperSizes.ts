import type { CustomPaperSize, DocumentMargins, GutterPosition, PaperSize } from './types';
import { formatPaperInch } from './units';

const DPI = 96;
const MM_PER_INCH = 25.4;

export const CUSTOM_PAPER_ID = 'custom';

export function mmToPx(mm: number): number {
  return Math.round((mm * DPI) / MM_PER_INCH);
}

function size(
  id: string,
  label: string,
  widthMm: number,
  heightMm: number,
): PaperSize {
  return {
    id,
    label,
    widthMm,
    heightMm,
    orientation: widthMm < heightMm ? 'portrait' : 'landscape',
  };
}

export const PAPER_SIZES: PaperSize[] = [
  size('a4-portrait', 'A4', 210, 297),
  size('a4-landscape', 'A4 (Landscape)', 297, 210),
  size('a3-portrait', 'A3', 297, 420),
  size('a3-landscape', 'A3 (Landscape)', 420, 297),
  size('letter-portrait', 'Letter', 215.9, 279.4),
  size('letter-landscape', 'Letter (Landscape)', 279.4, 215.9),
  size('legal-portrait', 'Legal', 215.9, 355.6),
  size('legal-landscape', 'Legal (Landscape)', 355.6, 215.9),
  size('folio-portrait', 'Folio', 215.9, 330.2),
  size('folio-landscape', 'Folio (Landscape)', 330.2, 215.9),
];

export const DEFAULT_PAPER_SIZE_ID = 'a4-portrait';

export function getPaperSize(id: string): PaperSize {
  return PAPER_SIZES.find((p) => p.id === id) ?? PAPER_SIZES[0];
}

/** Resolve ukuran kertas termasuk kustom */
export function resolvePaperSize(
  paperSizeId: string,
  customPaper?: CustomPaperSize | null,
): PaperSize {
  if (paperSizeId === CUSTOM_PAPER_ID && customPaper) {
    const { widthMm, heightMm } = customPaper;
    return {
      id: CUSTOM_PAPER_ID,
      label: `Kustom ${formatPaperInch(widthMm, heightMm)}`,
      widthMm,
      heightMm,
      orientation: widthMm < heightMm ? 'portrait' : 'landscape',
    };
  }
  return getPaperSize(paperSizeId);
}

export function getPaperDimensionsPx(paper: PaperSize) {
  return {
    widthPx: mmToPx(paper.widthMm),
    heightPx: mmToPx(paper.heightMm),
    widthMm: paper.widthMm,
    heightMm: paper.heightMm,
  };
}

export function getPageSizeCss(paper: PaperSize): string {
  const w = Math.min(paper.widthMm, paper.heightMm);
  const h = Math.max(paper.widthMm, paper.heightMm);
  if (paper.orientation === 'landscape') {
    return `${h}mm ${w}mm`;
  }
  return `${w}mm ${h}mm`;
}

export function getOrientation(paperSizeId: string, customPaper?: CustomPaperSize | null): 'portrait' | 'landscape' {
  return resolvePaperSize(paperSizeId, customPaper).orientation;
}

export function setOrientation(
  paperSizeId: string,
  customPaper: CustomPaperSize | null,
  orientation: 'portrait' | 'landscape',
): { paperSizeId: string; customPaper: CustomPaperSize | null } {
  if (paperSizeId === CUSTOM_PAPER_ID && customPaper) {
    const isPortrait = customPaper.widthMm < customPaper.heightMm;
    if ((orientation === 'portrait') === isPortrait) {
      return { paperSizeId, customPaper };
    }
    return {
      paperSizeId: CUSTOM_PAPER_ID,
      customPaper: {
        widthMm: customPaper.heightMm,
        heightMm: customPaper.widthMm,
      },
    };
  }

  if (orientation === 'portrait') {
    if (paperSizeId.endsWith('-landscape')) {
      return { paperSizeId: paperSizeId.replace('-landscape', '-portrait'), customPaper: null };
    }
    if (!paperSizeId.endsWith('-portrait') && !paperSizeId.endsWith('-landscape')) {
      return { paperSizeId: `${paperSizeId}-portrait`, customPaper: null };
    }
  } else {
    if (paperSizeId.endsWith('-portrait')) {
      return { paperSizeId: paperSizeId.replace('-portrait', '-landscape'), customPaper: null };
    }
  }

  return { paperSizeId, customPaper };
}

/** Padding halaman termasuk gutter (seperti Word) */
export function getPagePaddingCss(
  margins: DocumentMargins,
  gutterMm = 0,
  gutterPosition: GutterPosition = 'left',
): string {
  const top = margins.top + (gutterPosition === 'top' ? gutterMm : 0);
  const left = margins.left + (gutterPosition === 'left' ? gutterMm : 0);
  return `${top}mm ${margins.right}mm ${margins.bottom}mm ${left}mm`;
}

/** Grup ukuran kertas — label dalam inch seperti Word */
export const PAPER_SIZE_GROUPS = [
  { id: 'a4', label: `A4 (${formatPaperInch(210, 297)})`, portraitId: 'a4-portrait', landscapeId: 'a4-landscape' },
  { id: 'a3', label: `A3 (${formatPaperInch(297, 420)})`, portraitId: 'a3-portrait', landscapeId: 'a3-landscape' },
  { id: 'letter', label: `Letter (${formatPaperInch(215.9, 279.4)})`, portraitId: 'letter-portrait', landscapeId: 'letter-landscape' },
  { id: 'legal', label: `Legal (${formatPaperInch(215.9, 355.6)})`, portraitId: 'legal-portrait', landscapeId: 'legal-landscape' },
  { id: 'folio', label: `Folio (${formatPaperInch(215.9, 330.2)})`, portraitId: 'folio-portrait', landscapeId: 'folio-landscape' },
] as const;

export function paperGroupIdFromSizeId(paperSizeId: string): string {
  if (paperSizeId === CUSTOM_PAPER_ID) return 'custom';
  const g = PAPER_SIZE_GROUPS.find(
    (x) => x.portraitId === paperSizeId || x.landscapeId === paperSizeId,
  );
  return g?.id ?? 'a4';
}

export function paperSizeIdFromGroup(groupId: string, orientation: 'portrait' | 'landscape'): string {
  if (groupId === 'custom') return CUSTOM_PAPER_ID;
  const g = PAPER_SIZE_GROUPS.find((x) => x.id === groupId);
  if (!g) return DEFAULT_PAPER_SIZE_ID;
  return orientation === 'portrait' ? g.portraitId : g.landscapeId;
}
