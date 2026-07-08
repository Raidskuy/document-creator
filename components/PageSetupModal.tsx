'use client';

import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { FileText, RectangleHorizontal, Rows3 } from 'lucide-react';
import type { DocumentMargins, GutterPosition } from '@/lib/types';
import {
  MARGIN_PRESETS,
  MARGIN_SIDE_LABELS,
  clampMargin,
  detectMarginPresetId,
  marginPresetOptionLabel,
} from '@/lib/marginPresets';
import {
  CUSTOM_PAPER_ID,
  getOrientation,
  paperGroupIdFromSizeId,
  paperSizeIdFromGroup,
  PAPER_SIZE_GROUPS,
  resolvePaperSize,
  setOrientation,
} from '@/lib/paperSizes';
import {
  type PageSetupValues,
  loadDefaultPageSetup,
  saveDefaultPageSetup,
} from '@/lib/pageSetupStorage';
import { InchPaperSpinInput, InchSpinInput } from './InchSpinInput';
import { formatPaperInch, MARGIN_MAX_INCH } from '@/lib/units';

type TabId = 'margins' | 'paper' | 'layout';

interface PageSetupModalProps {
  open: boolean;
  values: PageSetupValues;
  onClose: () => void;
  onApply: (values: PageSetupValues) => void;
}

function PagePreview({
  margins,
  gutterMm,
  gutterPosition,
  paperSizeId,
  customPaper,
}: PageSetupValues) {
  const paper = resolvePaperSize(paperSizeId, customPaper);
  const maxW = 120;
  const maxH = 160;
  const scale = Math.min(maxW / paper.widthMm, maxH / paper.heightMm);
  const w = paper.widthMm * scale;
  const h = paper.heightMm * scale;
  const gt = margins.top + (gutterPosition === 'top' ? gutterMm : 0);
  const gl = margins.left + (gutterPosition === 'left' ? gutterMm : 0);
  const t = gt * scale;
  const l = gl * scale;
  const r = margins.right * scale;
  const b = margins.bottom * scale;

  return (
    <div className="flex flex-col items-center">
      <svg width={maxW} height={maxH} viewBox={`0 0 ${maxW} ${maxH}`}>
        <rect
          x={(maxW - w) / 2}
          y={(maxH - h) / 2}
          width={w}
          height={h}
          fill="#fff"
          stroke="#64748b"
          strokeWidth={1.5}
        />
        <rect
          x={(maxW - w) / 2 + l}
          y={(maxH - h) / 2 + t}
          width={Math.max(8, w - l - r)}
          height={Math.max(8, h - t - b)}
          fill="none"
          stroke="#2563eb"
          strokeWidth={1}
          strokeDasharray="4 3"
        />
        {gutterMm > 0 && gutterPosition === 'left' && (
          <line
            x1={(maxW - w) / 2 + margins.left * scale}
            x2={(maxW - w) / 2 + margins.left * scale}
            y1={(maxH - h) / 2}
            y2={(maxH - h) / 2 + h}
            stroke="#f59e0b"
            strokeWidth={1}
            strokeDasharray="2 2"
          />
        )}
      </svg>
      <p className="text-xs text-slate-500 mt-2 text-center">
        {formatPaperInch(paper.widthMm, paper.heightMm)}
        <br />
        {paper.orientation === 'portrait' ? 'Portrait' : 'Landscape'}
      </p>
    </div>
  );
}

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'margins', label: 'Margins', icon: <Rows3 size={14} /> },
  { id: 'paper', label: 'Paper', icon: <FileText size={14} /> },
  { id: 'layout', label: 'Layout', icon: <RectangleHorizontal size={14} /> },
];

export function PageSetupModal({ open, values, onClose, onApply }: PageSetupModalProps) {
  const [tab, setTab] = useState<TabId>('margins');
  const [draft, setDraft] = useState<PageSetupValues>(values);

  useEffect(() => {
    if (open) {
      setDraft(values);
      setTab('margins');
    }
  }, [open, values]);

  if (!open) return null;

  const orientation = getOrientation(draft.paperSizeId, draft.customPaper);
  const paperGroup = paperGroupIdFromSizeId(draft.paperSizeId);
  const presetId = detectMarginPresetId(draft.margins);

  const setMargins = (patch: Partial<DocumentMargins>) =>
    setDraft((d) => ({ ...d, margins: { ...d.margins, ...patch } }));

  const setMarginSide = (side: keyof DocumentMargins, raw: number) =>
    setMargins({ [side]: clampMargin(raw) });

  const applyPreset = (id: string) => {
    const preset = MARGIN_PRESETS.find((p) => p.id === id);
    if (preset) setDraft((d) => ({ ...d, margins: { ...preset.margins } }));
  };

  const setOrientationMode = (mode: 'portrait' | 'landscape') => {
    const next = setOrientation(draft.paperSizeId, draft.customPaper, mode);
    setDraft((d) => ({ ...d, ...next }));
  };

  const handleOk = () => {
    onApply(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4">
      <div
        className="bg-[#f0f0f0] rounded-lg shadow-2xl w-full max-w-2xl border border-slate-300 overflow-hidden"
        role="dialog"
        aria-labelledby="page-setup-title"
      >
        <div className="bg-[#f0f0f0] px-4 py-2 border-b border-slate-300 flex items-center justify-between">
          <h2 id="page-setup-title" className="text-sm font-semibold text-slate-800">
            Page Setup
          </h2>
          <span className="text-xs text-slate-500">Satuan: inch (seperti Word)</span>
        </div>

        <div className="flex border-b border-slate-300 bg-[#e8e8e8] px-2 pt-1 gap-0.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={clsx(
                'flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-t border border-b-0 -mb-px',
                tab === t.id
                  ? 'bg-white border-slate-300 text-slate-800'
                  : 'bg-transparent border-transparent text-slate-600 hover:bg-white/50',
              )}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        <div className="bg-white p-5 flex gap-6 min-h-[320px]">
          <div className="flex-1 min-w-0">
            {tab === 'margins' && (
              <div className="space-y-4">
                <fieldset className="border border-slate-200 rounded-lg p-3">
                  <legend className="text-xs font-semibold text-slate-700 px-1">Margins</legend>
                  <div className="grid grid-cols-2 gap-3 mt-1">
                    <InchSpinInput
                      label={MARGIN_SIDE_LABELS.top}
                      valueMm={draft.margins.top}
                      onChangeMm={(v) => setMarginSide('top', v)}
                    />
                    <InchSpinInput
                      label={MARGIN_SIDE_LABELS.bottom}
                      valueMm={draft.margins.bottom}
                      onChangeMm={(v) => setMarginSide('bottom', v)}
                    />
                    <InchSpinInput
                      label={MARGIN_SIDE_LABELS.left}
                      valueMm={draft.margins.left}
                      onChangeMm={(v) => setMarginSide('left', v)}
                    />
                    <InchSpinInput
                      label={MARGIN_SIDE_LABELS.right}
                      valueMm={draft.margins.right}
                      onChangeMm={(v) => setMarginSide('right', v)}
                    />
                  </div>
                </fieldset>

                <fieldset className="border border-slate-200 rounded-lg p-3">
                  <legend className="text-xs font-semibold text-slate-700 px-1">Gutter</legend>
                  <div className="grid grid-cols-2 gap-3 mt-1">
                    <InchSpinInput
                      label="Gutter"
                      valueMm={draft.gutterMm}
                      maxInch={2}
                      onChangeMm={(v) => setDraft((d) => ({ ...d, gutterMm: v }))}
                    />
                    <label className="flex flex-col gap-1">
                      <span className="text-xs text-slate-600">Gutter position</span>
                      <select
                        value={draft.gutterPosition}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            gutterPosition: e.target.value as GutterPosition,
                          }))
                        }
                        className="h-8 border border-slate-300 rounded px-2 text-sm bg-white"
                      >
                        <option value="left">Left</option>
                        <option value="top">Top</option>
                      </select>
                    </label>
                  </div>
                </fieldset>

                <fieldset className="border border-slate-200 rounded-lg p-3">
                  <legend className="text-xs font-semibold text-slate-700 px-1">Orientation</legend>
                  <div className="flex gap-3 mt-2">
                    <button
                      type="button"
                      onClick={() => setOrientationMode('portrait')}
                      className={clsx(
                        'flex-1 flex flex-col items-center gap-1 p-3 rounded-lg border-2 transition-colors',
                        orientation === 'portrait'
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:border-slate-300',
                      )}
                    >
                      <div className="w-8 h-11 border-2 border-slate-600 rounded-sm bg-white" />
                      <span className="text-xs font-medium">Portrait</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrientationMode('landscape')}
                      className={clsx(
                        'flex-1 flex flex-col items-center gap-1 p-3 rounded-lg border-2 transition-colors',
                        orientation === 'landscape'
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:border-slate-300',
                      )}
                    >
                      <div className="w-11 h-8 border-2 border-slate-600 rounded-sm bg-white" />
                      <span className="text-xs font-medium">Landscape</span>
                    </button>
                  </div>
                </fieldset>

                <label className="block text-xs">
                  <span className="text-slate-600 font-medium">Preset margin</span>
                  <select
                    value={presetId}
                    onChange={(e) => applyPreset(e.target.value)}
                    className="mt-1 w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm"
                  >
                    {MARGIN_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {marginPresetOptionLabel(p)}
                      </option>
                    ))}
                    <option value="custom">Kustom</option>
                  </select>
                </label>
              </div>
            )}

            {tab === 'paper' && (
              <div className="space-y-4">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">Paper size</span>
                  <select
                    value={paperGroup}
                    onChange={(e) => {
                      const gid = e.target.value;
                      if (gid === 'custom') {
                        setDraft((d) => ({
                          ...d,
                          paperSizeId: CUSTOM_PAPER_ID,
                          customPaper: d.customPaper ?? { widthMm: 210, heightMm: 297 },
                        }));
                        return;
                      }
                      setDraft((d) => ({
                        ...d,
                        paperSizeId: paperSizeIdFromGroup(gid, getOrientation(d.paperSizeId, d.customPaper)),
                        customPaper: null,
                      }));
                    }}
                    className="mt-1 w-full border border-slate-300 rounded-lg px-2 py-2 text-sm"
                  >
                    {PAPER_SIZE_GROUPS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                    <option value="custom">Custom size</option>
                  </select>
                </label>

                {draft.paperSizeId === CUSTOM_PAPER_ID && (
                  <fieldset className="border border-slate-200 rounded-lg p-3">
                    <legend className="text-xs font-semibold text-slate-700 px-1">Custom paper (inch)</legend>
                    <div className="grid grid-cols-2 gap-3 mt-1">
                      <InchPaperSpinInput
                        label="Width"
                        valueMm={draft.customPaper?.widthMm ?? 210}
                        onChangeMm={(v) =>
                          setDraft((d) => ({
                            ...d,
                            customPaper: {
                              widthMm: v,
                              heightMm: d.customPaper?.heightMm ?? 297,
                            },
                          }))
                        }
                      />
                      <InchPaperSpinInput
                        label="Height"
                        valueMm={draft.customPaper?.heightMm ?? 297}
                        onChangeMm={(v) =>
                          setDraft((d) => ({
                            ...d,
                            customPaper: {
                              widthMm: d.customPaper?.widthMm ?? 210,
                              heightMm: v,
                            },
                          }))
                        }
                      />
                    </div>
                  </fieldset>
                )}

                <p className="text-xs text-slate-500">
                  Orientasi diatur di tab <strong>Margins</strong>. Ukuran aktif ditampilkan di preview.
                </p>
              </div>
            )}

            {tab === 'layout' && (
              <div className="space-y-4">
                <fieldset className="border border-slate-200 rounded-lg p-3">
                  <legend className="text-xs font-semibold text-slate-700 px-1">Multi-page</legend>
                  <InchSpinInput
                    label="Jarak antar halaman"
                    valueMm={draft.pageGapMm}
                    maxInch={MARGIN_MAX_INCH}
                    onChangeMm={(v) => setDraft((d) => ({ ...d, pageGapMm: v }))}
                  />
                </fieldset>

                <label className="block text-xs">
                  <span className="text-slate-600 font-medium">Apply to</span>
                  <select
                    disabled
                    value="document"
                    className="mt-1 w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-slate-50 text-slate-500"
                  >
                    <option value="document">Seluruh dokumen</option>
                  </select>
                </label>
              </div>
            )}
          </div>

          <div className="w-36 shrink-0 flex flex-col">
            <p className="text-xs font-semibold text-slate-600 mb-2 text-center">Preview</p>
            <PagePreview {...draft} />
          </div>
        </div>

        <div className="bg-[#f0f0f0] px-4 py-3 border-t border-slate-300 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              saveDefaultPageSetup(draft);
              alert('Pengaturan ini disimpan sebagai default untuk dokumen baru.');
            }}
            className="text-xs text-slate-600 hover:text-slate-900 underline"
          >
            Set As Default
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-sm border border-slate-300 rounded bg-white hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleOk}
              className="px-5 py-1.5 text-sm rounded bg-[#2563eb] text-white hover:bg-blue-700 font-medium"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
