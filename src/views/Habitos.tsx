import { useRef, useState, type FormEvent } from 'react';
import { Leaf, Plus, Trash2 } from 'lucide-react';
import { DAYS, longDate, today, weekOf } from '../lib/dates.ts';
import { AREAS, AREA_IDS, addHabit, habitProgress, toggleIn, type Area } from '../lib/model.ts';
import { pop, useExit } from '../lib/presence.tsx';
import { useStore } from '../lib/store.tsx';
import { Bar, Dialog, Plant } from '../ui.tsx';
import { AreaSelect, SectionMark } from './parts.tsx';

export function Habitos() {
  const { state, update } = useStore();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(3);
  const [doomed, setDoomed] = useState<string | null>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const exit = useExit();
  const now = today();
  const week = weekOf(now);
  const all = habitProgress(state.habits, now);
  const pct = Math.round(all.ratio * 100);
  const areas = AREA_IDS.filter((a) => state.habits.some((h) => h.area === a));
  const gone = state.habits.find((h) => h.id === doomed);
  const create = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get('title')).trim();
    if (!title) return;
    update((s) => addHabit(s, { title, area: f.get('area') as Area, target }));
    setOpen(false);
  };
  return (
    <>
      <header className="view-head row-head"><div><SectionMark id="habitos" /><h1>Mis hábitos</h1><p>Pocos y sostenidos. Con tres alcanza para arrancar.</p></div><button className="btn small" onClick={() => setOpen(true)}><Plus />Nuevo hábito</button></header>
      {state.habits.length === 0 ? (
        <section className="panel blank"><Plant value={0} label="Una maceta con un brote" /><h2>Plantá el primero</h2><p>Cada marca hace crecer la planta de tu semana.</p><button className="btn" onClick={() => setOpen(true)}>Sumar un hábito</button></section>
      ) : (
        <div className="cols habit-cols">
          <section className="panel">
            <h2>Esta semana</h2>
            <ul className="habits">
              {state.habits.map((h) => {
                const n = h.marks.filter((m) => week.includes(m)).length;
                return (
                  <li key={h.id} data-area={h.area} ref={(el) => { if (el) rows.current.set(h.id, el); else rows.current.delete(h.id); }}>
                    <div className="habit-top"><b>{h.title}</b><span>{n} de {h.target}</span><button className="icon-btn" aria-label={`Borrar «${h.title}»`} onClick={() => setDoomed(h.id)}><Trash2 /></button></div>
                    <div className="leaves">{week.map((d, i) => <button key={d} disabled={d > now} aria-pressed={h.marks.includes(d)} aria-label={`${h.title}, ${longDate(d)}`} onClick={(e) => { const on = !h.marks.includes(d); pop(e.currentTarget.querySelector('svg'), on ? 1.12 : 1); update((s) => { const x = s.habits.find((y) => y.id === h.id); if (x) toggleIn(x.marks, d); }); }}><Leaf /><span>{DAYS[i]}</span></button>)}</div>
                  </li>
                );
              })}
            </ul>
          </section>
          <div className="stack">
            <section className="panel week-plant"><Plant value={all.ratio} label={`Tu semana va por el ${pct}%`} /><p className="big">{pct}%</p><p>{pct >= 100 ? 'Tu semana floreció.' : `${all.done} de ${all.target} marcas esta semana`}</p></section>
            <section className="panel by-area"><h2>Por área</h2>{areas.map((a) => { const p = habitProgress(state.habits.filter((h) => h.area === a), now).ratio; return <div key={a}><span>{AREAS[a].name}</span><b>{Math.round(p * 100)}%</b><Bar value={p} area={a} label={AREAS[a].name} /></div>; })}</section>
          </div>
        </div>
      )}
      {open && (
        <Dialog title="Nuevo hábito" onClose={() => setOpen(false)}>
          <form className="stack" onSubmit={create}>
            <label>¿Qué querés sostener?<input name="title" maxLength={60} placeholder="Por ejemplo, caminar 30 minutos" required autoFocus /></label>
            <label>Área<AreaSelect /></label>
            <fieldset className="daypick"><legend>¿Cuántas veces por semana?</legend>{[1, 2, 3, 4, 5, 6, 7].map((n) => <button type="button" key={n} aria-pressed={target === n} onClick={() => setTarget(n)}>{n}</button>)}</fieldset>
            <button className="btn wide">Sumar hábito</button>
          </form>
        </Dialog>
      )}
      {gone && <Dialog title="¿Borrar este hábito?" onClose={() => setDoomed(null)}><p>Se borran «{gone.title}» y todas sus marcas.</p><div className="dialog-actions"><button className="btn ghost" onClick={() => setDoomed(null)}>Dejarlo</button><button className="btn" onClick={() => { const id = gone.id; setDoomed(null); exit(rows.current.get(id) ?? null, () => update((s) => { s.habits = s.habits.filter((h) => h.id !== id); })); }}>Borrar hábito</button></div></Dialog>}
    </>
  );
}
