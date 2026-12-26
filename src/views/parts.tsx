import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, BookHeart, Check, ChevronLeft, ChevronRight, Images, Leaf, Settings, Sun, Target, Trash2 } from 'lucide-react';
import { AREAS, AREA_IDS, addTask, toggleIn, toggleTask, type Area, type Routine, type Task } from '../lib/model.ts';
import { DAYS, addDays, dayNumber, longDate, today, weekOf } from '../lib/dates.ts';
import { useExit } from '../lib/presence.tsx';
import { useStore } from '../lib/store.tsx';
import { AreaTag } from '../ui.tsx';

/** Única fuente de nombre + ícono de cada sección (la usan la nav de Shell y los encabezados). */
export const SECTION_META = {
  hoy: { name: 'Hoy', icon: Sun },
  metas: { name: 'Metas', icon: Target },
  habitos: { name: 'Hábitos', icon: Leaf },
  vision: { name: 'Visión', icon: Images },
  diario: { name: 'Diario', icon: BookHeart },
  ajustes: { name: 'Ajustes', icon: Settings },
} as const;
export type SectionId = keyof typeof SECTION_META;

/** Distintivo + nombre de la sección arriba de cada `.view-head`, para saber siempre dónde estás. */
export function SectionMark({ id, extra }: { id: SectionId; extra?: ReactNode }) {
  const { name, icon: Icon } = SECTION_META[id];
  return (
    <p className="eyebrow">
      <span className="sec-badge" aria-hidden="true"><Icon /></span>
      <span>{name}</span>
      {extra && <><span className="eyebrow-sep" aria-hidden="true">·</span>{extra}</>}
    </p>
  );
}

/** Chip de ícono para los títulos de panel (un solo acento, consistente). */
export const PanelChip = ({ icon: Icon }: { icon: typeof Sun }) => (
  <span className="chip" aria-hidden="true"><Icon /></span>
);

export function WeekStrip({ date, onPick }: { date: string; onPick: (d: string) => void }) {
  const { state } = useStore();
  const now = today();
  return (
    <div className="strip">
      <button className="icon-btn" onClick={() => onPick(addDays(date, -7))} aria-label="Semana anterior"><ChevronLeft /></button>
      <ol>
        {weekOf(date).map((d, i) => (
          <li key={d}><button onClick={() => onPick(d)} aria-pressed={d === date} aria-label={longDate(d)} data-now={d === now ? '' : undefined} data-busy={state.tasks.some((t) => t.date === d && !t.done) ? '' : undefined}><span>{DAYS[i]}</span><b>{dayNumber(d)}</b></button></li>
        ))}
      </ol>
      <button className="icon-btn" onClick={() => onPick(addDays(date, 7))} aria-label="Semana siguiente"><ChevronRight /></button>
    </div>
  );
}

export function TaskRow({ task, compact }: { task: Task; compact?: boolean }) {
  const { update } = useStore();
  const row = useRef<HTMLLIElement>(null);
  const exit = useExit();
  const remove = () => exit(row.current, () => update((s) => { s.tasks = s.tasks.filter((x) => x.id !== task.id); }));
  return (
    <li ref={row} className="row" data-done={task.done ? '' : undefined}>
      <button className="check" role="checkbox" aria-checked={task.done} aria-label={task.title} onClick={() => update((s) => toggleTask(s, task.id))}><Check /></button>
      <div className="row-text"><span>{task.title}</span>{!compact && (task.time || task.area) && <small>{task.time && <time>{task.time}</time>}{task.area && <AreaTag area={task.area} />}</small>}</div>
      {!compact && (
        <div className="row-actions">
          {!task.done && <button className="icon-btn" title="Pasar al día siguiente" aria-label={`Pasar «${task.title}» al día siguiente`} onClick={() => update((s) => { const t = s.tasks.find((x) => x.id === task.id); if (t) t.date = addDays(t.date, 1); })}><ArrowRight /></button>}
          <button className="icon-btn" title="Borrar" aria-label={`Borrar «${task.title}»`} onClick={remove}><Trash2 /></button>
        </div>
      )}
    </li>
  );
}

export function RoutineRow({ routine, date }: { routine: Routine; date: string }) {
  const { update } = useStore();
  const done = routine.done.includes(date);
  return (
    <li className="row" data-done={done ? '' : undefined}>
      <button className="check" role="checkbox" aria-checked={done} aria-label={routine.title} onClick={() => update((s) => { const r = s.routines.find((x) => x.id === routine.id); if (r) toggleIn(r.done, date); })}><Check /></button>
      <div className="row-text"><span>{routine.title}</span><small>Se repite cada semana</small></div>
    </li>
  );
}

export const AreaSelect = ({ optional }: { optional?: boolean }) => (
  <select name="area" aria-label="Área" defaultValue={optional ? '' : 'oficio'}>
    {optional && <option value="">Sin área</option>}
    {AREA_IDS.map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
  </select>
);

export function AddTask({ date, full }: { date: string; full?: boolean }) {
  const { update } = useStore();
  const [title, setTitle] = useState('');
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const t = title.trim();
    if (!t) return;
    update((s) => addTask(s, { date, title: t, time: String(f.get('time') ?? ''), area: (String(f.get('area') ?? '') || undefined) as Area | undefined }));
    setTitle('');
  };
  return (
    <form className="add" onSubmit={submit}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sumar algo a este día" aria-label="Nueva tarea" maxLength={120} />
      {full && <div className="add-extra"><input type="time" name="time" aria-label="Horario" /><AreaSelect optional /></div>}
      <button className="btn small">Sumar</button>
    </form>
  );
}
