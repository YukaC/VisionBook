// Ilustraciones originales del proyecto (MIT). Cada una llena un cuadrado de 200×200 y soporta recorte:
// lo importante queda en la franja central, porque en las piezas anchas se ve poco más de la mitad del alto.
// Comparten el trazo del pie de la portada: contorno ciruela, dos tonos por color y nervaduras.
const P = {
  tinta: '#3d1b2d', rosa: '#f4cdd3', palo: '#fbe6e6', fram: '#a93459', coral: '#e2798a', ciruela: '#4a2136',
  hoja: '#5f7f4d', clara: '#8aa673', salvia: '#c8d5b5', manteca: '#f3cf73', crema: '#fff8f5', cielo: '#c9dde0', agua: '#8fb8bd', tierra: '#c97f5f',
};
/** Tono de sombra de cada color, para los pétalos de atrás y las caras que no reciben luz. */
const S: Record<string, string> = {
  [P.rosa]: '#e3a3b0', [P.fram]: '#872347', [P.coral]: '#c95b72', [P.ciruela]: '#351526', [P.hoja]: '#48643a', [P.clara]: '#6f8f5c',
  [P.salvia]: '#a9bd92', [P.manteca]: '#dda94a', [P.crema]: '#eed3cd', [P.cielo]: '#a6c5ca', [P.agua]: '#6b9aa1', [P.tierra]: '#a7614a',
};
const f = (n: number) => +n.toFixed(1);
const turn = (n: number, from = 0) => Array.from({ length: n }, (_, i) => f(from + (i * 360) / n));

const bg = (c: string) => `<path d="M0 0h200v200H0z" fill="${c}"/>`;
/** Todo lo dibujado va dentro de un grupo con el mismo contorno. */
const ink = (body: string, w = 2.4) => `<g stroke="${P.tinta}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
const shape = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
/** Relleno sin contorno, para sombras y luces. */
const tint = (d: string, c: string, o = 1) => `<path d="${d}" fill="${c}" stroke="none"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const line = (d: string, c: string = P.tinta, w = 2.4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
/** Caño o tallo grueso con contorno propio. */
const tube = (d: string, c: string, w: number) => line(d, P.tinta, w + 4.4) + line(d, c, w);
const at = (x: number, y: number, body: string, r = 0, s = 1) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''}${s !== 1 ? ` scale(${s})` : ''}">${body}</g>`;

const leaf = (x: number, y: number, l: number, r: number, c: string = P.clara) =>
  at(x, y, shape(`M0 0C${f(-l * 0.42)} ${f(-l * 0.25)} ${f(-l * 0.34)} ${f(-l * 0.76)} 0 ${-l}C${f(l * 0.34)} ${f(-l * 0.76)} ${f(l * 0.42)} ${f(-l * 0.25)} 0 0Z`, c) + line(`M0 ${f(-l * 0.12)}V${f(-l * 0.72)}`, S[c], 1.5), r);
/** Contorno de una flor de radio `r`: se afina en las chicas para que no se empasten. */
const fine = (r: number, k = 1) => f(Math.min(2.4, 0.9 + r * 0.075) * k);
const daisy = (x: number, y: number, r: number, c: string, core: string = P.manteca) => at(x, y, `<g stroke-width="${fine(r)}">` +
  turn(8, 22.5).map((a) => `<ellipse rx="${f(r * 0.24)}" ry="${f(r * 0.46)}" cy="${f(-r * 0.54)}" fill="${S[c]}" transform="rotate(${a})"/>`).join('')
  + turn(8).map((a) => `<ellipse rx="${f(r * 0.23)}" ry="${f(r * 0.42)}" cy="${f(-r * 0.5)}" fill="${c}" transform="rotate(${a})"/>`).join('')
  + `<circle r="${f(r * 0.3)}" fill="${core}"/>` + turn(5).map((a) => `<circle r="${f(r * 0.05)}" cy="${f(-r * 0.15)}" fill="${P.tinta}" stroke="none" transform="rotate(${a})"/>`).join('') + '</g>');
const cosmos = (x: number, y: number, r: number, c: string, core: string = P.manteca) => at(x, y,
  turn(6).map((a) => shape('M0 0C-11-7-11-20-6-23q3 3 6 0 3 3 6 0C11-20 11-7 0 0Z', c).replace('/>', ` stroke-width="${fine(r, 23 / r)}" transform="rotate(${a})"/>`)).join('')
  + turn(6).map((a) => line('M0-10v-6', S[c], 1.6).replace('/>', ` transform="rotate(${a})"/>`)).join('') + `<circle r="5" fill="${core}" stroke-width="${fine(r, 23 / r)}"/>`, 0, f(r) / 23);
const tulip = (x: number, y: number, h: number, c: string, r = 0) => at(x, y,
  `<g stroke-width="${fine(h * 0.6, 40 / h)}">${shape('M-14 -22C-12 -31 -8 -37 -5 -40l5 8 5-8c3 3 7 9 9 18Z', S[c])}${shape('M0 0C-15 1-20-14-16-35-7-29-1-18 0 0ZM0 0C15 1 20-14 16-35 7-29 1-18 0 0Z', c)}${shape('M0 1C-11-5-10-23 0-34 10-23 11-5 0 1Z', c)}</g>`, r, h / 40);
const spike = (x: number, y: number, c: string, s = 1) => at(x, y,
  [0, 1, 2, 3, 4].map((i) => at(0, -i * 8, `<ellipse rx="4.4" ry="6.4" cx="-5" fill="${S[c]}" transform="rotate(-34)"/><ellipse rx="4.4" ry="6.4" cx="5" fill="${S[c]}" transform="rotate(34)"/><ellipse rx="4.3" ry="6" fill="${c}"/>`, 0, 1 - i * 0.1)).join('') + `<ellipse rx="2.8" ry="4.6" cy="-39" fill="${c}"/>`, 0, s);
/** Mata de helecho que sale de (x, y) con el largo `l`. */
const fern = (x: number, y: number, l: number, r: number, c: string = P.hoja) => at(x, y,
  line(`M0 0V${-l}`, S[c], 2.2) + [0.2, 0.36, 0.52, 0.68, 0.82].map((k, i) => { const w = l * (0.26 - i * 0.035); const t = f(-l * k); return shape(`M0 ${t}q${f(-w * 0.9)} ${f(w * 0.1)} ${f(-w * 1.1)} ${f(-w * 0.8)} ${f(w)} ${f(-w * 0.1)} ${f(w * 1.1)} ${f(w * 0.8)}Zm0 0q${f(w * 0.9)} ${f(w * 0.1)} ${f(w * 1.1)} ${f(-w * 0.8)} ${f(-w)} ${f(-w * 0.1)} ${f(-w * 1.1)} ${f(w * 0.8)}Z`, c); }).join('') + shape(`M0 ${f(-l * 0.9)}q${f(-l * 0.08)} ${f(-l * 0.1)} 0 ${f(-l * 0.22)} ${f(l * 0.08)} ${f(l * 0.12)} 0 ${f(l * 0.22)}Z`, c), r);
/** Pasto a todo el ancho, con hojas curvas de largos distintos. */
const grass = (y: number, c: string, h = 15, from = 0, to = 200) => {
  let d = `M${from - 4} 206V${y}`;
  for (let x = from - 4, i = 0; x < to; i++) { const w = [7, 9, 6, 8][i % 4]; const k = [1, 0.62, 0.85, 0.5, 0.95][i % 5] * h; const lean = [3, -1, 4, 0][i % 4]; d += `Q${f(x + w * 0.35)} ${f(y - k * 0.4)} ${f(x + w / 2 + lean)} ${f(y - k)}Q${f(x + w * 0.75)} ${f(y - k * 0.35)} ${x + w} ${y}`; x += w; }
  return `<path d="${d}V206Z" fill="${c}" stroke="none"/>`;
};
const bush = (x: number, y: number, s: number, c: string = P.hoja, berry: string = P.coral) => at(x, y,
  shape('M-60 0C-68-14-60-28-47-26-50-44-30-54-18-44-10-62 16-62 22-44 36-52 52-40 48-24 62-24 66-10 58 0Z', c) + line('M-44-12q6-9 13-1M-22-26q7-10 15-1M6-34q7-9 14 0M-6-10q7-9 14 0M26-16q7-9 14-1', P.clara, 2.6)
  + [[-34, -30], [-4, -46], [16, -20], [38, -30], [-18, -12]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4" fill="${berry}"/>`).join(''), 0, s);
const cloud = (x: number, y: number, s = 1, c: string = P.crema) => at(x, y, shape('M-24 8C-34 8-34-6-23-6-22-18-6-20-1-11 6-18 19-12 17-3 28-4 29 8 19 8Z', c), 0, s);
const birds = (x: number, y: number) => line(`M${x} ${y}q5-6 10 0 5-6 10 0M${x + 24} ${y - 9}q4-5 8 0 4-5 8 0`, P.tinta, 2.2);
/** El sol del pie, con rayos rectos y flamígeros. */
const sun = (x: number, y: number, r: number) => at(x, y,
  turn(12).map((a) => shape(`M${f(-r * 0.13)} ${f(-r * 1.12)}L0 ${f(-r * 1.72)} ${f(r * 0.13)} ${f(-r * 1.12)}Z`, P.manteca).replace('/>', ` stroke-width="1.8" transform="rotate(${a})"/>`)).join('')
  + turn(12, 15).map((a) => line(`M0 ${f(-r * 1.18)}q${f(r * 0.1)} ${f(-r * 0.1)} 0 ${f(-r * 0.2)}t0 ${f(-r * 0.2)}`, P.manteca, 3).replace('/>', ` transform="rotate(${a})"/>`)).join('') + `<circle r="${r}" fill="${P.manteca}"/>`);
/** Maceta con borde; (x, y) es el centro de la boca. */
const pot = (x: number, y: number, s: number, c: string, rim: string) => at(x, y,
  shape('M-34 8h68l-8 48h-52Z', c) + tint('M14 9h19l-8 46H10Z', S[c]) + line('M-30 30q7-8 14 0t14 0 14 0 14 0', P.manteca, 3) + line('M-34 8h68l-8 48h-52Z') + shape('M-40-8h80v17h-80z', rim) + tint('M-39 3h78v5h-78z', S[rim]) + line('M-40-8h80v17h-80z'), 0, s);
/** Libro acostado, visto por el lomo: esquinas redondeadas, bandas y título. */
const book = (x: number, y: number, w: number, h: number, c: string, d: string) => { const o = `M${x + 5} ${y}h${w - 10}q5 0 5 5v${h - 10}q0 5-5 5h${10 - w}q-5 0-5-5v${10 - h}q0-5 5-5Z`; return shape(o, c) + tint(`M${x + 1} ${y + h - 8}h${w - 2}v2q0 5-5 5h${12 - w}q-5 0-5-5Z`, S[c]) + line(`M${x + 14} ${y + 1}v${h - 2}M${x + 21} ${y + 1}v${h - 2}M${x + w - 14} ${y + 1}v${h - 2}`, d, 2.8) + line(`M${x + w * 0.36} ${y + h / 2}h${f(w * 0.3)}`, d, 3) + line(o); };
const sprig = (x: number, y: number, s: number, c: string = P.clara) => at(x, y, line('M0 0C-2-14 3-26 0-40', P.hoja, 2.6) + leaf(0, -8, 18, -58, c) + leaf(0, -14, 18, 56, P.hoja) + leaf(0, -26, 14, -48, c) + leaf(0, -30, 13, 46, P.hoja) + leaf(0, -38, 13, 0, c), 0, s);

export const ART: Record<string, { name: string; body: string }> = {
  ventana: { name: 'Ventana al campo', body: bg(P.tierra)
    + line('M8 34h18M0 58h12M178 40h16M184 66h20M10 96h14M176 104h14M4 132h16M182 138h20', S[P.tierra], 3)
    + ink(shape('M36 178V94a64 64 0 0 1 128 0v84Z', P.crema)
      + `<clipPath id="v"><path d="M49 172V94a51 51 0 0 1 102 0v78Z"/></clipPath><g clip-path="url(#v)">${tint('M40 30h120v150H40z', P.cielo)}${sun(125, 84, 11)}${cloud(74, 82, 0.62)}${shape('M40 132c22-20 44-20 62-6s34 6 62-6v70H40Z', P.salvia)}${shape('M40 150c28-14 52-10 70-2s34 4 54-4v50H40Z', P.clara)}${shape('M40 164c30-10 70-8 124-2v30H40Z', P.hoja)}</g>`
      + line('M49 172V94a51 51 0 0 1 102 0v78') + tube('M100 45v126M51 116h98', P.crema, 3.6)
      + shape('M26 172h148v13H26z', P.crema) + tint('M27 180h146v4H27z', S[P.crema])
      + line('M52 172c0-9 1-15 2-20M66 172v-14M146 172c0-10-1-17-2-24M133 172v-12', P.hoja, 2.8) + leaf(52, 170, 14, -44) + leaf(68, 171, 13, 44) + leaf(148, 170, 14, 46) + leaf(131, 171, 12, -44)
      + daisy(54, 148, 12, P.crema) + cosmos(68, 156, 10, P.coral) + tulip(144, 152, 20, P.manteca) + daisy(131, 157, 9, P.coral)) },

  taza: { name: 'Taza', body: bg(P.palo) + tint('M0 136h200v64H0z', P.rosa) + line('M0 152h200M0 168h200M0 184h200', S[P.rosa], 1.6)
    + ink(line('M0 136h200') + `<ellipse cx="98" cy="158" rx="72" ry="13" fill="${P.crema}"/><ellipse cx="98" cy="155" rx="46" ry="7" fill="${S[P.crema]}" stroke="none"/>`
      + tube('M140 92h10a20 20 0 0 1 0 40h-14', P.fram, 8)
      + shape('M50 76h96v36c0 26-18 42-36 42H86c-18 0-36-16-36-42Z', P.fram) + tint('M122 77h23v35c0 25-16 40-33 41 10-10 14-40 10-76Z', S[P.fram]) + line('M50 76h96v36c0 26-18 42-36 42H86c-18 0-36-16-36-42Z')
      + `<ellipse cx="98" cy="76" rx="48" ry="9" fill="${P.crema}"/><ellipse cx="98" cy="77" rx="40" ry="6" fill="${P.tierra}"/>`
      + daisy(90, 117, 19, P.crema)
      + shape('M158 158c8-3 22-4 30-1 6 3 4 9-3 9-9 1-20-3-27-5Z', P.manteca) + line('M160 159l-30 5', P.tinta, 3.4)
      + line('M80 60c-9-10 9-15 0-27M99 56c-9-10 9-15 0-27M118 60c-9-10 9-15 0-27', P.coral, 4.4))
    + ink(leaf(22, 168, 22, 64) + leaf(22, 168, 20, 112, P.hoja) + cosmos(20, 168, 12, P.coral)) },

  tazas: { name: 'Mate de a dos', body: bg(P.manteca) + line('M18 26v14M11 33h14M182 34v10M177 39h10M100 20v10M95 25h10', S[P.manteca], 3)
    + tint('M0 146h200v54H0z', P.tierra) + line('M0 164h200M0 182h200M40 146v18M130 164v18M80 182v18M168 146v18', S[P.tierra], 2)
    + ink(line('M0 146h200')
      + [[60, P.fram, P.rosa, -1], [140, P.hoja, P.salvia, 1]].map(([x, c, b, d]) => at(x as number, 0,
        tube(`M${(d as number) * -4} 84L${(d as number) * 20} 36l${(d as number) * 9}-3`, P.crema, 3.4)
        + shape('M-25 88C-40 108-38 156-14 160h28c24-4 26-52 11-72Z', c as string) + tint('M10 90h14c14 20 12 64-9 69 6-18 6-46-5-69Z', S[c as string])
        + line('M-29 118q7.5-8 15 0t15 0 15 0 13 0M-30 130q7.5-8 15 0t15 0 15 0 14 0', b as string, 3) + line('M-25 88C-40 108-38 156-14 160h28c24-4 26-52 11-72Z')
        + shape('M-29 78h58v13h-58z', P.crema) + tint('M-28 86h56v4h-56z', S[P.crema]) + line('M-29 78h58v13h-58z') + shape('M-24 78c4-9 12-6 16-9s14-3 18 2 12 0 14 7Z', P.clara) + line('M-12 74l4-3M2 73l4-2M12 76l4-2', P.hoja, 2))).join('')
      + leaf(100, 160, 15, -52) + leaf(100, 160, 15, 52, P.hoja) + daisy(100, 152, 13, P.crema)) },

  mar: { name: 'Mar', body: bg(P.rosa) + `<circle cx="140" cy="98" r="62" fill="${P.manteca}" opacity=".3"/>`
    + ink(sun(140, 98, 25) + birds(94, 40) + cloud(20, 72, 0.6)
      + shape('M-4 102h208v104H-4z', P.agua) + line('M120 112h42M128 120h28M134 128h16', P.manteca, 3.4) + line('M10 114h20M178 116h14', P.cielo, 3)
      + shape('M62 104V58c-20 12-29 30-32 46Z', P.crema) + shape('M68 104V66c15 10 22 24 25 38Z', P.coral) + line('M36 88c8 2 17 2 26 0M43 76c6 2 13 2 19 0', P.fram, 2.2) + tube('M65 116V52', P.tierra, 1.6) + shape('M65 52l14 5-14 6Z', P.manteca)
      + shape('M24 108h80c-3 14-10 22-18 22H42c-8 0-15-8-18-22Z', P.fram) + tint('M29 118h70c-3 8-7 11-13 11H42c-6 0-10-4-13-11Z', S[P.fram]) + line('M24 108h80c-3 14-10 22-18 22H42c-8 0-15-8-18-22Z')
      + shape('M-4 132q13-12 26 0t26 0 26 0 26 0 26 0 26 0 26 0 26 0v80H-4Z', P.cielo) + shape('M-18 150q13-12 26 0t26 0 26 0 26 0 26 0 26 0 26 0 26 0 26 0v60H-18Z', P.agua) + shape('M-4 170c40-14 66 6 104 0s66-10 108 0v40H-4Z', P.crema)
      + line('M14 186h8M150 184h10M90 190h8', S[P.crema], 3) + at(52, 188, turn(5).map((a) => `<path d="M-4 0L0-12 4 0Z" fill="${P.coral}" transform="rotate(${a})"/>`).join('') + `<circle r="4" fill="${P.coral}" stroke="none"/>`, 12)) },

  brote: { name: 'Planta en maceta', body: bg(P.salvia) + `<circle cx="100" cy="84" r="62" fill="${P.crema}" opacity=".45"/>` + tint('M0 164h200v36H0z', P.clara)
    + ink(line('M0 164h200') + line('M100 122C96 96 104 70 100 44', P.hoja, 5)
      + leaf(99, 116, 46, -62) + leaf(101, 112, 46, 60, P.hoja) + leaf(99, 92, 40, -54, P.hoja) + leaf(102, 88, 40, 52) + leaf(101, 68, 31, -44) + leaf(101, 64, 31, 44, P.hoja) + leaf(100, 48, 28, 0)
      + pot(100, 126, 0.98, P.fram, P.coral)) + ink(line('M30 182q4-8 8 0M160 178q4-8 8 0M22 174h6M176 188h6', P.hoja, 2.4)) },

  cuaderno: { name: 'Cuaderno', body: bg(P.cielo) + line('M20 30v10M15 35h10M182 112v10M177 117h10M26 150v8M22 154h8', P.crema, 3)
    + ink(at(94, 100, shape('M-46-58h100v128h-100z', P.ciruela) + shape('M-42-64h94v126h-94z', P.crema)
      + line('M-26-32h64M-26-16h64M-26 0h64M-26 16h64M-26 32h64M-26 48h64', P.agua, 1.8) + tint('M-22-52h44v9h-44z', P.manteca) + line('M-20-24h38M-20-8h50M-20 8h30', P.fram, 3)
      + [-52, -36, -20, -4, 12, 28, 44].map((y) => `<circle cx="-34" cy="${y}" r="2.6" fill="${P.tinta}" stroke="none"/>` + line(`M-34 ${y}c-14 3-18-7-8-7`)).join('')
      + shape('M34-64h11v30l-5.5-6-5.5 6Z', P.coral) + leaf(16, 38, 15, -50) + leaf(16, 38, 15, 60, P.hoja) + cosmos(18, 32, 13, P.coral), -8)
      + at(160, 92, shape('M-7-34H7V40H-7Z', P.manteca) + tint('M2-33h4v72H2z', S[P.manteca]) + line('M-7-34H7V40H-7Z') + shape('M-7 40H7L0 58Z', P.crema) + tint('M-3 51h6l-3 7Z', P.tinta) + shape('M-7-42H7v8H-7z', P.agua) + shape('M-7-42c0-12 14-12 14 0Z', P.coral), 32)) },

  flores: { name: 'Ramo', body: bg(P.ciruela) + `<circle cx="100" cy="82" r="76" fill="${P.fram}" opacity=".4"/>`
    + ink(fern(82, 126, 74, -42) + fern(118, 126, 74, 42) + fern(92, 120, 84, -14, P.clara) + fern(112, 120, 82, 18, P.clara)
      + line('M96 140C80 118 66 100 58 86M100 140V56M104 140c16-20 28-38 36-54M98 140c-6-30-16-60-24-86M102 140c8-32 18-58 26-86', P.clara, 3.4)
      + spike(72, 62, P.rosa, 0.85) + spike(130, 62, P.coral, 0.85) + leaf(92, 132, 30, -66) + leaf(108, 132, 30, 66, P.hoja)
      + daisy(58, 88, 24, P.crema) + tulip(100, 58, 34, P.coral) + cosmos(142, 88, 25, P.rosa, P.fram) + daisy(100, 88, 27, P.manteca, P.fram) + cosmos(76, 116, 16, P.coral) + daisy(124, 116, 16, P.crema)
      + shape('M72 128h56l-5 24c14 10 12 44-4 54H81c-16-10-18-44-4-54Z', P.crema) + tint('M112 129h15l-5 24c13 10 11 40-3 50h-14c10-16 12-46 7-74Z', S[P.crema]) + line('M73 172q6.5-8 13 0t13 0 13 0 13 0', P.fram, 3.4) + line('M72 128h56l-5 24c14 10 12 44-4 54H81c-16-10-18-44-4-54Z')) },

  montana: { name: 'Montaña', body: bg(P.palo) + ink(sun(46, 62, 15) + cloud(150, 50, 0.85) + cloud(102, 44, 0.5) + birds(156, 78)
      + shape('M8 180L82 62l84 118Z', P.agua) + tint('M83 65l80 113h-52c-2-30-12-44-26-60Z', S[P.agua]) + shape('M82 62l26 37-11-3-8 11-10-9-9 8-9-4Z', P.crema)
      + shape('M88 184l60-92 60 78v20Z', P.coral) + tint('M149 95l56 74v16h-44c2-26-6-50-12-68Z', S[P.coral]) + shape('M148 92l18 24-9-2-8 8-8-7-8 2Z', P.crema)
      + shape('M-4 152c44-22 96-8 208 6v50H-4Z', P.clara) + shape('M-4 172c60-14 120-2 208-8v44H-4Z', P.hoja)
      + [[26, 160, 1], [46, 166, 0.78], [172, 166, 0.95], [154, 170, 0.7]].map(([x, y, s]) => at(x, y, tube('M0 2v-8', P.tierra, 3) + shape('M-15-5h30L0-30Z', P.hoja) + shape('M-12-19h24L0-42Z', P.hoja) + shape('M-8-33H8L0-52Z', P.clara), 0, s)).join('')
      + line('M92 190v-14M112 192v-16', P.clara, 2.6) + daisy(92, 174, 10, P.crema) + cosmos(112, 174, 9, P.manteca, P.fram)) },

  bici: { name: 'Bicicleta', body: bg(P.fram) + `<circle cx="100" cy="86" r="70" fill="${P.coral}" opacity=".32"/>`
    + ink(cloud(38, 50, 0.7, P.rosa) + shape('M-4 150c50-10 140-10 208 0v58H-4Z', P.coral) + grass(166, S[P.coral], 12)
      + [54, 146].map((x) => at(x, 124, turn(6).map((a) => line('M0-28V28', P.rosa, 1.4).replace('/>', ` transform="rotate(${a / 2})"/>`)).join('') + `<circle r="28" fill="none" stroke-width="9"/><circle r="28" fill="none" stroke="${P.crema}" stroke-width="4.2"/><circle r="4.5" fill="${P.manteca}"/>`)).join('')
      + tube('M54 124l26-42h50l-32 42ZM98 124L77 72M136 70l10 54', P.crema, 4) + tube('M130 66l-5-13h-12', P.crema, 3.4)
      + shape('M62 70c0-8 10-9 28-8 4 0 4 7 0 8-8 1-14 4-20 4-5 0-8-1-8-4Z', P.ciruela) + `<circle cx="98" cy="124" r="8" fill="${P.manteca}"/>` + line('M98 124l7 13M101 138h9', P.tinta, 3.4)
      + leaf(146, 62, 20, -34) + leaf(166, 62, 20, 38, P.hoja) + daisy(145, 52, 13, P.crema) + tulip(158, 56, 22, P.manteca) + cosmos(170, 54, 11, P.rosa, P.fram)
      + shape('M132 60h48l-6 30h-34Z', P.tierra) + line('M135 70h42M138 80h37M146 61l3 28M157 61v28M168 61l-3 28', S[P.tierra], 2.2) + line('M132 60h48l-6 30h-34Z')
      + line('M20 184v-20M186 186v-18', P.clara, 2.6) + daisy(20, 162, 10, P.manteca, P.fram) + daisy(186, 166, 9, P.crema)) + grass(186, P.hoja, 13) },

  casa: { name: 'Casa', body: bg(P.cielo) + ink(cloud(40, 48, 0.8) + cloud(172, 60, 0.55) + birds(66, 34) + shape('M-4 146c50-20 150-22 208-2v64H-4Z', P.clara)
      + tube('M170 158v-34', P.tierra, 5) + shape('M170 134c-26 2-32-20-20-30-4-18 18-28 28-16 18-4 26 14 16 26 6 14-8 24-24 20Z', P.hoja) + line('M158 114q5-7 11 0M174 104q5-7 11 0M172 124q5-7 10 0', P.clara, 2.4)
      + line('M133 40c-8-8 8-12 0-20', P.crema, 4) + shape('M126 46h15v34h-15z', P.tierra) + shape('M123 41h21v8h-21z', P.coral)
      + shape('M48 88h100v76H48z', P.crema) + tint('M124 90h23v73h-23z', S[P.crema]) + line('M48 88h100v76H48z')
      + shape('M98 38l64 54-9 9H43l-9-9Z', P.fram) + line('M84 62q7 6 14 0t14 0M70 75q7 6 14 0t14 0 14 0 14 0M54 89q7 6 14 0t14 0 14 0 14 0 14 0 14 0', S[P.fram], 2.4) + line('M98 38l64 54-9 9H43l-9-9Z')
      + shape('M85 164v-34a13 13 0 0 1 26 0v34Z', P.coral) + line('M98 118v46', S[P.coral], 1.8) + `<circle cx="105" cy="144" r="1.8" fill="${P.tinta}" stroke="none"/>`
      + [66, 130].map((x) => shape(`M${x - 9} 110h18v22h-18z`, P.manteca) + line(`M${x} 110v22M${x - 9} 121h18`, P.tinta, 1.8) + shape(`M${x - 11} 132h22v7h-22z`, P.tierra) + [-6, 0, 6].map((d, i) => `<circle cx="${x + d}" cy="130" r="3.2" fill="${[P.coral, P.crema, P.coral][i]}" stroke-width="1.6"/>`).join('')).join('')
      + shape('M85 164h26l12 42H70Z', P.palo) + bush(40, 172, 0.42) + bush(150, 174, 0.36, P.hoja, P.manteca)
      + line('M20 192v-16M176 192v-14', P.hoja, 2.6) + tulip(20, 178, 18, P.coral) + daisy(176, 176, 10, P.crema)) + grass(192, P.hoja, 11, 0, 62) + grass(192, P.hoja, 11, 130) },

  libros: { name: 'Libros', body: bg(P.rosa) + line('M172 40v12M166 46h12M24 56v10M19 61h10M176 96v8M172 100h8', P.crema, 3) + tint('M0 158h200v42H0z', P.ciruela) + line('M0 176h200M50 158v18M140 176v24', S[P.ciruela], 2.4)
    + ink(line('M0 158h200')
      + book(32, 134, 134, 24, P.hoja, P.manteca) + book(46, 111, 122, 23, P.manteca, P.fram) + book(36, 88, 118, 23, P.fram, P.rosa)
      + shape('M112 60c-12-8-24-8-34-1v29c10-6 22-6 34 0 12-6 24-6 34 0V59c-10-7-22-7-34 1Z', P.crema) + line('M112 60v28') + line('M86 68c6-3 12-3 18 0M86 76c6-3 12-3 18 0M120 68c6-3 12-3 18 0M120 76c6-3 12-3 18 0', P.agua, 2.2)
      + line('M56 88V66', P.hoja, 3) + leaf(56, 84, 19, -56) + leaf(56, 82, 19, 54, P.hoja) + daisy(56, 58, 17, P.crema)) },

  frasco: { name: 'Frasco de ahorros', body: bg(P.salvia) + tint('M0 162h200v38H0z', P.crema) + line('M0 174h200M0 186h200', S[P.crema], 1.8) + ink(line('M0 162h200')
      + shape('M54 78c0-10 6-15 14-17h64c8 2 14 7 14 17v80c0 10-6 16-16 16H70c-10 0-16-6-16-16Z', P.cielo) + tint('M57 114h86v44c0 9-5 13-13 13H70c-8 0-13-4-13-13Z', P.agua, 0.5)
      + [[74, 158], [98, 160], [123, 157], [86, 140], [111, 139], [132, 141], [68, 142], [98, 122], [120, 121], [77, 123]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="11.5" fill="${P.manteca}"/><circle cx="${x}" cy="${y}" r="7.5" fill="none" stroke="${S[P.manteca]}" stroke-width="1.8"/>` + (i % 2 ? line(`M${x} ${y + 4}v-8M${x - 3} ${y - 1}l3-3 3 3`, S[P.manteca], 1.8) : `<circle cx="${x}" cy="${y}" r="2.4" fill="${S[P.manteca]}" stroke="none"/>`)).join('')
      + line('M100 62V48', P.hoja, 3) + line('M64 84v44', P.crema, 5) + line('M54 78c0-10 6-15 14-17h64c8 2 14 7 14 17v80c0 10-6 16-16 16H70c-10 0-16-6-16-16Z')
      + shape('M62 46h76v17H62z', P.fram) + line('M74 46v17M87 46v17M100 46v17M113 46v17M126 46v17', S[P.fram], 2.4) + line('M62 46h76v17H62z') + shape('M84 42h32v5H84z', P.tinta)
      + `<circle cx="100" cy="26" r="13" fill="${P.manteca}"/><circle cx="100" cy="26" r="8.5" fill="none" stroke="${S[P.manteca]}" stroke-width="2"/>`
      + shape('M76 84h52v22H76z', P.crema) + shape('M102 101c-14-9-7-17 0-10 7-7 14 1 0 10Z', P.coral) + sprig(24, 176, 0.8) + sprig(176, 178, 0.95, P.salvia)) },

  lampara: { name: 'Lámpara de escritorio', body: bg(P.ciruela) + line('M28 40v10M23 45h10M168 30v8M164 34h8M58 24v6M55 27h6M184 78v8M180 82h8', P.manteca, 2.4) + tint('M112 84L62 160h120Z', P.manteca, 0.34) + tint('M0 160h200v40H0z', P.tierra) + line('M0 178h200M36 160v18M150 178v22', S[P.tierra], 2.4)
    + ink(shape('M162 40a17 17 0 1 0 14 26 14 14 0 0 1-14-26Z', P.crema) + line('M0 160h200')
      + tube('M52 154L34 104 84 62', P.crema, 5) + shape('M26 160c0-8 12-12 26-12s26 4 26 12Z', P.coral) + `<circle cx="34" cy="104" r="6" fill="${P.manteca}"/>`
      + `<circle cx="108" cy="88" r="10" fill="${P.manteca}"/>` + shape('M76 60l22-12c22 4 36 18 38 36l-54 20c-10-14-12-30-6-44Z', P.coral) + tint('M99 50c20 4 33 17 35 33l-16 6c-2-18-8-30-19-39Z', S[P.coral]) + line('M76 60l22-12c22 4 36 18 38 36l-54 20c-10-14-12-30-6-44Z') + line('M84 66c-3 8-3 18 0 26', P.rosa, 3)
      + shape('M94 150h46v10H94z', P.hoja) + shape('M98 140h40v10H98z', P.manteca) + line('M106 143v4M106 153v4M130 143v4', P.crema, 2.4)
      + line('M166 138v-16', P.hoja, 3) + leaf(166, 136, 22, -40) + leaf(166, 136, 22, 40, P.hoja) + leaf(166, 128, 20, 0) + pot(166, 138, 0.4, P.fram, P.rosa)) },

  disco: { name: 'Disco', body: bg(P.manteca) + line('M22 24v10M17 29h10M178 162v10M173 167h10', P.crema, 3)
    + ink(`<circle cx="126" cy="100" r="54" fill="${P.tinta}"/>` + [47, 40, 33, 26].map((r) => `<circle cx="126" cy="100" r="${r}" fill="none" stroke="${P.coral}" stroke-width="1.2" opacity=".75"/>`).join('') + line('M151 62a45 45 0 0 1 17 22M146 70a36 36 0 0 1 13 17', P.crema, 2.6)
      + `<circle cx="126" cy="100" r="19" fill="${P.coral}"/>` + daisy(126, 100, 15, P.crema) + `<circle cx="126" cy="100" r="2.2" fill="${P.tinta}"/>`
      + shape('M18 48h104v104H18z', P.fram) + `<clipPath id="d"><path d="M28 58h84v84H28z"/></clipPath><g clip-path="url(#d)">${tint('M28 58h84v84H28z', P.palo)}${sun(70, 104, 20)}${shape('M20 118c20-10 40-6 52 0s28 4 46-4v40H20Z', P.coral)}${shape('M20 130c30-8 60-6 100 0v30H20Z', P.hoja)}</g>` + line('M28 58h84v84H28zM18 48h104v104H18z')
      + line('M164 32v-14l16-4v14', P.tinta, 3) + `<ellipse cx="160" cy="33" rx="5" ry="4" fill="${P.tinta}"/><ellipse cx="176" cy="29" rx="5" ry="4" fill="${P.tinta}"/>`) },

  valija: { name: 'Valija', body: bg(P.agua) + ink(cloud(34, 46, 0.7) + cloud(168, 40, 0.6)) + tint('M0 156h200v44H0z', P.crema) + line('M0 172h200M0 186h200', S[P.crema], 1.8)
    + ink(line('M0 156h200') + tube('M78 62V48a10 10 0 0 1 10-10h24a10 10 0 0 1 10 10v14', P.tierra, 6)
      + shape('M42 60h116a10 10 0 0 1 10 10v84a10 10 0 0 1-10 10H42a10 10 0 0 1-10-10V70a10 10 0 0 1 10-10Z', P.coral) + tint('M33 144h134v10a9 9 0 0 1-9 9H42a9 9 0 0 1-9-9Z', S[P.coral])
      + line('M40 72v78M160 72v78', S[P.coral], 2) + line('M42 60h116a10 10 0 0 1 10 10v84a10 10 0 0 1-10 10H42a10 10 0 0 1-10-10V70a10 10 0 0 1 10-10Z')
      + [56, 132].map((x) => shape(`M${x} 60h12v104h-12z`, P.ciruela) + shape(`M${x - 3} 84h18v14h-18z`, P.manteca) + line(`M${x + 6} 88v6`)).join('')
      + leaf(100, 100, 17, -120) + leaf(100, 100, 17, 120, P.hoja) + daisy(100, 92, 18, P.crema) + at(100, 138, `<ellipse rx="25" ry="14" fill="${P.cielo}"/>` + shape('M-17 8L-4-8 5 3 9-2 18 8Z', P.hoja) + `<circle cx="9" cy="-6" r="3" fill="${P.manteca}" stroke-width="1.6"/>`, -8)
      + shape('M32 74V70a10 10 0 0 1 10-10h4q0 12-14 14ZM168 74V70a10 10 0 0 0-10-10h-4q0 12 14 14ZM32 150v4a10 10 0 0 0 10 10h4q0-12-14-14ZM168 150v4a10 10 0 0 1-10 10h-4q0-12 14-14Z', P.tierra)
      + line('M120 50c12 2 18 8 22 14', P.tinta, 2) + at(144, 70, shape('M-8-6L0-12 8-6V14H-8Z', P.manteca) + `<circle cy="-5" r="1.8" fill="${P.tinta}"/>` + line('M-4 4h8M-4 9h8', P.tinta, 1.6), -18)) },
};

export const artSvg = (name: string, w = 200, h = 200) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">${(ART[name] ?? ART.brote).body}</svg>`;
const urls = new Map<string, string>();
export const artUrl = (name: string, w?: number, h?: number) => {
  const key = `${name}/${w}/${h}`;
  if (!urls.has(key)) urls.set(key, `data:image/svg+xml;utf8,${encodeURIComponent(artSvg(name, w, h))}`);
  return urls.get(key)!;
};
