'use client';

import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import type { PageSetupValues } from '@/lib/pageSetupStorage';
import { pageSetupFromTemplate, pageSetupToTemplatePatch } from '@/lib/pageSetupStorage';
import { resolvePaperSize } from '@/lib/paperSizes';
import { PageSetupModal } from './PageSetupModal';

interface PageSetupButtonProps {
  paperSizeId: string;
  customPaper?: { widthMm: number; heightMm: number } | null;
  margins: PageSetupValues['margins'];
  gutterMm?: number;
  gutterPosition?: PageSetupValues['gutterPosition'];
  pageGapMm?: number;
  onApply: (patch: ReturnType<typeof pageSetupToTemplatePatch>) => void;
}

export function PageSetupButton({ onApply, ...props }: PageSetupButtonProps) {
  const [open, setOpen] = useState(false);
  const values = pageSetupFromTemplate(props);
  const paper = resolvePaperSize(values.paperSizeId, values.customPaper);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        title="Page Setup — margin, kertas, layout"
      >
        <Settings2 size={15} />
        <span className="hidden md:inline">Page Setup</span>
        <span className="text-xs text-slate-400 hidden lg:inline">
          ({paper.label.split(' ')[0]})
        </span>
      </button>

      <PageSetupModal
        open={open}
        values={values}
        onClose={() => setOpen(false)}
        onApply={(v) => onApply(pageSetupToTemplatePatch(v))}
      />
    </>
  );
}
