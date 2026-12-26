import createAvif, { type AVIFModule } from '@jsquash/avif/codec/enc/avif_enc.js';
import wasmUrl from '@jsquash/avif/codec/enc/avif_enc.wasm?url';
import { compress, type Codec } from './compress.ts';
import type { Pixels } from './ssimulacra2.ts';

export type PhotoRequest = { file: Blob; max: number };
export type PhotoResult = { blob: Blob } | { error: 'open' | 'encode' };

const post = (r: PhotoResult) => self.postMessage(r);

function draw(bmp: ImageBitmap, w = bmp.width, h = bmp.height): Pixels {
  const ctx = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return { data: ctx.getImageData(0, 0, w, h).data, width: w, height: h };
}

const decode = async (blob: Blob) => draw(await createImageBitmap(blob));

/** AVIF en WebAssembly: ningún navegador trae el compresor, pero casi todos lo muestran. */
async function avif(): Promise<Codec> {
  const mod: AVIFModule = await createAvif({ noInitialRun: true, locateFile: () => wasmUrl });
  return {
    decode,
    async encode({ data, width, height }, quality, fast) {
      const out = mod.encode(data as Uint8ClampedArray<ArrayBuffer>, width, height, {
        quality, speed: fast ? 8 : 6, subsample: 3, bitDepth: 8, qualityAlpha: -1, denoiseLevel: 0, tileColsLog2: 0,
        tileRowsLog2: 0, chromaDeltaQ: false, sharpness: 0, tune: 0, enableSharpYUV: false,
      });
      if (!out) throw new Error('avif');
      return new Blob([out.slice()], { type: 'image/avif' });
    },
  };
}

/** Compresor propio del navegador: WebP, o JPG donde no hay WebP. */
const native: Codec = {
  decode,
  async encode({ data, width, height }, quality) {
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext('2d')!.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);
    const webp = await canvas.convertToBlob({ type: 'image/webp', quality: quality / 100 });
    return webp.type === 'image/webp' ? webp : canvas.convertToBlob({ type: 'image/jpeg', quality: quality / 100 });
  },
};

/** Una foto que ya venía bien comprimida no mejora: se deja como está, salvo que traiga datos como la ubicación (EXIF). */
async function keep(file: Blob, blob: Blob, resized: boolean) {
  if (resized || file.size > blob.size || !/^image\/(jpeg|webp|avif)$/.test(file.type)) return blob;
  const bytes = new TextDecoder('latin1').decode(await file.arrayBuffer());
  return /exif|http:\/\/ns\.adobe\.com|photoshop/i.test(bytes) ? blob : file;
}

self.onmessage = async ({ data: { file, max } }: MessageEvent<PhotoRequest>) => {
  let img: Pixels;
  let resized: boolean;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    resized = s < 1;
    img = draw(bmp, Math.round(bmp.width * s), Math.round(bmp.height * s));
  } catch {
    return post({ error: 'open' });
  }
  try {
    const blob = await avif().then((codec) => compress(img, codec)).catch(() => compress(img, native));
    post({ blob: await keep(file, blob, resized) });
  } catch {
    post({ error: 'encode' });
  }
};
