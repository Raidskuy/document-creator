export const MM_PER_INCH = 25.4;

/** mm → inch (Word memakai inch di UI) */
export function mmToInch(mm: number): number {
  return Math.round((mm / MM_PER_INCH) * 1000) / 1000;
}

/** inch → mm (disimpan & dipakai CSS/print) */
export function inchToMm(inch: number): number {
  return Math.round(inch * MM_PER_INCH * 100) / 100;
}

/** Format tampilan seperti Word: 0.50" */
export function formatInch(mm: number, decimals = 2): string {
  return `${mmToInch(mm).toFixed(decimals)}"`;
}

/** Format dimensi kertas: 8.27" × 11.69" */
export function formatPaperInch(widthMm: number, heightMm: number): string {
  return `${mmToInch(widthMm).toFixed(2)}" × ${mmToInch(heightMm).toFixed(2)}"`;
}

export const INCH_STEP = 0.01;
export const MARGIN_MAX_INCH = mmToInch(80);
export const MARGIN_MIN_INCH = 0;

export function clampInch(inch: number, min = MARGIN_MIN_INCH, max = MARGIN_MAX_INCH): number {
  const v = Math.round(inch / INCH_STEP) * INCH_STEP;
  return Math.min(max, Math.max(min, +v.toFixed(2)));
}

export function clampMarginMmFromInch(inch: number): number {
  return inchToMm(clampInch(inch));
}
