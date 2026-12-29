// El texto que de verdad trae un PDF, página por página.
import { readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export async function paginasPDF(archivo: string): Promise<string[]> {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(archivo)), verbosity: 0 }).promise, l: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) { const t = await (await doc.getPage(i)).getTextContent(); l.push(t.items.map((x) => ('str' in x ? x.str : '')).join(' ').replace(/\s+/g, ' ').trim()); }
  await doc.loadingTask.destroy();
  return l;
}
