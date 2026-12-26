import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, BookHeart, CalendarDays, Check, ChevronLeft, ChevronRight, Code, Images, Leaf, Palette, Plus, Sun, Target } from 'lucide-react';
import { today } from './lib/dates.ts';
import type { User } from './lib/backend.ts';
import { sampleState } from './lib/model.ts';
import { PreviewProvider } from './lib/store.tsx';
import { Shell, type ViewId } from './Shell.tsx';
import { Board, Logo, Plant } from './ui.tsx';

const REPO = 'https://github.com/YukaC/VisionBoard';

const NOTES = [
  'En enero anotaste diez propósitos. En marzo no encontrás ni la lista.',
  'Tenés una agenda hermosa, con tres semanas escritas y el resto en blanco.',
  'Guardaste cien fotos para tu vision board y siguen en la galería.',
  'Tus ideas viven repartidas entre notas, chats con vos y un papel en la mochila.',
];
const TOUR: [ViewId, string][] = [['vision', 'Tu vision board'], ['hoy', 'Tu día'], ['metas', 'Tus metas, por pasos'], ['habitos', 'Tus hábitos'], ['diario', 'Tu diario']];
const FEATURES: [typeof Sun, string, string][] = [
  [Images, 'Vision board con tus fotos', 'Seis tableros: una portada y uno para cada área de tu vida. Combinás fotos, frases y dibujos, y los descargás para la compu, el celular o una hoja A4.'],
  [Target, 'Metas por pasos', 'Escribís qué querés, por qué te importa y para qué mes. Cada meta se parte en pasos y ves cuánto avanzaste.'],
  [CalendarDays, 'Tu día y tu semana', 'Tareas con horario, un reloj para concentrarte y rutinas de la casa que vuelven solas cada semana.'],
  [Leaf, 'Hábitos, ánimo y agua', 'Elegís cuántas veces por semana y marcás cada día con una hoja. También anotás cómo te sentís y cuánta agua tomaste.'],
  [BookHeart, 'Diario y cierre de mes', 'Tres preguntas por día, tres para cerrar cada mes y una carta para leer en diciembre.'],
  [Palette, 'Tus colores', 'Rosa, salvia o noche. Le ponés tu nombre, tu palabra del año y tu frase.'],
];
const FAQ: [string, string][] = [
  ['¿Cuánto cuesta?', 'Nada. Es un proyecto universitario de código abierto: no hay planes pagos ni te pedimos una tarjeta.'],
  ['¿Por qué necesito una cuenta?', 'Para que tu plan sea solo tuyo y lo puedas seguir desde cualquier dispositivo. Con nombre, mail y contraseña alcanza.'],
  ['¿Tengo que instalar algo?', 'No, se abre en el navegador. Si querés tenerlo a mano, usá la opción «Agregar a pantalla de inicio» de tu celular.'],
  ['¿Quién puede leer lo que escribo?', 'En la app, solo vos: todo está detrás de tu cuenta. Quien administra el servidor podría acceder a la base de datos. Si preferís, instalá tu propia copia.'],
  ['¿Puedo usar el código?', 'Sí. Tiene licencia MIT: podés leerlo, cambiarlo y publicarlo en tu propio servidor.'],
];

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

const Fold = ({ title, icon, open, children }: { title: string; icon?: ReactNode; open?: boolean; children: ReactNode }) => (
  <details open={open}><summary>{icon}<span>{title}</span><Plus className="plus" /></summary><p>{children}</p></details>
);

export function Landing({ user }: { user: User | null }) {
  const sample = useMemo(() => sampleState(today()), []);
  const cta = useRef<HTMLDivElement>(null);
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
      <div className="landing">
        <header className="top wrap"><a href="#portada" aria-label="VisionBook, inicio"><Logo /></a><a className="btn ghost small" href={user ? '#app' : '#ingresar'}>{user ? 'Abrir mi plan' : 'Ingresar'}</a></header>
        <main>
          <section className="hero wrap">
            <div className="hero-copy">
              <h1>Plantá tu 2027 <em>y miralo crecer</em></h1>
              <p>Tu vision board, tus metas y tus hábitos en un mismo lugar, siempre a mano en el celular.</p>
              <div className="hero-cta" ref={cta}><a className="btn big" href={enter}>{label}</a><button className="link" onClick={see}>Ver qué incluye</button></div>
              <p className="fine">Gratis, sin anuncios y de código abierto</p>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="hero-board"><Board cells={sample.boards.portada} format="compu" /></div>
              <div className="hero-phone"><Screen view="inicio" w={390} h={760} scale={0.56} /></div>
            </div>
          </section>

          <section className="wrap notes-sec">
            <h2>¿Te suena alguna?</h2>
            <ul className="notes">{NOTES.map((n) => <li key={n}>{n}</li>)}</ul>
          </section>

          <Tour />

          <section className="wrap can">
            <h2>Lo que cambia cuando lo tenés a la vista</h2>
            <div className="can-grid">
              <article><div className="vig vig-phone" aria-hidden="true"><Board cells={sample.boards.disfrute} format="celu" /></div><div><h3>Lo que querés, en tu pantalla</h3><p>Descargá tu tablero y usalo de fondo. Lo ves cada vez que agarrás el celular.</p></div></article>
              <article><div className="vig vig-step" aria-hidden="true"><span>Hacer un parcial viejo</span><b><Sun />Pasar a hoy</b></div><div><h3>Un próximo paso claro</h3><p>Cada meta se divide en pasos chicos y los mandás a tu día con un toque.</p></div></article>
              <article><div className="vig vig-plant" aria-hidden="true">{[0.1, 0.55, 1].map((v) => <Plant key={v} value={v} label="" />)}</div><div><h3>Una semana que se nota</h3><p>Cada hábito que marcás hace crecer tu planta. Si cumplís la semana, florece.</p></div></article>
              <article><div className="vig vig-diary" aria-hidden="true"><small>Lo mejor del día</small><span>Terminé el resumen antes de lo que pensaba.</span></div><div><h3>Un rato para bajar la pelota</h3><p>Escribís cómo te fue, qué agradecés y qué querés soltar.</p></div></article>
            </div>
          </section>

          <section className="band" id="incluye">
            <div className="wrap split"><h2>Todo lo que incluye</h2><div className="folds">{FEATURES.map(([Icon, t, d], i) => <Fold key={t} title={t} icon={<Icon />} open={i === 0}>{d}</Fold>)}</div></div>
          </section>

          <section className="wrap offer-sec">
            <div className="offer">
              <div className="offer-art" aria-hidden="true"><Plant value={1} label="" /></div>
              <div><h2>Tu cuenta es gratis</h2><p>La creás en un minuto y empezás con los tableros ya armados para cambiarles lo que quieras.</p>
                <ul>{['Seis tableros para descargar', 'Metas, día, semana y hábitos', 'Diario, cierre de mes y carta', 'Se abre en el celular y en la compu'].map((x) => <li key={x}><Check />{x}</li>)}</ul>
                <a className="btn big" href={enter}>{label}</a></div>
            </div>
          </section>

          <section className="band faq"><div className="wrap split"><h2>Preguntas frecuentes</h2><div className="folds">{FAQ.map(([q, a]) => <Fold key={q} title={q}>{a}</Fold>)}</div></div></section>

          <section className="last"><div className="wrap"><h2>Que este año no quede en una lista</h2><p>Elegí una foto, una meta y un hábito. Con eso ya arrancaste.</p><a className="btn big light" href={enter}>{label}<ArrowRight /></a></div></section>
        </main>
        <footer className="wrap foot"><Logo /><p>Proyecto universitario de código abierto, con licencia MIT.</p><a href={REPO}><Code />Ver el código</a></footer>
        <div className="sticky" data-on={sticky ? '' : undefined} inert={!sticky}><span>Gratis y de código abierto</span><a className="btn small" href={enter}>{label}</a></div>
      </div>
    </PreviewProvider>
  );
}
