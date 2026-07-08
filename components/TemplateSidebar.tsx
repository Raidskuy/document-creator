'use client';

import { FileText, FileType, Plus, Trash2, Upload } from 'lucide-react';
import clsx from 'clsx';
import type { DocumentTemplate } from '@/lib/types';
import { resolvePaperSize } from '@/lib/paperSizes';

interface TemplateSidebarProps {
  templates: DocumentTemplate[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onImport: () => void;
  onImportWord: () => void;
}

export function TemplateSidebar({
  templates,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onImport,
  onImportWord,
}: TemplateSidebarProps) {
  return (
    <aside className="w-64 shrink-0 border-r border-slate-200 bg-white flex flex-col h-full">
      <div className="p-3 border-b border-slate-100 space-y-2">
        <button
          type="button"
          onClick={onNew}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
        >
          <Plus size={16} />
          Dokumen Baru
        </button>
        <button
          type="button"
          onClick={onImportWord}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 text-blue-800 text-sm font-medium hover:bg-blue-100"
        >
          <FileType size={15} />
          Impor Word (.docx)
        </button>
        <button
          type="button"
          onClick={onImport}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm hover:bg-slate-50"
        >
          <Upload size={15} />
          Impor JSON
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide px-2 py-2">
          Template Tersimpan
        </p>
        {templates.length === 0 ? (
          <p className="text-sm text-slate-400 px-2 py-4 text-center">Belum ada template</p>
        ) : (
          <ul className="space-y-1">
            {templates.map((t) => {
              const paper = resolvePaperSize(t.paperSizeId, t.customPaper);
              return (
                <li key={t.id}>
                  <div
                    className={clsx(
                      'w-full flex items-start gap-2 px-3 py-2.5 rounded-lg group transition-colors',
                      activeId === t.id
                        ? 'bg-blue-50 border border-blue-200'
                        : 'hover:bg-slate-50 border border-transparent',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelect(t.id)}
                      className="flex items-start gap-2 min-w-0 flex-1 text-left"
                    >
                      <FileText size={16} className="text-slate-400 mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-800 truncate">{t.name}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {paper.label} · {t.pages?.length ?? 1} hal · {t.variables.length} var
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      title="Hapus"
                      onClick={() => onDelete(t.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
