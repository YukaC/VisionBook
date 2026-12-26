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

/* Sol de Mayo: 32 rayos que alternan rectos y flamígeros, y un rostro sereno. */
const SUN_RAYS = Array.from({ length: 32 }, (_, i) => i * 11.25);
const MaySun = () => (
  <svg className="may-sun" viewBox="-100 -100 200 200" aria-hidden="true">
    <g className="may-rays">
      {SUN_RAYS.map((r, i) => i % 2
        ? <path key={r} className="wavy" transform={`rotate(${r})`} d="M0 -50q5 -6 0 -12t0 -12 0 -12 0 -10" />
        : <path key={r} className="straight" transform={`rotate(${r})`} d="M-5.5 -48L0 -96 5.5 -48z" />)}
    </g>
    <circle className="may-disc" r="48" />
    <g className="may-face">
      <path d="M-27 -14q9 -8 19 -2M8 -16q10 -6 19 2" />
      <path className="eye" d="M-25 -4q8 -6 16 0q-8 5 -16 0zM9 -4q8 -6 16 0q-8 5 -16 0z" />
      <circle className="pupil" cx="-17" cy="-4" r="2.6" /><circle className="pupil" cx="17" cy="-4" r="2.6" />
      <path d="M0 -10q-3 12 -5 16q3 3 8 1" />
      <path d="M-13 19q13 9 26 0" />
      <circle className="cheek" cx="-26" cy="10" r="5" /><circle className="cheek" cx="26" cy="10" r="5" />
    </g>
  </svg>
);

type Bloom = 'daisy' | 'tulip' | 'bud' | 'bush';
/* Plantas del cantero: margarita, tulipán, pimpollo y mata. */
const Sprout = ({ kind, x, h, tone, delay }: { kind: Bloom; x: string; h: number; tone: string; delay: number }) => (
  <svg className={`dusk-flower ${kind} ${tone}`} style={{ left: x, height: h, animationDelay: `${delay}ms` } as CSSProperties} viewBox="0 0 40 100" aria-hidden="true">
    {kind === 'bush' ? (
      <path className="leaf" d="M2 100c-4-16 6-26 14-24-2-14 14-20 20-8 10-4 16 10 6 18 8 4 4 14-2 14z" />
    ) : (<>
      <path className="stem" d="M20 100C18 80 23 62 20 34" />
      <path className="leaf" d="M20 72c-11 0-16-8-15-15 9 0 15 6 15 15z" />
      <path className="leaf" d="M20 58c0-9 6-14 15-14 1 8-5 14-15 14z" />
      {kind === 'daisy' && <g className="bloom" transform="translate(20 24)">
        {[0, 60, 120, 180, 240, 300].map((r) => <ellipse key={r} rx="6" ry="10" cy="-9" transform={`rotate(${r})`} />)}
        <circle className="core" r="5.5" />
      </g>}
      {kind === 'tulip' && <path className="petal" d="M9 38c-2-14 2-24 4-26l7 8 7-8c2 2 6 12 4 26z" />}
      {kind === 'bud' && <ellipse className="petal" cx="20" cy="28" rx="7" ry="10" />}
    </>)}
  </svg>
);

const BED: [Bloom, string, number, string][] = [
  ['bush', '0%', 44, 'x'], ['daisy', '3%', 62, 'coral'], ['tulip', '8%', 80, 'sol'], ['bud', '12%', 46, 'sobre'],
  ['daisy', '16%', 92, 'sol'], ['bush', '20%', 38, 'x'], ['tulip', '24%', 58, 'coral'], ['daisy', '29%', 70, 'sobre'],
  ['bud', '33%', 40, 'coral'],
  ['bud', '64%', 44, 'sol'], ['daisy', '68%', 74, 'coral'], ['tulip', '72%', 60, 'sobre'], ['bush', '76%', 40, 'x'],
  ['daisy', '80%', 96, 'sol'], ['tulip', '85%', 70, 'coral'], ['bud', '89%', 48, 'sobre'], ['daisy', '93%', 64, 'sol'], ['bush', '96%', 46, 'x'],
];

/* Pie de la portada: Sol de Mayo sobre colinas, un cantero tupido y el nombre. */
function Dusk() {
  return (
    <footer className="dusk">
      <div className="dusk-sky">
        <svg className="dusk-birds" viewBox="0 0 120 40" aria-hidden="true"><path d="M10 22q7-8 14 0q7-8 14 0M70 10q5-6 10 0q5-6 10 0M96 28q4-5 8 0q4-5 8 0" /></svg>
        <MaySun />
      </div>
      <svg className="dusk-hills" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
        <path className="h1" d="M0 70C150 30 300 40 450 70S760 110 900 70 1100 30 1200 55V200H0z" />
        <path className="h2" d="M0 120C180 85 330 110 520 120S860 95 1000 110 1140 125 1200 112V200H0z" />
        <path className="h3" d="M0 165C220 140 420 168 640 160S1000 140 1200 158V200H0z" />
      </svg>
      <div className="dusk-ground">
        <div className="dusk-grass" aria-hidden="true" />
        <div className="dusk-bed" aria-hidden="true">{BED.map(([k, x, h, t], i) => <Sprout key={x} kind={k} x={x} h={h} tone={t} delay={i * -600} />)}</div>
        <p className="dusk-name">VisionBook</p>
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
            {/* El año gigante vive detrás de todo el hero (S18): contorno tenue, nunca tapa el titular. */}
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
