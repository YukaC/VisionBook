import { ssimulacra2, type Pixels } from './ssimulacra2.ts';

/**
 * Compresión guiada por el ojo: en vez de una calidad fija para todas las fotos,
 * busca para cada una la compresión más fuerte que todavía se ve igual.
 *
 * 1. Arma una muestra con seis recortes, de los más lisos a los más detallados.
 * 2. Comprime la muestra con distintas calidades y mide cada resultado con SSIMULACRA 2.
 * 3. Comprime la foto entera una sola vez, con la calidad encontrada.
 */
export type Codec = {
  encode: (img: Pixels, quality: number, fast: boolean) => Promise<Blob>;
  decode: (blob: Blob) => Promise<Pixels>;
};

/**
 * Parecido que se busca con el original (0–100). Desde 70, quien no tiene el original al lado
 * no nota diferencias; los 4 puntos de más cubren el error de medir solo una muestra.
 */
export const TARGET = 74;
const TILE = 256;
const [COLS, ROWS] = [3, 2];
const [MIN, MAX] = [40, 94];
/** Si la foto entera fuera a tardar más que esto, se usa el modo rápido del compresor. */
const PATIENCE_MS = 4000;

/** Cuánto detalle hay en un recorte: diferencia media entre píxeles vecinos. */
function detail({ data, width }: Pixels, x0: number, y0: number) {
  let sum = 0;
  for (let y = y0; y < y0 + TILE - 2; y += 2) {
    for (let x = x0; x < x0 + TILE - 2; x += 2) {
      const i = (y * width + x) * 4 + 1;
      sum += Math.abs(data[i] - data[i + 4]) + Math.abs(data[i] - data[i + width * 4]);
    }
  }
  return sum;
}

export function sample(img: Pixels): Pixels {
  const [nx, ny] = [Math.floor(img.width / TILE), Math.floor(img.height / TILE)];
  const count = COLS * ROWS;
  if (nx * ny <= count) return img;
  const tiles = Array.from({ length: nx * ny }, (_, i) => {
    const [x, y] = [(i % nx) * TILE, Math.floor(i / nx) * TILE];
    return { x, y, d: detail(img, x, y) };
  }).sort((a, b) => a.d - b.d);
  const out = { data: new Uint8ClampedArray(count * TILE * TILE * 4), width: COLS * TILE, height: ROWS * TILE };
  for (let n = 0; n < count; n++) {
    const { x, y } = tiles[Math.floor(((n + 0.5) / count) * tiles.length)];
    const [ox, oy] = [(n % COLS) * TILE, Math.floor(n / COLS) * TILE];
    for (let r = 0; r < TILE; r++) {
      const from = ((y + r) * img.width + x) * 4;
      out.data.set(img.data.subarray(from, from + TILE * 4), ((oy + r) * out.width + ox) * 4);
    }
  }
  return out;
}

export async function findQuality(img: Pixels, codec: Codec, target = TARGET) {
  const part = sample(img);
  const scale = (img.width * img.height) / (part.width * part.height);
  let [lo, hi]: ([q: number, score: number] | null)[] = [null, null];
  let quality = 62;
  let fast = false;
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    const blob = await codec.encode(part, quality, fast);
    if (!fast && (performance.now() - start) * scale > PATIENCE_MS) {
      fast = true;
      continue;
    }
    const score = ssimulacra2(part, await codec.decode(blob));
    if (score >= target) hi = [quality, score];
    else lo = [quality, score];
    if (hi && hi[1] - target < 0.8) break;
    // Entre dos medidas se interpola; con una sola, cada punto de calidad vale cerca de medio punto de parecido.
    const next = lo && hi ? lo[0] + ((target - lo[1]) / (hi[1] - lo[1])) * (hi[0] - lo[0]) : quality + (target - score) * 1.9;
    quality = Math.min(MAX, Math.max(MIN, Math.ceil(next)));
    if (quality === lo?.[0] || quality === hi?.[0]) break;
  }
  return { quality: hi ? hi[0] : quality, fast };
}

export async function compress(img: Pixels, codec: Codec) {
  const { quality, fast } = await findQuality(img, codec);
  return codec.encode(img, quality, fast);
}
