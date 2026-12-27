import { artUrl } from './art.ts';
import type { Cell, Tone } from './model.ts';
import type { PhotoRequest, PhotoResult } from './photo.worker.ts';

export type Format = 'compu' | 'celu' | 'a4';
type Rect = [x: number, y: number, w: number, h: number];

/** Posiciones de las 8 piezas en una grilla propia de cada formato. */
export const FORMATS: Record<Format, { name: string; size: [number, number]; grid: [number, number]; rects: Rect[] }> = {
  compu: { name: 'Compu', size: [2560, 1440], grid: [12, 8], rects: [[0, 0, 3, 5], [3, 0, 3, 3], [6, 0, 6, 4], [3, 3, 3, 2], [0, 5, 3, 3], [3, 5, 3, 3], [6, 4, 3, 4], [9, 4, 3, 4]] },
  celu: { name: 'Celular', size: [1170, 2532], grid: [6, 12], rects: [[0, 3, 3, 4], [3, 3, 3, 2], [0, 0, 6, 3], [3, 5, 3, 2], [0, 7, 3, 3], [3, 7, 3, 2], [3, 9, 3, 3], [0, 10, 3, 2]] },
  a4: { name: 'Hoja A4', size: [2480, 3508], grid: [6, 9], rects: [[0, 3, 2, 3], [2, 3, 2, 2], [0, 0, 6, 3], [2, 5, 2, 1], [4, 3, 2, 3], [0, 6, 2, 3], [2, 6, 2, 3], [4, 6, 2, 3]] },
};
export const TONES: Record<Tone, [bg: string, ink: string]> = {
  rosa: ['#f4cdd3', '#4a2136'], frambuesa: ['#a93459', '#fff6ee'], manteca: ['#f3cf73', '#4a2136'], hoja: ['#4f6b3f', '#fff6ee'], ciruela: ['#4a2136', '#f4cdd3'],
};
export const PAPER = '#fffaf7';
const GAP = 0.011;

/** Marco de cada pieza en fracciones 0–1 del tablero, con la misma separación en ambos ejes. */
export function frames(format: Format) {
  const { size: [W, H], grid: [gx, gy], rects } = FORMATS[format];
  const g = GAP * Math.max(W, H);
  const cw = (W - g) / gx;
  const ch = (H - g) / gy;
  return rects.map(([x, y, w, h]) => ({ x: (g + x * cw) / W, y: (g + y * ch) / H, w: (w * cw - g) / W, h: (h * ch - g) / H }));
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('No pudimos leer una de las imágenes.'));
    img.src = url;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

export async function renderBoard(cells: Cell[], format: Format, photoUrl: (id: string) => Promise<string>) {
  const [W, H] = FORMATS[format].size;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  await document.fonts.load('80px "Young Serif"');
  const fs = frames(format);
  for (const [i, cell] of cells.entries()) {
    const [x, y, w, h] = [fs[i].x * W, fs[i].y * H, fs[i].w * W, fs[i].h * H].map(Math.round);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.max(W, H) * 0.009);
    ctx.clip();
    if (cell.kind === 'text') {
      const [bg, ink] = TONES[cell.tone];
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let px = Math.min(w, h) * 0.3;
      let lines: string[];
      do {
        px *= 0.93;
        ctx.font = `${px}px "Young Serif"`;
        lines = wrap(ctx, cell.text, w * 0.84);
      } while (px > 12 && (lines.length * px * 1.15 > h * 0.8 || lines.some((l) => ctx.measureText(l).width > w * 0.84)));
      lines.forEach((l, n) => ctx.fillText(l, x + w / 2, y + h / 2 + (n - (lines.length - 1) / 2) * px * 1.15));
    } else {
      const img = await loadImage(cell.kind === 'art' ? artUrl(cell.art, w, h) : await photoUrl(cell.id));
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const [iw, ih] = [img.naturalWidth * s, img.naturalHeight * s];
      const [px, py] = cell.kind === 'photo' ? [cell.x / 100, cell.y / 100] : [0.5, 0.5];
      ctx.drawImage(img, x + (w - iw) * px, y + (h - ih) * py, iw, ih);
    }
    ctx.restore();
  }
  return new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('No pudimos armar la imagen.'))), 'image/png'));
}

/** Achica y comprime la foto en el navegador antes de guardarla. */
export async function shrinkPhoto(file: Blob, max = 1600) {
  // La demo es un solo HTML: no carga el compresor AVIF.
  if (import.meta.env.MODE === 'demo' || typeof OffscreenCanvas === 'undefined') return shrinkBasic(file, max);
  const worker = new Worker(new URL('./photo.worker.ts', import.meta.url), { type: 'module' });
  const result = await new Promise<PhotoResult>((ok) => {
    worker.onmessage = (e: MessageEvent<PhotoResult>) => ok(e.data);
    worker.onerror = () => ok({ error: 'encode' });
    worker.postMessage({ file, max } satisfies PhotoRequest);
  });
  worker.terminate();
  if ('blob' in result) return result.blob;
  if (result.error === 'open') throw new Error(CANT_OPEN);
  return shrinkBasic(file, max);
}

const CANT_OPEN = 'No pudimos abrir esa imagen. Probá con un JPG o PNG.';

/** Sin compresor propio: JPG con calidad fija. */
async function shrinkBasic(file: Blob, max: number) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error(CANT_OPEN);
  });
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * s);
  canvas.height = Math.round(bmp.height * s);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('No pudimos preparar la foto.'))), 'image/jpeg', 0.84));
}
