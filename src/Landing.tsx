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
        <footer className="wrap foot"><Logo /><p>Proyecto universitario de código abierto, con licencia MIT.</p><a href={REPO}><Code />Ver el código</a></footer>
        <div className="sticky" data-on={sticky ? '' : undefined} inert={!sticky}><span>Gratis y de código abierto</span><a className="btn small" href={enter}>{label}</a></div>
      </div>
    </PreviewProvider>
  );
}
