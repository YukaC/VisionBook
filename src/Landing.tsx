import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Code, Plus } from 'lucide-react';
import { today } from './lib/dates.ts';
import { targetYear } from './lib/year.ts';
import type { User } from './lib/backend.ts';
import { sampleState } from './lib/model.ts';
import { PreviewProvider } from './lib/store.tsx';
import { Shell, type ViewId } from './Shell.tsx';
import { Board, Logo, Plant } from './ui.tsx';
import { FAQ, FEATURES, MARQUEE, NOTES, TOUR } from './copy.ts';

const REPO = 'https://github.com/YukaC/VisionBoard';
/** Elements revealed on scroll; CSS scroll timelines drive them, this list only feeds the IntersectionObserver fallback. */
const REVEAL = '.can h2, .notes li, .tour-head, .rail, .can article, .features li, .split > h2, .folds details, .last .wrap > *';

/** Splits a headline into masked words that rise one after another. */
const Words = ({ text, from = 0 }: { text: string; from?: number }) => (
  <>{text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="w"><span style={{ '--i': from + i } as CSSProperties}>{w}</span></span></Fragment>)}</>
);

/** Pantalla real de la app, con datos de muestra y achicada. */
function Screen({ view, w, h, scale }: { view: ViewId; w: number; h: number; scale: number }) {
  return (
    <div className="screen" style={{ width: w * scale, height: h * scale }} inert aria-hidden="true">
      <div style={{ width: w, height: h, transform: `scale(${scale})` }}><Shell view={view} /></div>
    </div>
  );
}

function Tour() {
  const rail = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState([true, false]);
  const measure = () => {
    const el = rail.current!;
    setEnds([el.scrollLeft < 8, el.scrollLeft + el.clientWidth > el.scrollWidth - 8]);
  };
  useEffect(() => {
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, []);
  const move = (dir: number) => rail.current!.scrollBy({ left: dir * 300, behavior: 'smooth' });
  return (
    <section className="tour band">
      <div className="wrap tour-head"><h2>Mirá cómo es por dentro</h2><div><button className="icon-btn" onClick={() => move(-1)} disabled={ends[0]} aria-label="Anterior"><ChevronLeft /></button><button className="icon-btn" onClick={() => move(1)} disabled={ends[1]} aria-label="Siguiente"><ChevronRight /></button></div></div>
      <div className="rail" ref={rail} onScroll={measure} tabIndex={0} role="group" aria-label="Pantallas de la app">
        {TOUR.map(([id, name]) => <figure key={id}><Screen view={id} w={390} h={800} scale={0.7} /><figcaption>{name}</figcaption></figure>)}
      </div>
    </section>
  );
}

const Fold = ({ title, children }: { title: string; children: ReactNode }) => (
  <details><summary><span>{title}</span><Plus className="plus" /></summary><p>{children}</p></details>
);

/* Sol del pie: 32 rayos que alternan rectos y flamígeros, con el nombre dentro del disco. */
const SUN_RAYS = Array.from({ length: 32 }, (_, i) => i * 11.25);
const NameSun = () => (
  <svg className="name-sun" viewBox="-100 -100 200 200" role="img" aria-label="VisionBook">
    <g className="sun-rays">
      {SUN_RAYS.map((r, i) => i % 2
        ? <path key={r} className="wavy" transform={`rotate(${r})`} d="M0 -62q4 -4 0 -8t0 -8 0 -8 0 -6" />
        : <path key={r} className="straight" transform={`rotate(${r})`} d="M-5.5 -59L0 -98 5.5 -59z" />)}
    </g>
    <circle className="sun-disc" r="60" />
    <circle className="sun-ring" r="54.5" />
    <g className="sun-sprout">
      <path d="M0 -17v-15" />
      <path className="a" d="M0 -24c-10 1 -15 -5 -15 -13 9 -1 15 4 15 13z" />
      <path className="b" d="M0 -29c0 -8 5 -13 14 -13 1 8 -5 14 -14 13z" />
    </g>
    <text y="7" textAnchor="middle">VisionBook</text>
    <path className="sun-wave" d="M-21 21q5.25 -6 10.5 0t10.5 0 10.5 0 10.5 0" />
  </svg>
);

type Kind = 'daisy' | 'tulip' | 'cosmos' | 'spike' | 'bell' | 'fern' | 'bush';
const turn = (n: number, from = 0) => Array.from({ length: n }, (_, i) => from + (i * 360) / n);
/** Dibujo de cada especie en un lienzo de 60×120, con la base del tallo en (30, 120). */
const SPECIES: Record<Exclude<Kind, 'bush'>, ReactNode> = {
  daisy: <>
    <path className="stem" d="M30 120C27 96 34 70 30 30" />
    <path className="leaf" d="M30 98C16 98 8 88 7 76c13 0 22 8 23 22z" /><path className="rib" d="M28 95Q19 90 12 80" />
    <path className="leaf alt" d="M31 82c1-13 10-20 22-20 0 12-9 20-22 20z" /><path className="rib" d="M33 80Q42 76 48 66" />
    <g transform="translate(30 26)">
      {turn(8, 22.5).map((r) => <ellipse key={r} className="petal back" rx="5" ry="11" cy="-12" transform={`rotate(${r})`} />)}
      {turn(8).map((r) => <ellipse key={r} className="petal" rx="5" ry="10" cy="-11" transform={`rotate(${r})`} />)}
      <circle className="core" r="7" />{turn(6).map((r) => <circle key={r} className="seed" r="1" cy="-3.8" transform={`rotate(${r})`} />)}
    </g>
  </>,
  tulip: <>
    <path className="stem" d="M30 120C32 96 28 72 30 42" />
    <path className="leaf alt" d="M31 120C40 104 50 84 49 62 36 74 29 96 29 120z" />
    <path className="leaf" d="M30 120C24 108 11 98 9 76c13 8 22 24 23 44z" /><path className="rib" d="M29 114Q22 98 14 86" />
    <path className="petal back" d="M16 24C18 15 22 9 25 6l5 8 5-8c3 3 7 9 9 18z" />
    <path className="petal" d="M30 46C15 47 10 32 14 11c9 6 15 17 16 35zM30 46c15 1 20-14 16-35-9 6-15 17-16 35z" />
    <path className="petal" d="M30 47C19 41 20 23 30 12c10 11 11 29 0 35z" />
  </>,
  cosmos: <>
    <path className="stem" d="M30 120C36 98 25 74 30 32M31 88Q42 82 45 64" />
    <path className="frond" d="M30 104Q18 100 12 88M23 99l-9 1M18 95l1-10M31 78Q22 72 18 60M25 73l-9-1M22 68l3-8" />
    <path className="petal" d="M45 66c-6-1-7-9-3-14 2 2 5 2 7 0 3 6 2 13-4 14z" />
    <g transform="translate(30 27)">
      {turn(6).map((r) => <path key={r} className="petal" d="M0 0C-11-7-11-20-6-23q3 3 6 0 3 3 6 0C11-20 11-7 0 0z" transform={`rotate(${r})`} />)}
      {turn(6).map((r) => <path key={r} className="vein" d="M0-9v-7" transform={`rotate(${r})`} />)}
      <circle className="core" r="5" />
    </g>
  </>,
  spike: <>
    <path className="stem" d="M30 120C33 92 28 60 30 12M30 104Q19 92 17 74M31 98Q41 88 44 72" />
    <path className="leaf" d="M17 76q-6-8-2-16 7 8 2 16z" /><path className="leaf alt" d="M44 74q-4-9 2-16 5 9-2 16z" />
    {Array.from({ length: 7 }, (_, i) => { const y = 64 - i * 8; const k = 1 - i * 0.08; return <g key={y} transform={`translate(30 ${y}) scale(${k})`}><ellipse className="petal back" rx="4.5" ry="6.5" transform="translate(-6 0) rotate(-38)" /><ellipse className="petal back" rx="4.5" ry="6.5" transform="translate(6 0) rotate(38)" /><ellipse className="petal" rx="4.4" ry="6" cy="-1" /></g>; })}
    <ellipse className="petal" cx="30" cy="8" rx="3" ry="5" />
  </>,
  bell: <>
    <path className="stem" d="M28 120C26 88 26 52 34 34S52 22 50 34M27 78Q16 70 14 56M28 60Q36 50 42 58" />
    <path className="leaf" d="M28 104C15 102 8 92 8 82c12 1 20 9 20 22z" /><path className="leaf alt" d="M27 94c3-10 11-15 21-14-1 10-10 15-21 14z" />
    {[[50, 34, 1], [14, 57, 0.82], [42, 58, 0.72]].map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`}><path className="petal" d="M0 0C-8 1-8 11-11 18q4 3 7 0 4 4 8 0 3 3 7 0C8 11 8 1 0 0z" /><circle className="seed" cy="20" r="1.8" /></g>)}
  </>,
  fern: <>
    {[[-1, 1], [1, 0.86]].map(([d, k]) => <g key={d} transform={`translate(30 120) scale(${d * k} ${k})`}>
      <path className="stem" d="M0 0C-1-44 5-80 24-96" />
      {[[0, -18, 17], [0, -32, 17], [1.5, -46, 15], [4.5, -60, 13], [9.5, -74, 10], [16, -86, 7]].map(([x, y, w]) => <g key={y} transform={`translate(${x} ${y})`}><path className="leaf" d={`M0 0q${-w * 0.7} 1 ${-w} ${-w * 0.65} ${w * 0.8} ${-w * 0.2} ${w} ${w * 0.65}z`} /><path className="leaf alt" d={`M0 0q${w * 0.7} 2 ${w} ${-w * 0.35} ${-w * 0.7} ${-w * 0.45} ${-w} ${w * 0.35}z`} /></g>)}
    </g>)}
  </>,
};

/** Una planta del cantero; `h` es su alto base en px y `delay` desfasa el vaivén. */
const Sprout = ({ kind, x, h, tone, wide, delay }: { kind: Kind; x: number; h: number; tone: string; wide?: boolean; delay: number }) => (
  <svg className={`sprout ${kind} ${tone}${wide ? ' wide' : ''}`} style={{ left: `${x}%`, '--h': `${h}px`, animationDelay: `${delay}ms` } as CSSProperties} viewBox={kind === 'bush' ? '0 0 130 70' : '0 0 60 120'}>
    {kind === 'bush' ? <>
      <path className="leaf" d="M6 70C-4 56 6 42 19 44 16 26 36 16 48 26 56 8 82 8 88 26c14-8 30 4 26 20 14 0 18 14 10 24z" />
      <path className="tuftlet" d="M22 58q6-9 13-1M44 44q7-10 15-1M70 36q7-9 14 0M60 60q7-9 14 0M90 54q7-9 14-1" />
      {[[34, 40], [62, 26], [80, 50], [104, 40], [48, 58]].map(([cx, cy]) => <circle key={cx} className="petal" cx={cx} cy={cy} r="4" />)}
    </> : SPECIES[kind]}
  </svg>
);

/* Especie, posición (%), alto, color y si aparece solo en pantallas anchas.
   Alto en los bordes y bajo en el centro, para enmarcar el sol. */
const BED: [Kind, number, number, string, boolean?][] = [
  ['fern', 1, 74, ''], ['bush', 5, 40, 'coral'], ['spike', 25, 84, 'fram', true], ['fern', 21, 60, ''], ['bush', 30, 32, 'sol', true],
  ['fern', 69, 50, '', true], ['bush', 74, 34, 'sobre'], ['fern', 85, 66, ''], ['bush', 95, 42, 'sol'], ['fern', 99, 78, '', true],
  ['tulip', 3, 88, 'sol'], ['spike', 8, 104, 'sobre', true], ['daisy', 11, 100, 'sobre'], ['bell', 15, 70, 'coral', true], ['cosmos', 19, 82, 'coral'],
  ['tulip', 23, 62, 'sobre', true], ['daisy', 27.5, 66, 'sol'], ['bell', 34, 50, 'sobre'], ['cosmos', 38, 44, 'sol', true],
  ['daisy', 63, 46, 'coral', true], ['tulip', 67, 54, 'coral'], ['cosmos', 72, 68, 'sobre', true], ['spike', 77, 86, 'coral'], ['daisy', 81, 78, 'sol', true],
  ['tulip', 84.5, 74, 'sobre', true], ['cosmos', 88.5, 102, 'sol'], ['bell', 92, 76, 'sobre', true], ['daisy', 97, 86, 'coral'],
];

/** Franja de pasto: matas curvas de distinto largo que se repiten a lo ancho. */
const Grass = ({ id, w, d }: { id: string; w: number; d: string }) => (
  <svg className={`grass ${id}`}><defs><pattern id={`pasto-${id}`} width={w} height="34" patternUnits="userSpaceOnUse"><path d={d} /></pattern></defs><rect width="100%" height="34" fill={`url(#pasto-${id})`} /></svg>
);

/* Pie de la portada: el sol con el nombre sobre las colinas y un cantero tupido. */
function Dusk() {
  return (
    <footer className="dusk">
      <div className="dusk-sky">
        <svg className="dusk-birds" viewBox="0 0 120 40" aria-hidden="true"><path d="M10 22q7-8 14 0q7-8 14 0M70 10q5-6 10 0q5-6 10 0M96 28q4-5 8 0q4-5 8 0" /></svg>
        <NameSun />
      </div>
      <svg className="dusk-hills" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
        <path className="h1" d="M0 70C150 30 300 40 450 70S760 110 900 70 1100 30 1200 55V200H0z" />
        <path className="h2" d="M0 120C180 85 330 110 520 120S860 95 1000 110 1140 125 1200 112V200H0z" />
        <path className="h3" d="M0 165C220 140 420 168 640 160S1000 140 1200 158V200H0z" />
      </svg>
      <div className="dusk-ground">
        <div className="dusk-bed" aria-hidden="true">
          <Grass id="lejos" w={92} d="M0 34V26Q3 14 1 6 8 15 8 28 10 16 17 10 14 20 15 29 19 12 28 3 23 17 24 29 28 20 36 16 31 23 32 30 35 13 33 5 41 14 41 28 45 16 54 11 49 20 50 29 53 15 62 6 58 18 59 29 64 20 71 17 67 24 68 30 71 14 69 7 77 16 77 28 81 18 89 13 85 21 86 29 90 27 92 26V34z" />
          {BED.map(([kind, x, h, tone, wide], i) => <Sprout key={`${kind}${x}`} {...{ kind, x, h, tone, wide }} delay={i * -700} />)}
          <Grass id="cerca" w={74} d="M0 34V30Q4 22 3 15 9 22 9 31 13 22 20 18 16 26 17 32 21 19 29 13 25 24 26 32 31 25 38 23 34 28 35 32 38 21 36 14 43 22 43 31 48 23 56 20 51 27 52 32 56 22 63 16 60 25 61 32 66 27 74 30V34z" />
        </div>
        <p className="dusk-bye">Un paso a la vez, a tu ritmo.</p>
        <p>Proyecto open source con licencia MIT.</p>
        <a href={REPO}><Code />Ver el código</a>
      </div>
    </footer>
  );
}

export function Landing({ user }: { user: User | null }) {
  const year = targetYear();
  const sample = useMemo(() => sampleState(today()), []);
  const cta = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (CSS.supports('animation-timeline: view()') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = root.current!;
    el.dataset.io = '';
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      (e.target as HTMLElement).dataset.in = '';
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -12% 0px' });
    el.querySelectorAll(REVEAL).forEach((n) => { n.classList.add('reveal'); io.observe(n); });
    return () => io.disconnect();
  }, []);
  const [sticky, setSticky] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSticky(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(cta.current!);
    return () => io.disconnect();
  }, []);
  const enter = user ? '#app' : '#crear-cuenta';
  const label = user ? 'Abrir mi plan' : 'Crear mi cuenta';
  const see = () => document.getElementById('incluye')!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return (
    <PreviewProvider state={sample}>
      <div className="landing" ref={root}>
        <div className="progress" aria-hidden="true" />
        <header className="top wrap"><a href="#portada" aria-label="VisionBook, inicio"><Logo /></a><a className="btn ghost small" href={user ? '#app' : '#ingresar'}>{user ? 'Abrir mi plan' : 'Ingresar'}</a></header>
        <main>
          <section className="hero wrap">
            {/* El año gigante queda parado sobre la cinta, entero y sin nada encima. */}
            <span className="hero-year" aria-hidden="true">{year}</span>
            <div className="hero-copy">
              <h1><Words text={`Plantá tu ${year}`} /> <em>y miralo <span className="hl">crecer</span></em></h1>
              <p>Tu vision board, tus metas y tus hábitos en un mismo lugar, siempre a mano en el celular.</p>
              <div className="hero-cta" ref={cta}><a className="btn big" href={enter}>{label}</a><button className="link" onClick={see}>Ver qué incluye</button></div>
              <p className="fine">Gratis, sin anuncios y de código abierto</p>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="hero-board"><Board cells={sample.boards.portada} format="compu" /></div>
              <div className="hero-phone"><Screen view="hoy" w={390} h={760} scale={0.56} /></div>
            </div>
          </section>

          <div className="marquee" aria-hidden="true"><div>{[0, 1].map((k) => <span key={k}>{MARQUEE.map((m) => <b key={m}>{m}</b>)}</span>)}</div></div>

          <Tour />

          <section className="wrap can" id="incluye">
            <h2>Lo que vas a tener en marzo</h2>
            <ul className="notes">{NOTES.map((n) => <li key={n}>{n}</li>)}</ul>
            <div className="can-grid">
              <article><div className="vig vig-phone" aria-hidden="true"><Board cells={sample.boards.disfrute} format="celu" /></div><div><h3>Lo que querés, en tu pantalla</h3><p>Descargá tu tablero y usalo de fondo. Lo ves cada vez que agarrás el celular.</p></div></article>
              <article><div className="vig vig-step" aria-hidden="true"><span>Hacer un parcial viejo</span><b>Pasar a hoy</b></div><div><h3>Un próximo paso claro</h3><p>Cada meta se divide en pasos chicos y los mandás a tu día con un toque.</p></div></article>
              <article><div className="vig vig-plant" aria-hidden="true">{[0.1, 0.55, 1].map((v) => <Plant key={v} value={v} label="" />)}</div><div><h3>Una semana que se nota</h3><p>Cada hábito que marcás hace crecer tu planta. Si cumplís la semana, florece.</p></div></article>
              <article><div className="vig vig-diary" aria-hidden="true"><small>Lo mejor del día</small><span>Terminé el resumen antes de lo que pensaba.</span></div><div><h3>Un rato para bajar la pelota</h3><p>Escribís cómo te fue, qué agradecés y qué querés soltar.</p></div></article>
            </div>
            <div className="features">
              <h3 className="features-title">Todo lo que incluye</h3>
              <ul className="features-grid">
                {FEATURES.map(([Icon, title, desc]) => <li key={title}><Icon /><h3>{title}</h3><p>{desc}</p></li>)}
              </ul>
            </div>
          </section>

          <section className="band faq"><div className="wrap split"><h2>Preguntas frecuentes</h2><div className="folds">{FAQ.map(([q, a]) => <Fold key={q} title={q}>{a}</Fold>)}</div></div></section>

          <section className="last closing">
            <div className="wrap close-grid">
              <div className="close-art" aria-hidden="true"><Plant value={1} label="" /></div>
              <div className="close-copy">
                <h2>Que este año no quede en una lista</h2>
                <p>Tu cuenta es gratis: la creás en un minuto y empezás con los tableros ya armados para cambiarles lo que quieras.</p>
                <ul className="close-checks">{['Seis tableros para descargar', 'Metas, día, semana y hábitos', 'Diario, cierre de mes y carta', 'Se abre en el celular y en la compu'].map((x) => <li key={x}><Check />{x}</li>)}</ul>
                <a className="btn big light" href={enter}>{label}<ArrowRight /></a>
              </div>
            </div>
          </section>
        </main>
        <Dusk />
        <div className="sticky" data-on={sticky ? '' : undefined} inert={!sticky}><span>Gratis y de código abierto</span><a className="btn small" href={enter}>{label}</a></div>
      </div>
    </PreviewProvider>
  );
}
