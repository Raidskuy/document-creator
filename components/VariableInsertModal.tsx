'use client';

import { useState } from 'react';

interface VariableInsertModalProps {
  open: boolean;
  onClose: () => void;
  onInsert: (name: string) => void;
}

export function VariableInsertModal({ open, onClose, onInsert }: VariableInsertModalProps) {
  const [name, setName] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim().replace(/\s+/g, '_').toLowerCase();
    if (!trimmed) return;
    onInsert(trimmed);
    setName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5">
        <h3 className="text-lg font-semibold text-slate-800 mb-1">Sisipkan Variabel</h3>
        <p className="text-sm text-slate-500 mb-4">
          Variabel akan disimpan sebagai <code className="text-violet-600">{'{{nama_variabel}}'}</code> dan
          diganti saat preview / cetak.
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="contoh: nama_siswa"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-sm rounded-lg text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              Sisipkan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
