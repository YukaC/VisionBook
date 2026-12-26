import { describe, expect, it } from 'vitest';
import { compress, findQuality, sample, TARGET, type Codec } from '../src/lib/compress.ts';
import { ssimulacra2, type Pixels } from '../src/lib/ssimulacra2.ts';

/** Imagen repetible: degradé con textura más fuerte hacia la derecha. */
function photo(width: number, height: number): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = (((x * 73) ^ (y * 151)) % 64) * (x / width);
      data.set([60 + (x * 150) / width + t, 40 + (y * 150) / height + t, 120 + t, 255], (y * width + x) * 4);
    }
  }
  return { data, width, height };
}
const posterize = (img: Pixels, step: number): Pixels => ({ ...img, data: img.data.map((v, i) => (i % 4 === 3 ? 255 : Math.round(v / step) * step)) });

/** Compresor de mentira: a menos calidad, menos tonos. */
function fake() {
  const seen: { width: number; quality: number }[] = [];
  const store = new Map<Blob, Pixels>();
  const codec: Codec = {
    async encode(img, quality) {
      seen.push({ width: img.width, quality });
      const blob = new Blob([String(quality)]);
      store.set(blob, posterize(img, 1 + (100 - quality) / 4));
      return blob;
    },
    decode: async (blob) => store.get(blob)!,
  };
  return { codec, seen, store };
}

describe('SSIMULACRA 2', () => {
  it('da 100 con la misma imagen y baja a medida que empeora', () => {
    const img = photo(256, 192);
    const scores = [4, 12, 32].map((s) => ssimulacra2(img, posterize(img, s)));
    expect(ssimulacra2(img, img)).toBe(100);
    expect(scores[0]).toBeGreaterThan(scores[1]);
    expect(scores[1]).toBeGreaterThan(scores[2]);
  });
  it('coincide con la implementación de referencia en el rango que usamos', () => {
    // Valores de la versión en Rust (rust-av/ssimulacra2 0.5.1) sobre las mismas imágenes.
    const img = photo(256, 192);
    expect(Math.abs(ssimulacra2(img, posterize(img, 6)) - 90.38)).toBeLessThan(1);
    expect(Math.abs(ssimulacra2(img, posterize(img, 12)) - 77.19)).toBeLessThan(1);
  });
});

describe('compresión de fotos', () => {
  it('mide sobre una muestra de recortes y usa entera la foto chica', () => {
    const big = sample(photo(1600, 1200));
    expect([big.width, big.height]).toEqual([768, 512]);
    const small = photo(300, 200);
    expect(sample(small)).toBe(small);
  });
  it('encuentra la calidad más baja que cumple el parecido', async () => {
    const img = photo(600, 400);
    const { codec, store } = fake();
    const { quality } = await findQuality(img, codec);
    const score = async (q: number) => ssimulacra2(img, store.get(await codec.encode(img, q, false))!);
    expect(await score(quality)).toBeGreaterThanOrEqual(TARGET);
    expect(await score(quality - 6)).toBeLessThan(TARGET);
  });
  it('comprime la foto entera una sola vez', async () => {
    const { codec, seen } = fake();
    await compress(photo(1600, 1200), codec);
    expect(seen.filter((s) => s.width === 1600)).toHaveLength(1);
    expect(seen.length).toBeLessThanOrEqual(6);
  });
});
