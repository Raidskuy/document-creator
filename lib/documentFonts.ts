/** Font dokumen — selaras template LPK Hana / Word */
export const FONT_APTOS =
  '"Aptos", "Segoe UI", Calibri, "Helvetica Neue", Arial, sans-serif';

export const FONT_YU_GOTHIC =
  '"Yu Gothic", "YuGothic", "Yu Gothic UI", "Meiryo UI", "Hiragino Sans", sans-serif';

export const DEFAULT_FONT_FAMILY = FONT_APTOS;
export const DEFAULT_FONT_SIZE = '10.5pt';

export const DOCUMENT_FONTS = [
  {
    id: 'aptos',
    label: 'Aptos (Body)',
    family: FONT_APTOS,
  },
  {
    id: 'yu-gothic',
    label: 'Yu Gothic (Body Asian)',
    family: FONT_YU_GOTHIC,
  },
] as const;

export const FONT_SIZES_PT = [
  '8',
  '9',
  '10',
  '10.5',
  '11',
  '12',
  '14',
  '16',
  '18',
  '20',
  '24',
  '26',
  '28',
  '36',
] as const;

export type DocumentFontId = (typeof DOCUMENT_FONTS)[number]['id'];

export function fontFamilyById(id: string): string {
  return DOCUMENT_FONTS.find((f) => f.id === id)?.family ?? FONT_APTOS;
}
