/** Opsi spasi baris cepat — seperti menu Word */
export const QUICK_LINE_HEIGHTS = [
  { value: '1', label: '1.0' },
  { value: '1.15', label: '1.15' },
  { value: '1.5', label: '1.5' },
  { value: '2', label: '2.0' },
  { value: '2.5', label: '2.5' },
  { value: '3', label: '3.0' },
] as const;

/** Alias untuk kompatibilitas */
export const LINE_HEIGHT_OPTIONS = [
  { value: '1', label: 'Tunggal (1.0)' },
  { value: '1.15', label: '1,15' },
  { value: '1.5', label: '1,5' },
  { value: '2', label: 'Ganda (2.0)' },
  { value: '2.5', label: '2,5' },
  { value: '3', label: '3,0' },
] as const;

export const DEFAULT_LINE_HEIGHT = '1.5';
export const PARAGRAPH_SPACE_STEP_PT = 12;
export const PARAGRAPH_SPACING_MIN_PT = 0;
export const PARAGRAPH_SPACING_MAX_PT = 72;
export const LINE_HEIGHT_MIN = 0.5;
export const LINE_HEIGHT_MAX = 5;

export function normalizeLineHeight(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_LINE_HEIGHT;
  const trimmed = raw.trim();
  if (trimmed.endsWith('%')) {
    const n = parseFloat(trimmed);
    return Number.isFinite(n) ? String(n / 100) : DEFAULT_LINE_HEIGHT;
  }
  const n = parseFloat(trimmed);
  if (!Number.isFinite(n)) return DEFAULT_LINE_HEIGHT;
  if (trimmed.endsWith('px') || trimmed.endsWith('pt')) return DEFAULT_LINE_HEIGHT;
  return String(n);
}

export function parsePt(raw: string | null | undefined): number {
  if (!raw) return 0;
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : 0;
}

export function formatPt(n: number): string {
  return `${Math.round(n * 10) / 10}pt`;
}

export function clampLineHeight(n: number): number {
  return Math.min(LINE_HEIGHT_MAX, Math.max(LINE_HEIGHT_MIN, +n.toFixed(2)));
}

export function clampParagraphSpacingPt(n: number): number {
  return Math.min(PARAGRAPH_SPACING_MAX_PT, Math.max(PARAGRAPH_SPACING_MIN_PT, Math.round(n)));
}

export function lineHeightLabel(value: string): string {
  return QUICK_LINE_HEIGHTS.find((o) => o.value === value)?.label ?? value;
}

export interface ParagraphFormatValues {
  lineHeight: string;
  marginTopPt: number;
  marginBottomPt: number;
}

export const DEFAULT_PARAGRAPH_FORMAT: ParagraphFormatValues = {
  lineHeight: DEFAULT_LINE_HEIGHT,
  marginTopPt: 0,
  marginBottomPt: 0,
};
