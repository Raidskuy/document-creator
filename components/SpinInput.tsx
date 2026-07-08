'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface SpinInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  decimals?: number;
  disabled?: boolean;
}

export function SpinInput({
  label,
  value,
  onChange,
  min = 0,
  max = 999,
  step = 0.5,
  unit = 'in',
  decimals: decimalsProp,
  disabled,
}: SpinInputProps) {
  const decimals = decimalsProp ?? (step < 0.1 ? 2 : step < 1 ? 1 : 0);
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState('');

  const format = (n: number) => n.toFixed(decimals);

  const clamp = (n: number) => {
    const stepped = Math.round(n / step) * step;
    return Math.min(max, Math.max(min, +stepped.toFixed(decimals)));
  };

  const commitText = (raw: string) => {
    const normalized = raw.trim().replace(',', '.');
    if (normalized === '' || normalized === '.' || normalized === '-') {
      onChange(clamp(min));
      return;
    }
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) onChange(clamp(parsed));
  };

  useEffect(() => {
    if (!focused) setText(format(value));
  }, [value, focused, decimals]);

  const bump = (delta: number) => onChange(clamp(+(value + delta).toFixed(decimals)));

  const displayValue = focused ? text : format(value);

  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-slate-600">{label}</span>
      <div className="flex items-stretch border border-slate-300 rounded bg-white overflow-hidden h-8">
        <input
          type="text"
          inputMode="decimal"
          disabled={disabled}
          value={displayValue}
          onFocus={() => {
            setFocused(true);
            setText(format(value));
          }}
          onBlur={() => {
            commitText(text);
            setFocused(false);
          }}
          onChange={(e) => {
            const next = e.target.value;
            if (/^-?\d*\.?\d*$/.test(next)) {
              setText(next);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
          className="flex-1 min-w-0 px-2 text-sm text-right outline-none disabled:bg-slate-50"
        />
        <span className="flex items-center px-1.5 text-xs text-slate-400 border-l border-slate-200 bg-slate-50">
          {unit}
        </span>
        <div className="flex flex-col border-l border-slate-200">
          <button
            type="button"
            disabled={disabled || value >= max}
            onClick={() => bump(step)}
            className="flex-1 px-1 hover:bg-slate-100 disabled:opacity-30 border-b border-slate-200"
            tabIndex={-1}
          >
            <ChevronUp size={12} className="mx-auto" />
          </button>
          <button
            type="button"
            disabled={disabled || value <= min}
            onClick={() => bump(-step)}
            className="flex-1 px-1 hover:bg-slate-100 disabled:opacity-30"
            tabIndex={-1}
          >
            <ChevronDown size={12} className="mx-auto" />
          </button>
        </div>
      </div>
    </label>
  );
}
