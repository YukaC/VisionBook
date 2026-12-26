import { useRef, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { DAYS, addDays, dayNumber, monthName, today, weekOf } from '../lib/dates.ts';
import { routinesOn, tasksOn, toggleIn, uid } from '../lib/model.ts';
import { useExit } from '../lib/presence.tsx';
import { useStore } from '../lib/store.tsx';
import { RoutineRow, SectionMark, TaskRow } from './parts.tsx';

/** Tablero semanal controlado: el pager es el único control de semana y el encabezado de cada día vuelve a Día. */
export function WeekBoard({ date, onDate, onPickDay }: { date: string; onDate: (d: string) => void; onPickDay: (d: string) => void }) {
  const { state, update } = useStore();
  const [title, setTitle] = useState('');
  const [days, setDays] = useState<number[]>([5]);
  const week = weekOf(date);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const exit = useExit();
  const [a, b] = [week[0], week[6]];
  const range = monthName(a) === monthName(b) ? `${dayNumber(a)} al ${dayNumber(b)} de ${monthName(b)}` : `${dayNumber(a)} de ${monthName(a)} al ${dayNumber(b)} de ${monthName(b)}`;
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !days.length) return;
    update((s) => { s.routines.push({ id: uid(), title: title.trim(), days: [...days].sort(), done: [] }); });
    setTitle('');
  };
  return (
    <>
      <header className="view-head row-head week-head"><div><SectionMark id="hoy" /><h2>Tu semana</h2><p>{range}</p></div>
        <div className="pager"><button className="icon-btn" aria-label="Semana anterior" onClick={() => onDate(addDays(date, -7))}><ChevronLeft /></button><button className="btn ghost small" onClick={() => onDate(today())}>Esta semana</button><button className="icon-btn" aria-label="Semana siguiente" onClick={() => onDate(addDays(date, 7))}><ChevronRight /></button></div>
      </header>
      <ol className="week">
        {week.map((d, i) => {
          const tasks = tasksOn(state, d);
          const routines = routinesOn(state, d);
          return (
            <li key={d} data-now={d === today() ? '' : undefined}>
              <h2><button type="button" className="week-day" onClick={() => onPickDay(d)} aria-label={`${DAYS[i]} ${dayNumber(d)}: ver en Día`} title="Ver en Día"><span>{DAYS[i]}</span>{dayNumber(d)}</button></h2>
              {tasks.length + routines.length ? <ul className="rows">{tasks.map((t) => <TaskRow key={t.id} task={t} compact />)}{routines.map((r) => <RoutineRow key={r.id} routine={r} date={d} />)}</ul> : <p className="empty">Libre</p>}
            </li>
          );
        })}
      </ol>
      <section className="panel routines">
        <h2>Rutinas de la casa</h2>
        <p className="soft">Elegí los días y aparecen solas todas las semanas.</p>
        {state.routines.length > 0 && <ul className="rows">{state.routines.map((r) => <li className="row" key={r.id} ref={(el) => { if (el) rows.current.set(r.id, el); else rows.current.delete(r.id); }}><div className="row-text"><span>{r.title}</span><small>{r.days.map((d) => DAYS[d]).join(', ')}</small></div><button className="icon-btn" aria-label={`Borrar «${r.title}»`} onClick={() => exit(rows.current.get(r.id) ?? null, () => update((s) => { s.routines = s.routines.filter((x) => x.id !== r.id); }))}><Trash2 /></button></li>)}</ul>}
        <form className="routine-form" onSubmit={add}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Por ejemplo, regar las plantas" aria-label="Nueva rutina" maxLength={80} />
          <div className="daypick" role="group" aria-label="Días">{DAYS.map((d, i) => <button type="button" key={d} aria-pressed={days.includes(i)} aria-label={d} onClick={() => setDays((v) => { const n = [...v]; toggleIn(n, i); return n; })}>{d[0]}</button>)}</div>
          <button className="btn small" disabled={!title.trim() || !days.length}>Sumar rutina</button>
        </form>
      </section>
    </>
  );
}
