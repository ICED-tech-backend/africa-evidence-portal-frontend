/** In-memory (session-only) object URLs for files uploaded during the demo, so real PDFs/images can be previewed. */
const urls = new Map<string, { url: string; type: string }>();

export function rememberFile(key: string, file: File) {
  if (import.meta.env.MODE === 'single') return; // hosted viewer cannot embed object URLs
  try {
    urls.set(key, { url: URL.createObjectURL(file), type: file.type });
  } catch {
    /* object URLs unavailable */
  }
}
export function fileFor(key: string) {
  return urls.get(key);
}

export type FormatSupport = 'demo' | 'future' | 'unsupported';
export const FORMATS: { ext: string[]; label: string; support: FormatSupport; note: string }[] = [
  { ext: ['pdf'], label: 'PDF', support: 'demo', note: 'Mock text extraction and AI classification' },
  { ext: ['docx', 'doc'], label: 'Word', support: 'demo', note: 'Mock text extraction and AI classification' },
  { ext: ['jpg', 'jpeg', 'png'], label: 'JPEG / PNG', support: 'future', note: 'Stored; needs an OCR integration before extraction' },
  { ext: ['xlsx', 'xls'], label: 'Excel', support: 'future', note: 'Stored; dataset processing not yet agreed' },
  { ext: ['csv'], label: 'CSV', support: 'future', note: 'Stored; dataset processing not yet agreed' },
  { ext: ['sav'], label: 'SPSS (.sav)', support: 'future', note: 'Stored; needs a statistical-file integration' },
];
export function formatOf(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return { ext, fmt: FORMATS.find((f) => f.ext.includes(ext)) };
}
export const MAX_MB = 50;
