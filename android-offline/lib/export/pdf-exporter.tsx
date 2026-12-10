import { BlendMode, degrees, PDFDocument, rgb, type PDFPage } from "pdf-lib";
import { renderToStaticMarkup } from "react-dom/server";
import { AnnotationShape } from "../../components/shapes/annotation-shape";
import { DEFAULT_BOARD_BACKGROUND } from "../viewer/defaults";
import type { Annotation } from "../../types/annotation";

export type ExportPage = { sourcePage?: number; background: string };
export type ExportOptions = { viewportScale?: number; gridType?: "none" | "dots" | "lines" };
export interface DocumentExporter { export(pdf: ArrayBuffer | null, annotations: Annotation[], pages?: ExportPage[], options?: ExportOptions): Promise<Blob>; }

/** Warn rather than silently lose marks made on the oversized drawing overlay. */
export function pagesWithContentOutside(annotations: Annotation[]): number[] {
  const pages = new Set<number>();
  for (const a of annotations) {
    if (!Number.isInteger(a.pageNumber) || a.pageNumber < 1) continue;
    const cx = a.x + a.width / 2, cy = a.y + a.height / 2;
    // AnnotationShape and its child both apply the rotation. Mirror what the
    // user sees; a circumscribed box intentionally errs on the safe side.
    const angle = (a.rotation || 0) * 2 * Math.PI / 180;
    const hw = (Math.abs(a.width * Math.cos(angle)) + Math.abs(a.height * Math.sin(angle))) / 2;
    const hh = (Math.abs(a.width * Math.sin(angle)) + Math.abs(a.height * Math.cos(angle))) / 2;
    const pad = Math.max(0, a.style?.strokeWidth || 0, a.type === "highlighter" ? 14 : 0) / 2000;
    if (cx - hw - pad < 0 || cy - hh - pad < 0 || cx + hw + pad > 1 || cy + hh + pad > 1 ||
      a.points?.some(p => p.x - pad < 0 || p.y - pad < 0 || p.x + pad > 1 || p.y + pad > 1)) pages.add(a.pageNumber);
  }
  return [...pages].sort((a, b) => a - b);
}

function parseBackground(hex: string) {
  if (!/^#[\da-f]{6}$/i.test(hex)) throw new Error("Export failed: a page background is invalid.");
  const n = parseInt(hex.slice(1), 16);
  return rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Split into ordered layers: highlighters need to multiply over the PDF itself. */
export function annotationLayers(annotations: Annotation[]): { multiply: boolean; annotations: Annotation[] }[] {
  const layers: { multiply: boolean; annotations: Annotation[] }[] = [];
  for (const annotation of annotations) {
    const multiply = annotation.type === "highlighter";
    const previous = layers.at(-1);
    // Separate highlighters, so overlaps of distinct strokes keep their opacity.
    if (!multiply && previous && !previous.multiply) previous.annotations.push(annotation);
    else layers.push({ multiply, annotations: [annotation] });
  }
  return layers;
}

/** Transform a visual upright overlay onto the source PDF's cropped/rotated page. */
export function overlayPlacement(page: PDFPage) {
  const crop = page.getCropBox(), media = page.getMediaBox();
  const x = Math.max(crop.x, media.x), y = Math.max(crop.y, media.y);
  const width = Math.min(crop.x + crop.width, media.x + media.width) - x;
  const height = Math.min(crop.y + crop.height, media.y + media.height) - y;
  const angle = ((page.getRotation().angle % 360) + 360) % 360;
  if (![0, 90, 180, 270].includes(angle) || width <= 0 || height <= 0) throw new Error("Export failed: unsupported PDF page rotation or crop box.");
  if (angle === 90) return { x: x + width, y, width: height, height: width, rotate: degrees(90) };
  if (angle === 180) return { x: x + width, y: y + height, width, height, rotate: degrees(180) };
  if (angle === 270) return { x, y: y + height, width: height, height: width, rotate: degrees(270) };
  return { x, y, width, height, rotate: degrees(0) };
}

function svgForLayer(annotations: Annotation[], viewportScale: number, gridType: ExportOptions["gridType"] = "none"): string {
  return renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="none">
      <defs>
        <marker id="arrowhead" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L0,6 L8,3 Z" fill="context-stroke" /></marker>
        <pattern id="dot-grid" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse"><circle cx="0" cy="0" r="2.5" fill="rgba(255,255,255,0.25)" /></pattern>
        <pattern id="line-grid" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" /></pattern>
      </defs>
      {gridType !== "none" && <rect width="1000" height="1000" fill={`url(#${gridType === "dots" ? "dot-grid" : "line-grid"})`} />}
      {annotations.map((annotation, i) => <AnnotationShape key={i} annotation={annotation} viewportScale={viewportScale} onPointerDown={() => {}} />)}
    </svg>
  );
}

async function verifyImageAnnotations(annotations: Annotation[]) {
  for (const annotation of annotations) {
    if (annotation.type !== "image") continue;
    // Remote images could be unavailable offline or taint the canvas. Do not
    // create an apparently successful PDF that silently drops an image.
    if (!annotation.content?.startsWith("data:image/")) throw new Error(`Export failed: an image on page ${annotation.pageNumber} is unavailable on this device.`);
    await new Promise<void>((resolve, reject) => {
      const image = new Image();
      const timer = setTimeout(() => reject(new Error(`Export failed: an image on page ${annotation.pageNumber} took too long to load.`)), 15000);
      image.onload = () => { clearTimeout(timer); resolve(); };
      image.onerror = () => { clearTimeout(timer); reject(new Error(`Export failed: an image on page ${annotation.pageNumber} could not be decoded.`)); };
      image.src = annotation.content!;
    });
  }
}

async function rasterizeSvg(svg: string, width: number, height: number): Promise<Uint8Array> {
  // Fixed bounded resolution prevents enormous PDF pages from exhausting memory.
  const scale = Math.min(2400 / Math.max(width, height), Math.sqrt(4_000_000 / (width * height)));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Export failed: this device cannot render the board.");
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      const timer = setTimeout(() => reject(new Error("Export failed: board rendering timed out.")), 30000);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); reject(new Error("Export failed: board rendering was blocked.")); };
      img.src = url;
    });
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Export failed: could not encode the board image.")), "image/png"));
    return new Uint8Array(await png.arrayBuffer());
  } finally { URL.revokeObjectURL(url); canvas.width = 1; canvas.height = 1; }
}

export const pdfExporter: DocumentExporter = {
  async export(pdf, annotations, pages, options = {}) {
    if (typeof document === "undefined") throw new Error("Export failed: a browser is required to render the board.");
    const srcDoc = pdf ? await PDFDocument.load(pdf) : null;
    const doc = await PDFDocument.create();
    // Blank board pages use the viewer's fixed 16:9 canvas even inside an imported PDF.
    const defaultWidth = 960;
    const defaultHeight = 540;
    let pageCount = pages?.length || srcDoc?.getPageCount() || 1;
    if (!pages?.length) for (const a of annotations) {
      if (Number.isInteger(a.pageNumber) && a.pageNumber > 0) pageCount = Math.max(pageCount, a.pageNumber);
    }
    for (const a of annotations) {
      if (!Number.isInteger(a.pageNumber) || a.pageNumber < 1 || a.pageNumber > pageCount ||
          !a.style || ![a.x, a.y, a.width, a.height, a.rotation, a.style.strokeWidth, a.style.opacity].every(Number.isFinite) ||
          a.width < 0 || a.height < 0 || a.style.strokeWidth < 0 || a.style.opacity < 0 || a.style.opacity > 1 ||
          a.points?.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
        throw new Error("Export failed: a board annotation is invalid or belongs to a missing page. Your original board was not changed.");
      }
    }
    await verifyImageAnnotations(annotations);
    for (let i = 0; i < pageCount; i++) {
      const meta = pages?.[i];
      let page: PDFPage;
      if (meta?.sourcePage !== undefined) {
        if (!srcDoc || !Number.isInteger(meta.sourcePage) || meta.sourcePage < 1 || meta.sourcePage > srcDoc.getPageCount()) throw new Error(`Export failed: source page ${meta.sourcePage} is unavailable.`);
        [page] = await doc.copyPages(srcDoc, [meta.sourcePage - 1]); doc.addPage(page);
      } else if (!pages?.length && srcDoc && i < srcDoc.getPageCount()) {
        [page] = await doc.copyPages(srcDoc, [i]); doc.addPage(page);
      } else {
        page = doc.addPage([defaultWidth, defaultHeight]);
        page.drawRectangle({ x: 0, y: 0, width: defaultWidth, height: defaultHeight, color: parseBackground(meta?.background || DEFAULT_BOARD_BACKGROUND) });
      }
      const placement = overlayPlacement(page);
      const pageAnnotations = annotations.filter(a => a.pageNumber === i + 1);
      const layers = annotationLayers(pageAnnotations);
      if (options.gridType && options.gridType !== "none") layers.unshift({ multiply: false, annotations: [] });
      for (let layerIndex = 0; layerIndex < layers.length; layerIndex++) {
        const layer = layers[layerIndex];
        const grid = layerIndex === 0 && options.gridType && options.gridType !== "none" ? options.gridType : "none";
        const svg = svgForLayer(layer.annotations, options.viewportScale ?? 1, grid);
        const image = await doc.embedPng(await rasterizeSvg(svg, placement.width, placement.height));
        page.drawImage(image, { ...placement, blendMode: layer.multiply ? BlendMode.Multiply : BlendMode.Normal });
      }
    }
    const bytes = Uint8Array.from(await doc.save());
    return new Blob([bytes], { type: "application/pdf" });
  },
};
