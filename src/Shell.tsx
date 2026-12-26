import { useEffect, useRef, useState, type ComponentType } from 'react';
import { BookHeart, CalendarDays, Images, Leaf, Menu, Settings, Sun, Target, House } from 'lucide-react';
import { useStore } from './lib/store.tsx';
import { Dialog, Logo } from './ui.tsx';
import { Ajustes } from './views/Ajustes.tsx';
import { Diario } from './views/Diario.tsx';
import { Habitos } from './views/Habitos.tsx';
import { Hoy } from './views/Hoy.tsx';
import { Inicio } from './views/Inicio.tsx';
import { Metas } from './views/Metas.tsx';
import { Semana } from './views/Semana.tsx';
import { Vision } from './views/Vision.tsx';

const VIEWS = {
  inicio: { name: 'Inicio', icon: House, view: Inicio },
  vision: { name: 'Visión', icon: Images, view: Vision },
  hoy: { name: 'Hoy', icon: Sun, view: Hoy },
  semana: { name: 'Semana', icon: CalendarDays, view: Semana },
  metas: { name: 'Metas', icon: Target, view: Metas },
  habitos: { name: 'Hábitos', icon: Leaf, view: Habitos },
  diario: { name: 'Diario', icon: BookHeart, view: Diario },
} as const;
export type ViewId = keyof typeof VIEWS | 'ajustes';
export const isView = (v: string): v is ViewId => v in VIEWS || v === 'ajustes';
const PRIMARY = ['inicio', 'vision', 'hoy', 'metas'] as const;
const MORE: ViewId[] = ['semana', 'habitos', 'diario', 'ajustes'];

const info = (id: ViewId): { name: string; icon: ComponentType } => (id === 'ajustes' ? { name: 'Ajustes', icon: Settings } : VIEWS[id]);

export function Shell({ view, onLeave = () => {} }: { view: ViewId; onLeave?: () => void }) {
  const { state, preview } = useStore();
  const [more, setMore] = useState(false);
  const main = useRef<HTMLElement>(null);
  const { theme } = state.profile;
  useEffect(() => {
    if (preview) return;
    document.documentElement.dataset.paleta = theme;
    return () => { delete document.documentElement.dataset.paleta; };
  }, [theme, preview]);
  useEffect(() => { main.current?.scrollTo(0, 0); setMore(false); }, [view]);

  const link = (id: ViewId) => {
    const { name, icon: Icon } = info(id);
    return <a key={id} href={`#app-${id}`} aria-current={view === id ? 'page' : undefined}><Icon />{name}</a>;
  };
  const View = view === 'ajustes' ? null : VIEWS[view].view;
  return (
    <div className="shell">
      <div className="shell-in">
        <nav className="side" aria-label="Secciones">
          <Logo />
          {(Object.keys(VIEWS) as ViewId[]).map(link)}
          <span className="grow" />
          {link('ajustes')}
        </nav>
        <main ref={main} className="view">{View ? <View /> : <Ajustes onLeave={onLeave} />}</main>
        <nav className="tabs" aria-label="Secciones principales">
          {PRIMARY.map(link)}
          <button onClick={() => setMore(true)} aria-haspopup="dialog" data-on={MORE.includes(view) ? '' : undefined}><Menu />Más</button>
        </nav>
      </div>
      {more && <Dialog title="Más secciones" onClose={() => setMore(false)}><nav className="more">{MORE.map(link)}</nav></Dialog>}
    </div>
  );
}
