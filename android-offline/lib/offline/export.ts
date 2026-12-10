import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('Could not prepare the PDF'));
    reader.onload = () => {
      const value = reader.result;
      if (typeof value !== 'string' || !value.includes(',')) return reject(new Error('Could not prepare the PDF'));
      resolve(value.slice(value.indexOf(',') + 1));
    };
    reader.readAsDataURL(blob);
  });
}

/** On Android the share sheet lets the user choose where to save/send the PDF. */
export async function exportPdf(blob: Blob, title: string): Promise<'share' | 'download'> {
  const filename = `${title.replace(/\.pdf$/i, '').replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 80) || 'board'}.pdf`;
  if (Capacitor.isNativePlatform()) {
    const path = `exports/${Date.now()}-${filename}`;
    const written = await Filesystem.writeFile({ path, data: await toBase64(blob), directory: Directory.Cache, recursive: true });
    await Share.share({ title: 'Export PDF', dialogTitle: 'Save or share PDF', files: [written.uri] });
    return 'share';
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return 'download';
}
