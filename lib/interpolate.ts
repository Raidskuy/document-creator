/** Ekstrak semua {{variabel}} dari HTML */
export function extractVariables(html: string): string[] {
  const found = new Set<string>();
  const re = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    found.add(match[1].trim());
  }
  return Array.from(found).sort();
}

/** Ganti {{key}} dengan data — key mendukung dot notation sederhana */
export function interpolateTemplate(
  template: string,
  data: Record<string, string>,
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, key: string) => {
    const trimmed = key.trim();
    if (trimmed in data) return data[trimmed] ?? '';
    const nested = trimmed.split('.');
    if (nested.length === 2 && nested[0] in data) {
      return data[trimmed] ?? '';
    }
    return '';
  });
}

export function buildSampleData(variables: string[]): Record<string, string> {
  const samples: Record<string, string> = {
    nama_siswa: 'Ziddan Azzaky',
    nama_kursus: 'Dasar Pemrograman Web',
    nilai_akhir: '95',
    tanggal: new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    nama_perusahaan: 'PT. LPK Hana',
    alamat: 'Jl. Contoh No. 123, Jakarta',
    nomor_surat: '001/LPK/2026',
  };

  const result: Record<string, string> = {};
  for (const v of variables) {
    result[v] = samples[v] ?? `[${v}]`;
  }
  return result;
}
