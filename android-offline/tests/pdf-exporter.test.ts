import { describe, expect, it } from 'vitest';
import { degrees, PDFDocument } from 'pdf-lib';
import { annotationLayers, overlayPlacement, pagesWithContentOutside } from '../lib/export/pdf-exporter';
import type { Annotation } from '../types/annotation';

const mark = (overrides: Partial<Annotation> = {}): Annotation => ({
  id: 'a', documentId: '', pageNumber: 1, type: 'ink', x: .2, y: .2, width: .2, height: .2,
  rotation: 0, style: { color: '#000000', strokeWidth: 10, opacity: 1 }, createdAt: '', updatedAt: '', ...overrides,
});

describe('PDF export composition', () => {
  it('preserves stacking order and isolates overlapping highlighters', () => {
    const items = [mark(), mark(), mark({ type: 'highlighter' }), mark({ type: 'highlighter' }), mark()];
    expect(annotationLayers(items).map(l => [l.multiply, l.annotations.length])).toEqual([[false, 2], [true, 1], [true, 1], [false, 1]]);
  });
  it('warns for marks and stroke thickness outside the page, once per page', () => {
    expect(pagesWithContentOutside([mark(), mark({ pageNumber: 2, x: .995, width: .01 }), mark({ pageNumber: 2, points: [{ x: -0.1, y: .5 }] }), mark({ pageNumber: 3, x: .97, width: .01, rotation: 45 })])).toEqual([2, 3]);
    expect(pagesWithContentOutside([mark({ x: .001, width: .2 })])).toEqual([1]);
  });
  it('places overlays correctly for all right-angle PDF rotations and crop offsets', async () => {
    const doc = await PDFDocument.create(); const page = doc.addPage([400, 300]);
    page.setCropBox(20, 30, 200, 100);
    const expected = [ [20,30,200,100], [220,30,100,200], [220,130,200,100], [20,130,100,200] ];
    for (const [index, angle] of [0, 90, 180, 270].entries()) {
      page.setRotation(degrees(angle)); const p = overlayPlacement(page);
      expect([p.x,p.y,p.width,p.height]).toEqual(expected[index]); expect(p.rotate.angle).toBe(angle);
    }
  });
  it('uses the crop and media box intersection', async () => {
    const doc = await PDFDocument.create(); const page = doc.addPage([400, 300]);
    page.setCropBox(-20, -10, 100, 100);
    expect(overlayPlacement(page)).toMatchObject({ x: 0, y: 0, width: 80, height: 90 });
  });
});
