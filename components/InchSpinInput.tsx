'use client';

import { SpinInput } from './SpinInput';
import {
  INCH_STEP,
  MARGIN_MAX_INCH,
  MARGIN_MIN_INCH,
  clampMarginMmFromInch,
  inchToMm,
  mmToInch,
} from '@/lib/units';

interface InchSpinInputProps {
  label: string;
  valueMm: number;
  onChangeMm: (mm: number) => void;
  minInch?: number;
  maxInch?: number;
  disabled?: boolean;
}

/** Input seperti Word — tampil & edit dalam inch, simpan internal mm */
export function InchSpinInput({
  label,
  valueMm,
  onChangeMm,
  minInch = MARGIN_MIN_INCH,
  maxInch = MARGIN_MAX_INCH,
  disabled,
}: InchSpinInputProps) {
  return (
    <SpinInput
      label={label}
      value={mmToInch(valueMm)}
      onChange={(inch) => onChangeMm(clampMarginMmFromInch(inch))}
      min={minInch}
      max={maxInch}
      step={INCH_STEP}
      decimals={2}
    />
  );
}

/** Kertas kustom — lebar/tinggi dalam inch */
export function InchPaperSpinInput({
  label,
  valueMm,
  onChangeMm,
}: {
  label: string;
  valueMm: number;
  onChangeMm: (mm: number) => void;
}) {
  const minInch = 2;
  const maxInch = 48;

  return (
    <SpinInput
      label={label}
      value={mmToInch(valueMm)}
      onChange={(inch) => {
        const clamped = Math.min(maxInch, Math.max(minInch, inch));
        onChangeMm(inchToMm(+clamped.toFixed(2)));
      }}
      min={minInch}
      max={maxInch}
      step={INCH_STEP}
      unit="in"
      decimals={2}
    />
  );
}
