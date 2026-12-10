import { cp, mkdir } from 'node:fs/promises';

// PDF.js uses these resources for non-Latin fonts and CMaps. Bundle them; no CDN.
await mkdir('dist/pdfjs', { recursive: true });
for (const directory of ['cmaps', 'standard_fonts']) {
  await cp(`node_modules/pdfjs-dist/${directory}`, `dist/pdfjs/${directory}`, { recursive: true });
}
