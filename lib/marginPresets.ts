import type { DocumentMargins } from './types';
import { DEFAULT_MARGINS } from './types';
import { formatInch } from './units';

export const MARGIN_MIN_MM = 0;
export const MARGIN_MAX_MM = 80;

export interface MarginPreset {
  id: string;
  label: string;
  margins: DocumentMargins;
}

export const MARGIN_PRESETS: MarginPreset[] = [
  {
    id: 'normal',
    label: 'Normal',
    margins: { top: 25, right: 20, bottom: 25, left: 25 },
  },
  {
    id: 'narrow',
    label: 'Sempit',
    margins: { top: 12.7, right: 12.7, bottom: 12.7, left: 12.7 },
  },
  {
    id: 'moderate',
    label: 'Sedang',
    margins: { top: 19, right: 19, bottom: 19, left: 19 },
  },
  {
    id: 'wide',
    label: 'Lebar',
    margins: { top: 40, right: 40, bottom: 40, left: 40 },
  },
  {
    id: 'surat-resmi',
    label: 'Surat Resmi',
    margins: { top: 30, right: 20, bottom: 20, left: 30 },
  },
  {
    id: 'minimal',
    label: 'Minimal',
    margins: { top: 5, right: 5, bottom: 5, left: 5 },
  },
];

/** Label preset dengan nilai inch (seperti Word) */
export function marginPresetOptionLabel(preset: MarginPreset): string {
  const m = preset.margins;
  return `${preset.label} (↑${formatInch(m.top)} ←${formatInch(m.left)} →${formatInch(m.right)} ↓${formatInch(m.bottom)})`;
}

export function clampMargin(value: number): number {
  return Math.min(MARGIN_MAX_MM, Math.max(MARGIN_MIN_MM, Math.round(value * 10) / 10));
}

export function marginsEqual(a: DocumentMargins, b: DocumentMargins): boolean {
  return a.top === b.top && a.right === b.right && a.bottom === b.bottom && a.left === b.left;
}

export function detectMarginPresetId(margins: DocumentMargins): string {
  const found = MARGIN_PRESETS.find((p) => marginsEqual(p.margins, margins));
  return found?.id ?? 'custom';
}

export function resetMargins(): DocumentMargins {
  return { ...DEFAULT_MARGINS };
}

export const MARGIN_SIDE_LABELS: Record<keyof DocumentMargins, string> = {
  top: 'Atas',
  right: 'Kanan',
  bottom: 'Bawah',
  left: 'Kiri',
};
