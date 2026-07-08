'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Eye,
  Pencil,
  Printer,
  Save,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { TemplateSidebar } from './TemplateSidebar';
import { DocumentEditorPane } from './DocumentEditorPane';
import { DocumentCanvas } from './DocumentCanvas';
import { VariableInsertModal } from './VariableInsertModal';
import { PageSetupButton } from './PageSetupButton';
import type { DocumentTemplate } from '@/lib/types';
import { loadDefaultPageSetup } from '@/lib/pageSetupStorage';
import { getPageSizeCss, resolvePaperSize } from '@/lib/paperSizes';
import { formatPaperInch } from '@/lib/units';
import { buildSampleData, interpolateTemplate } from '@/lib/interpolate';
import {
  addPage,
  createPage,
  normalizeTemplate,
  removePage,
  updatePageHtml,
  variablesFromPages,
} from '@/lib/documentPages';
import {
  createEmptyTemplate,
  deleteTemplate,
  downloadJson,
  exportForLpkHana,
  importFromJsonFile,
  listTemplates,
  saveTemplate,
} from '@/lib/templateStorage';
import { importFromWordFile } from '@/lib/wordImport';
import DOMPurify from 'isomorphic-dompurify';

const STARTER_HTML = `<h2 style="text-align: center">SURAT KETERANGAN</h2>
<p>Nomor: {{nomor_surat}}</p>
<p><br></p>
<p>Yang bertanda tangan di bawah ini menerangkan bahwa:</p>
<p><br></p>
<p><strong>Nama</strong> : {{nama_siswa}}</p>
<p><strong>Program</strong> : {{nama_kursus}}</p>
<p><br></p>
<p>Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>
<p><br></p>
<p style="text-align: right">{{tanggal}}</p>
<p style="text-align: right"><strong>{{nama_perusahaan}}</strong></p>`;

function newDraft(): DocumentTemplate {
  const setup = loadDefaultPageSetup();
  const firstPage = createPage(STARTER_HTML);
  return createEmptyTemplate({
    name: 'Dokumen Tanpa Judul',
    paperSizeId: setup.paperSizeId,
    customPaper: setup.customPaper,
    margins: { ...setup.margins },
    gutterMm: setup.gutterMm,
    gutterPosition: setup.gutterPosition,
    pageGapMm: setup.pageGapMm,
    pages: [firstPage],
    variables: variablesFromPages([firstPage]),
  });
}

export function DocumentCreatorApp() {
  const [hydrated, setHydrated] = useState(false);
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [draft, setDraft] = useState<DocumentTemplate | null>(null);
  const [activePageId, setActivePageId] = useState('');
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [scale, setScale] = useState(0.85);
  const [varModalOpen, setVarModalOpen] = useState(false);
  const [previewData, setPreviewData] = useState<Record<string, string>>({});
  const [saveHint, setSaveHint] = useState('');
  const [wordImporting, setWordImporting] = useState(false);
  const insertVarRef = useRef<((name: string) => void) | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const wordImportInputRef = useRef<HTMLInputElement>(null);

  const refreshList = useCallback(() => {
    setTemplates(listTemplates());
  }, []);

  useEffect(() => {
    const initial = newDraft();
    setDraft(initial);
    setActivePageId(initial.pages[0].id);
    setTemplates(listTemplates());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!draft) return;
    setPreviewData(buildSampleData(draft.variables));
  }, [draft?.id, draft?.variables]);

  useEffect(() => {
    if (!draft) return;
    if (!draft.pages.some((p) => p.id === activePageId)) {
      setActivePageId(draft.pages[0]?.id ?? '');
    }
  }, [draft?.pages, activePageId, draft]);

  const updateDraft = (patch: Partial<DocumentTemplate>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
  };

  if (!hydrated || !draft) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
        Memuat editor…
      </div>
    );
  }

  const handleSave = () => {
    const saved = saveTemplate({
      ...draft,
      variables: variablesFromPages(draft.pages),
    });
    setDraft(saved);
    refreshList();
    setSaveHint('Tersimpan');
    setTimeout(() => setSaveHint(''), 2000);
  };

  const handleNew = () => {
    if (!confirm('Buat dokumen baru? Perubahan yang belum disimpan akan hilang.')) return;
    const next = newDraft();
    setDraft(next);
    setActivePageId(next.pages[0].id);
    setMode('edit');
  };

  const handleSelect = (id: string) => {
    const found = templates.find((t) => t.id === id) ?? listTemplates().find((t) => t.id === id);
    if (!found) return;
    setDraft(found);
    setActivePageId(found.pages[0].id);
    setMode('edit');
  };

  const handleDelete = (id: string) => {
    if (!confirm('Hapus template ini?')) return;
    deleteTemplate(id);
    refreshList();
    if (draft.id === id) {
      const next = newDraft();
      setDraft(next);
      setActivePageId(next.pages[0].id);
    }
  };

  const handleExport = () => {
    const payload = exportForLpkHana(draft);
    const safeName = draft.name.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_') || 'template';
    downloadJson(payload, `${safeName}.lpk-hana-template.json`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await importFromJsonFile(file);
      const raw = 'template' in parsed ? parsed.template : parsed;
      const template = normalizeTemplate(raw);
      const imported = saveTemplate({
        ...template,
        id: crypto.randomUUID(),
        name: `${template.name} (impor)`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setDraft(imported);
      setActivePageId(imported.pages[0].id);
      refreshList();
      setMode('edit');
    } catch {
      alert('Gagal mengimpor file JSON.');
    }
    e.target.value = '';
  };

  const handleImportWord = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWordImporting(true);
    try {
      const { template, warnings } = await importFromWordFile(file);
      const imported = saveTemplate({
        ...template,
        id: crypto.randomUUID(),
        updatedAt: new Date().toISOString(),
      });
      setDraft(imported);
      setActivePageId(imported.pages[0].id);
      refreshList();
      setMode('edit');
      if (warnings.length > 0) {
        alert(
          `Dokumen Word berhasil diimpor (${imported.pages.length} halaman).\n\nBeberapa bagian mungkin perlu dicek:\n• ${warnings.slice(0, 5).join('\n• ')}${warnings.length > 5 ? `\n• …dan ${warnings.length - 5} lainnya` : ''}`,
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mengimpor file Word.';
      alert(message);
    } finally {
      setWordImporting(false);
      e.target.value = '';
    }
  };

  const handlePrint = () => {
    const paper = resolvePaperSize(draft.paperSizeId, draft.customPaper);
    const pageSize = getPageSizeCss(paper);
    const style = document.createElement('style');
    style.id = 'dynamic-print-page';
    style.textContent = `@page { size: ${pageSize}; margin: 0; }`;
    document.head.appendChild(style);
    window.print();
    setTimeout(() => document.getElementById('dynamic-print-page')?.remove(), 1000);
  };

  const handleAddPage = () => {
    const activeIndex = draft.pages.findIndex((p) => p.id === activePageId);
    const next = addPage(draft, activeIndex >= 0 ? activeIndex : undefined);
    setDraft(next);
    const newPage = next.pages[activeIndex >= 0 ? activeIndex + 1 : next.pages.length - 1];
    setActivePageId(newPage.id);
  };

  const handleDeletePage = (pageId: string) => {
    if (draft.pages.length <= 1) return;
    if (!confirm('Hapus halaman ini?')) return;
    const next = removePage(draft, pageId);
    setDraft(next);
    if (pageId === activePageId) {
      setActivePageId(next.pages[0].id);
    }
  };

  const previewPages = draft.pages.map((p) => ({
    html: DOMPurify.sanitize(interpolateTemplate(p.html, previewData)),
  }));

  const paper = resolvePaperSize(draft.paperSizeId, draft.customPaper);

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      <header className="shrink-0 border-b border-slate-200 bg-white px-4 py-2 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-lg font-bold text-slate-800 whitespace-nowrap">LPK Hana Docs</span>
          <span className="text-xs text-slate-400 hidden sm:inline">Template Creator</span>
        </div>

        <input
          value={draft.name}
          onChange={(e) => updateDraft({ name: e.target.value })}
          className="flex-1 min-w-[140px] max-w-xs border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <PageSetupButton
          paperSizeId={draft.paperSizeId}
          customPaper={draft.customPaper}
          margins={draft.margins}
          gutterMm={draft.gutterMm}
          gutterPosition={draft.gutterPosition}
          pageGapMm={draft.pageGapMm}
          onApply={(patch) => updateDraft(patch)}
        />

        <span className="text-xs text-slate-500 hidden sm:inline">
          {draft.pages.length} halaman
        </span>

        <div className="flex items-center gap-1 ml-auto">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.4, +(s - 0.05).toFixed(2)))}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
            title="Zoom out"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-xs text-slate-500 w-10 text-center">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(1.5, +(s + 0.05).toFixed(2)))}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
            title="Zoom in"
          >
            <ZoomIn size={16} />
          </button>

          <span className="w-px h-6 bg-slate-200 mx-1" />

          <button
            type="button"
            onClick={() => setMode(mode === 'edit' ? 'preview' : 'edit')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm ${
              mode === 'preview' ? 'bg-violet-100 text-violet-700' : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            {mode === 'edit' ? <Eye size={15} /> : <Pencil size={15} />}
            {mode === 'preview' ? 'Preview' : 'Edit'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <Save size={15} />
            Simpan
          </button>
          {saveHint && <span className="text-xs text-emerald-600">{saveHint}</span>}

          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm border border-slate-200 hover:bg-slate-50"
            title="Ekspor untuk LPK Hana"
          >
            <Download size={15} />
            <span className="hidden sm:inline">Ekspor</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm border border-slate-200 hover:bg-slate-50"
          >
            <Printer size={15} />
            <span className="hidden sm:inline">Cetak</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <TemplateSidebar
          templates={templates}
          activeId={draft.id}
          onSelect={handleSelect}
          onNew={handleNew}
          onDelete={handleDelete}
          onImport={() => importInputRef.current?.click()}
          onImportWord={() => wordImportInputRef.current?.click()}
        />

        <main className="flex-1 min-w-0 flex flex-col">
          {mode === 'edit' ? (
            <DocumentEditorPane
              paperSizeId={draft.paperSizeId}
              customPaper={draft.customPaper}
              margins={draft.margins}
              gutterMm={draft.gutterMm}
              gutterPosition={draft.gutterPosition}
              pageGapMm={draft.pageGapMm}
              pages={draft.pages}
              activePageId={activePageId}
              scale={scale}
              onSelectPage={setActivePageId}
              onUpdatePage={(pageId, html) =>
                setDraft((d) => (d ? updatePageHtml(d, pageId, html) : d))
              }
              onAddPage={handleAddPage}
              onDeletePage={handleDeletePage}
              onInsertVariable={() => setVarModalOpen(true)}
              onEditorReady={(fn) => {
                insertVarRef.current = fn;
              }}
            />
          ) : (
            <div className="flex flex-1 min-h-0">
              <div className="flex-1 overflow-auto bg-slate-200/80 p-6 flex justify-center">
                <DocumentCanvas
                  paperSizeId={draft.paperSizeId}
                  customPaper={draft.customPaper}
                  margins={draft.margins}
                  gutterMm={draft.gutterMm}
                  gutterPosition={draft.gutterPosition}
                  pageGapMm={draft.pageGapMm}
                  pages={previewPages}
                  scale={scale}
                />
              </div>
              <aside className="w-72 shrink-0 border-l border-slate-200 bg-white p-4 overflow-y-auto">
                <h3 className="text-sm font-semibold text-slate-700 mb-1">Data Preview</h3>
                <p className="text-xs text-slate-400 mb-4">
                  Ubah nilai di bawah untuk menguji variabel <code>{'{{...}}'}</code>
                </p>
                <div className="space-y-3">
                  {draft.variables.length === 0 ? (
                    <p className="text-sm text-slate-400">Belum ada variabel</p>
                  ) : (
                    draft.variables.map((v) => (
                      <label key={v} className="block">
                        <span className="text-xs font-medium text-violet-600">{`{{${v}}}`}</span>
                        <input
                          value={previewData[v] ?? ''}
                          onChange={(e) =>
                            setPreviewData((prev) => ({ ...prev, [v]: e.target.value }))
                          }
                          className="mt-1 w-full border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                        />
                      </label>
                    ))
                  )}
                </div>
                <div className="mt-6 p-3 bg-slate-50 rounded-lg text-xs text-slate-500">
                  <p className="font-medium text-slate-600 mb-1">Info kertas</p>
                  <p>{paper.label}</p>
                  <p>{formatPaperInch(paper.widthMm, paper.heightMm)}</p>
                  <p className="mt-1">{draft.pages.length} halaman</p>
                </div>
              </aside>
            </div>
          )}
        </main>
      </div>

      <VariableInsertModal
        open={varModalOpen}
        onClose={() => setVarModalOpen(false)}
        onInsert={(name) => insertVarRef.current?.(name)}
      />

      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImportFile}
      />
      <input
        ref={wordImportInputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={handleImportWord}
      />

      {wordImporting && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30">
          <div className="bg-white rounded-xl shadow-xl px-6 py-4 text-sm text-slate-700">
            Mengimpor dokumen Word…
          </div>
        </div>
      )}
    </div>
  );
}
