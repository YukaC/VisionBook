import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type RefObject } from 'react';
import { animate } from 'motion';
import { displayName } from './lib/model.ts';
import { VIEW_IDS, pathFor, type HoyMode, type PrimaryView, type ViewId } from './lib/nav.ts';
import { afterCommit, dockOptions, pillOptions } from './lib/presence.tsx';
import { useStore } from './lib/store.tsx';
import { CaptureButton, QuickAdd } from './QuickAdd.tsx';
import { Logo } from './ui.tsx';
import { Ajustes } from './views/Ajustes.tsx';
import { Diario } from './views/Diario.tsx';
import { Habitos } from './views/Habitos.tsx';
import { Hoy } from './views/Hoy.tsx';
import { Metas } from './views/Metas.tsx';
import { Vision } from './views/Vision.tsx';
import { SECTION_META } from './views/parts.tsx';

export type { ViewId } from './lib/nav.ts';

const VIEWS: Record<PrimaryView, { view: ComponentType<{ mode?: HoyMode }> }> = {
  hoy: { view: Hoy },
  metas: { view: Metas },
  habitos: { view: Habitos },
  vision: { view: Vision },
  diario: { view: Diario },
};

const reducedQuery = '(prefers-reduced-motion: reduce)';

/** El dock sube desde abajo una sola vez por sesión (no en cada cambio de sección). */
let dockEntered = false;

/**
 * Pastilla compartida de la navegación: una sola pieza absoluta que salta de
 * un ítem al siguiente con un resorte crítico (o directo si hay movimiento
 * reducido). Mide con offsetLeft/offsetTop, que no se deforman si la pantalla
 * de la portada está escalada.
 */
function usePill(nav: RefObject<HTMLElement | null>, pill: RefObject<HTMLSpanElement | null>, active: PrimaryView | null) {
  const placed = useRef(false);
  useLayoutEffect(() => {
    const navEl = nav.current;
    const pillEl = pill.current;
    if (!navEl || !pillEl) return;
    const place = (allowSpring: boolean) => {
      const link = active ? navEl.querySelector<HTMLElement>(`a[data-view="${active}"]`) : null;
      if (!link) {
        pillEl.style.opacity = '0';
        placed.current = false;
        return;
      }
      const x = link.offsetLeft - navEl.clientLeft;
      const y = link.offsetTop - navEl.clientTop;
      pillEl.style.width = `${link.offsetWidth}px`;
      pillEl.style.height = `${link.offsetHeight}px`;
      pillEl.style.opacity = '1';
      const spring = allowSpring && placed.current ? pillOptions(matchMedia(reducedQuery).matches) : null;
      if (spring) animate(pillEl, { x, y }, spring);
      else pillEl.style.transform = `translate(${x}px, ${y}px)`;
      placed.current = true;
    };
    place(true);
    const ro = new ResizeObserver(() => place(false));
    ro.observe(navEl);
    return () => ro.disconnect();
  }, [nav, pill, active]);
}

export function Shell({ view, mode = 'dia', onLeave = () => {} }: { view: ViewId; mode?: HoyMode; onLeave?: () => void }) {
  const { state, preview } = useStore();
  const main = useRef<HTMLElement>(null);
  const dock = useRef<HTMLElement>(null);
  const dockPill = useRef<HTMLSpanElement>(null);
  const [capturing, setCapturing] = useState(false);
  const openCapture = useCallback(() => setCapturing(true), []);
  const closeCapture = useCallback(() => setCapturing(false), []);
  const active = view === 'ajustes' ? null : view;
  usePill(dock, dockPill, active);
  const { theme } = state.profile;
  useEffect(() => {
    if (preview) return;
    document.documentElement.dataset.paleta = theme;
    return () => { delete document.documentElement.dataset.paleta; };
  }, [theme, preview]);
  useEffect(() => { main.current?.scrollTo(0, 0); }, [view]);

  // Entrada del dock: una sola vez por sesión; en las mini pantallas de la
  // portada (preview) queda quieto y con movimiento reducido es un fundido.
  useEffect(() => {
    const el = dock.current;
    if (preview || !el || dockEntered) return;
    dockEntered = true;
    const spring = dockOptions(matchMedia(reducedQuery).matches);
    const play = spring
      ? animate(el, { y: ['140%', 0] }, spring)
      : animate(el, { opacity: [0, 1] }, { duration: 0.2, ease: 'easeOut' });
    void play.then(() => afterCommit(() => {
      el.style.removeProperty('transform');
      el.style.removeProperty('opacity');
    }));
  }, [preview]);

  const link = (id: PrimaryView) => {
    const { name, icon: Icon } = SECTION_META[id];
    return <a key={id} data-view={id} href={pathFor(id)} aria-current={view === id ? 'page' : undefined}><Icon /><span>{name}</span></a>;
  };
  const initial = (displayName(state.profile).trim()[0] ?? 'V').toUpperCase();
  const avatar = (
    <a className="avatar" href={pathFor('ajustes')} aria-label="Ajustes" title="Ajustes" aria-current={view === 'ajustes' ? 'page' : undefined}>{initial}</a>
  );
  const View = view === 'hoy' || view === 'ajustes' ? null : VIEWS[view].view;
  return (
    <div className="shell">
      <div className="shell-in">
        <header className="appbar">
          <a className="brand" href={pathFor('hoy')} aria-label="VisionBook, ir a Hoy"><Logo /></a>
          <span className="grow" />
          {!preview && <CaptureButton onClick={openCapture} />}
          {avatar}
        </header>
        <main ref={main} className="view">
          {view === 'ajustes' ? <Ajustes onLeave={onLeave} /> : view === 'hoy' ? <Hoy mode={mode} /> : View && <View />}
        </main>
        <nav ref={dock} className="dock" aria-label="Secciones principales">
          <span ref={dockPill} className="nav-pill" aria-hidden="true" />
          {VIEW_IDS.map(link)}
        </nav>
        {!preview && <QuickAdd open={capturing} onOpen={openCapture} onClose={closeCapture} />}
      </div>
    </div>
  );
}
