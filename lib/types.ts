export type PaperOrientation = 'portrait' | 'landscape';

export interface PaperSize {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  orientation: PaperOrientation;
}

export interface DocumentMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type GutterPosition = 'left' | 'top';

export interface CustomPaperSize {
  widthMm: number;
  heightMm: number;
}

export interface DocumentPage {
  id: string;
  html: string;
}

export interface DocumentTemplate {
  id: string;
  name: string;
  paperSizeId: string;
  customPaper?: CustomPaperSize | null;
  margins: DocumentMargins;
  gutterMm?: number;
  gutterPosition?: GutterPosition;
  pageGapMm?: number;
  pages: DocumentPage[];
  variables: string[];
  createdAt: string;
  updatedAt: string;
}

/** @deprecated Legacy single-page field — dipakai saat migrasi impor */
export interface LegacyDocumentTemplate extends Omit<DocumentTemplate, 'pages'> {
  html?: string;
}

/** Format ekspor agar bisa diimpor ke LPK Hana nanti */
export interface LpkHanaTemplateExport {
  lpkHanaTemplateVersion: 1 | 2;
  exportedAt: string;
  template: DocumentTemplate | LegacyDocumentTemplate;
}

export const DEFAULT_MARGINS: DocumentMargins = {
  top: 25,
  right: 20,
  bottom: 25,
  left: 25,
};

export const PAGE_GAP_PX = 24;
/** ~24px @ 96dpi */
export const DEFAULT_PAGE_GAP_MM = 6.35;
