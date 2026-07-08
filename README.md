# LPK Hana — Document Template Creator

Sandbox Next.js untuk membuat template dokumen (selain KK) seperti docs online.

## Jalankan

```bash
cd template-document-creator-by-king-ziddan
npm install
npm run dev
```

Buka [http://localhost:3001](http://localhost:3001) (port 3001 agar tidak bentrok dengan hana-system-fe di 3000)

## Fitur

- **Editor WYSIWYG** (TipTap) — bold, heading, align, list, highlight
- **Variabel** `{{nama_siswa}}` — sisipkan lewat tombol Variabel
- **Ukuran kertas** — A4, A3, Letter, Legal, Folio (portrait/landscape)
- **Margin** — atur per sisi (mm)
- **Simpan / muat** — localStorage browser
- **Preview** — uji isi variabel dengan data sample
- **Ekspor JSON** — format `lpkHanaTemplateVersion: 1` untuk integrasi ke hana-system-fe nanti
- **Impor JSON** — muat template dari file ekspor
- **Multi-halaman** — tambah/hapus halaman, scroll seperti docs online

## Format ekspor (untuk LPK Hana)

```json
{
  "lpkHanaTemplateVersion": 1,
  "exportedAt": "2026-06-29T...",
  "template": {
    "id": "...",
    "name": "Surat Keterangan",
    "paperSizeId": "a4-portrait",
    "margins": { "top": 25, "right": 20, "bottom": 25, "left": 25 },
    "html": "<p>...</p>",
    "pages": [{ "id": "...", "html": "<p>...</p>" }],
    "variables": ["nama_siswa", "nomor_surat"],
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

## Stack

- Next.js 16 (App Router)
- TipTap
- isomorphic-dompurify
- Tailwind CSS 4

## Catatan

- Template disimpan di **localStorage** (`lpk-hana-document-templates`) — untuk production nanti bisa pindah ke API/DB.
- Kartu Keluarga & Surat Tanggungan tetap pakai komponen React khusus di `hana-system-fe` (layout presisi).
