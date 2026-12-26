/**
 * SSIMULACRA 2: qué tan parecidas se ven dos imágenes para el ojo humano.
 * 100 = idénticas · 80 = no se notan diferencias ni comparando · 70 = casi no se notan · 50 = se notan.
 *
 * Portado de https://github.com/rust-av/ssimulacra2 (BSD-2-Clause, © the rav1e contributors),
 * basado en https://github.com/cloudinary/ssimulacra2 (BSD-3-Clause, © Cloudinary / Jon Sneyers).
 * Las licencias completas están en THIRD_PARTY.md.
 */
export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
type Planes = [Float32Array, Float32Array, Float32Array];

const SCALES = 6;
/** Por canal y por escala: SSIM, borde inventado y detalle perdido (promedio); los mismos tres (norma 4). */
const WEIGHTS = [
  // X (rojo–verde)
  0, 0.0007376606707406586, 0, 0, 0.0007793481682867309, 0,
  0, 0.0004371155730107379, 0, 1.1041726426657346, 0.00066284834129271, 0.00015231632783718752,
  0, 0.0016406437456599754, 0, 1.8422455520539298, 11.441172603757666, 0,
  0.0007989109436015163, 0.000176816438078653, 0, 1.8787594979546387, 10.94906990605142, 0,
  0.0007289346991508072, 0.9677937080626833, 0, 0.00014003424285435884, 0.9981766977854967, 0.00031949755934435053,
  0.0004550992113792063, 0, 0, 0.0013648766163243398, 0, 0,
  // Y (luz)
  0, 0, 0, 7.466890328078848, 0, 17.445833984131262,
  0.0006235601634041466, 0, 0, 6.683678146179332, 0.00037724407979611296, 1.027889937768264,
  225.20515300849274, 0, 0, 19.213238186143016, 0.0011401524586618361, 0.001237755635509985,
  176.39317598450694, 0, 0, 24.43300999870476, 0.28520802612117757, 0.0004485436923833408,
  0, 0, 0, 34.77906344483772, 44.835625328877896, 0,
  0, 0, 0, 0, 0, 0,
  // B (azul–amarillo)
  0, 0.0008680556573291698, 0, 0, 0, 0,
  0, 0.0005313191874358747, 0, 0.00016533814161379112, 0, 0,
  0, 0, 0, 0.0004179171803251336, 0.0017290828234722833, 0,
  0.0020827005846636437, 0, 0, 8.826982764996862, 23.19243343998926, 0,
  95.1080498811086, 0.9863978034400682, 0.9834382792465353, 0.0012286405048278493, 171.2667255897307, 0.9807858872435379,
  0, 0, 0, 0.0005130064588990679, 0, 0.00010854057858411537,
];

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
const BIAS = 0.0037930734;
const BIAS_ROOT = Math.cbrt(BIAS);

// Gaussiana de sigma 1,5.
const R = 5;
const KERNEL = (() => {
  const k = Array.from({ length: R + 1 }, (_, i) => Math.exp(-(i * i) / 4.5));
  const sum = k[0] + 2 * k.slice(1).reduce((a, b) => a + b, 0);
  return k.map((v) => v / sum);
})();

function linear({ data, width, height }: Pixels): Planes {
  const n = width * height;
  const out: Planes = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) out[c][i] = LINEAR[data[i * 4 + c]];
  return out;
}

function half(planes: Planes, w: number, h: number): Planes {
  const [W, H] = [(w + 1) >> 1, (h + 1) >> 1];
  return planes.map((p) => {
    const out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      const [a, b] = [2 * y * w, Math.min(2 * y + 1, h - 1) * w];
      for (let x = 0; x < W; x++) {
        const [l, r] = [2 * x, Math.min(2 * x + 1, w - 1)];
        out[y * W + x] = (p[a + l] + p[a + r] + p[b + l] + p[b + r]) / 4;
      }
    }
    return out;
  }) as Planes;
}

/** Espacio de color XYB, corrido para que los tres canales queden cerca de 0–1. */
function xyb([r, g, b]: Planes): Planes {
  const n = r.length;
  const [X, Y, B] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) {
    const l = Math.cbrt(0.3 * r[i] + 0.622 * g[i] + 0.078 * b[i] + BIAS) - BIAS_ROOT;
    const m = Math.cbrt(0.23 * r[i] + 0.692 * g[i] + 0.078 * b[i] + BIAS) - BIAS_ROOT;
    const s = Math.cbrt(0.24342269 * r[i] + 0.20476745 * g[i] + 0.55180986 * b[i] + BIAS) - BIAS_ROOT;
    const y = (l + m) / 2;
    X[i] = ((l - m) / 2) * 14 + 0.42;
    Y[i] = y + 0.01;
    B[i] = s - y + 0.55;
  }
  return [X, Y, B];
}

function blur(src: Float32Array, w: number, h: number) {
  const mid = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let v = src[row + x] * KERNEL[0];
      for (let k = 1; k <= R; k++) v += ((x >= k ? src[row + x - k] : 0) + (x + k < w ? src[row + x + k] : 0)) * KERNEL[k];
      mid[row + x] = v;
    }
  }
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let v = mid[row + x] * KERNEL[0];
      for (let k = 1; k <= R; k++) v += ((y >= k ? mid[row + x - k * w] : 0) + (y + k < h ? mid[row + x + k * w] : 0)) * KERNEL[k];
      out[row + x] = v;
    }
  }
  return out;
}

const times = (a: Float32Array, b: Float32Array) => a.map((v, i) => v * b[i]);

/** Los seis errores de un canal en una escala, en el orden de WEIGHTS. */
function errors(a: Float32Array, b: Float32Array, w: number, h: number) {
  const [ma, mb] = [blur(a, w, h), blur(b, w, h)];
  const [aa, bb, ab] = [blur(times(a, a), w, h), blur(times(b, b), w, h), blur(times(a, b), w, h)];
  const mean = [0, 0, 0];
  const peak = [0, 0, 0];
  for (let i = 0; i < a.length; i++) {
    const dm = ma[i] - mb[i];
    const ssim = ((1 - dm * dm) * (2 * (ab[i] - ma[i] * mb[i]) + 0.0009)) / (aa[i] - ma[i] * ma[i] + (bb[i] - mb[i] * mb[i]) + 0.0009);
    const edge = (1 + Math.abs(b[i] - mb[i])) / (1 + Math.abs(a[i] - ma[i])) - 1;
    const e = [Math.max(0, 1 - ssim), Math.max(0, edge), Math.max(0, -edge)];
    for (let k = 0; k < 3; k++) {
      mean[k] += e[k];
      peak[k] += e[k] ** 4;
    }
  }
  return [...mean.map((v) => v / a.length), ...peak.map((v) => (v / a.length) ** 0.25)];
}

export function ssimulacra2(original: Pixels, copy: Pixels) {
  let { width: w, height: h } = original;
  if (copy.width !== w || copy.height !== h) throw new Error('Las dos imágenes tienen que medir lo mismo.');
  let [a, b] = [linear(original), linear(copy)];
  let sum = 0;
  for (let scale = 0; scale < SCALES && w >= 8 && h >= 8; scale++) {
    if (scale) {
      [a, b] = [half(a, w, h), half(b, w, h)];
      [w, h] = [(w + 1) >> 1, (h + 1) >> 1];
    }
    const [pa, pb] = [xyb(a), xyb(b)];
    for (let c = 0; c < 3; c++) errors(pa[c], pb[c], w, h).forEach((e, k) => { sum += e * WEIGHTS[(c * SCALES + scale) * 6 + k]; });
  }
  sum *= 0.9562382616834844;
  sum = 6.248496625763138e-5 * sum ** 3 - 0.020884521182843837 * sum ** 2 + 2.326765642916932 * sum;
  return sum > 0 ? 100 - 10 * sum ** 0.6276336467831387 : 100;
}
