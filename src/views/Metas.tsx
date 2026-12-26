import { useRef, useState, type FormEvent } from 'react';
import { Check, Plus, Sun, Trash2 } from 'lucide-react';
import { MONTHS, capital, today } from '../lib/dates.ts';
import { addGoal, goalProgress, sendStep, toggleStep, uid, type Area, type Goal } from '../lib/model.ts';
import { useExit } from '../lib/presence.tsx';
import { useStore } from '../lib/store.tsx';
import { AreaTag, Bar, Dialog } from '../ui.tsx';
import { AreaSelect, SectionMark } from './parts.tsx';

function StepRow({ goal, step }: { goal: Goal; step: Goal['steps'][number] }) {
  const { state, update, say } = useStore();
  const row = useRef<HTMLLIElement>(null);
  const exit = useExit();
  const queued = state.tasks.some((t) => t.stepId === step.id && t.date === today());
  const remove = () => exit(row.current, () => update((s) => { const g = s.goals.find((y) => y.id === goal.id); if (g) g.steps = g.steps.filter((y) => y.id !== step.id); }));
  return (
    <li className="row" ref={row} data-done={step.done ? '' : undefined}>
      <button className="check" role="checkbox" aria-checked={step.done} aria-label={step.title} onClick={() => update((s) => toggleStep(s, goal.id, step.id))}><Check /></button>
      <div className="row-text"><span>{step.title}</span></div>
      {!step.done && <button className="to-today" disabled={queued} onClick={() => { update((s) => sendStep(s, goal, step.id, today())); say('Listo, el paso está en tu día.'); }}><Sun />{queued ? 'En tu día' : 'Pasar a hoy'}</button>}
      <button className="icon-btn" aria-label={`Borrar «${step.title}»`} onClick={remove}><Trash2 /></button>
    </li>
  );
}

function GoalCard({ goal }: { goal: Goal }) {
  const { update } = useStore();
  const card = useRef<HTMLElement>(null);
  const exit = useExit();
  const [step, setStep] = useState('');
  const [asking, setAsking] = useState(false);
  const p = goalProgress(goal);
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!step.trim()) return;
    update((s) => { s.goals.find((g) => g.id === goal.id)?.steps.push({ id: uid(), title: step.trim(), done: false }); });
    setStep('');
  };
  return (
    <article ref={card} className="panel goal" data-area={goal.area}>
      <div className="goal-top"><AreaTag area={goal.area} /><span>para {MONTHS[goal.month - 1]}</span><button className="icon-btn" aria-label={`Borrar «${goal.title}»`} onClick={() => setAsking(true)}><Trash2 /></button></div>
      <h2>{goal.title}</h2>
      {goal.why && <p className="why">{goal.why}</p>}
      <div className="goal-bar"><Bar value={p} area={goal.area} label={`Avance de ${goal.title}`} /><b>{Math.round(p * 100)}%</b></div>
      <ul className="rows">
        {goal.steps.map((x) => <StepRow key={x.id} goal={goal} step={x} />)}
      </ul>
      <form className="add" onSubmit={add}><input value={step} onChange={(e) => setStep(e.target.value)} placeholder="Próximo paso chico" aria-label={`Nuevo paso de ${goal.title}`} maxLength={120} /><button className="btn small">Sumar</button></form>
      {asking && <Dialog title="¿Borrar esta meta?" onClose={() => setAsking(false)}><p>Se borran «{goal.title}» y sus pasos. Las tareas que ya pasaste a tus días quedan.</p><div className="dialog-actions"><button className="btn ghost" onClick={() => setAsking(false)}>Dejarla</button><button className="btn" onClick={() => { setAsking(false); exit(card.current, () => update((s) => { s.goals = s.goals.filter((g) => g.id !== goal.id); })); }}>Borrar meta</button></div></Dialog>}
    </article>
  );
}

export function Metas() {
  const { state, update } = useStore();
  const [open, setOpen] = useState(false);
  const create = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get('title')).trim();
    if (!title) return;
    update((s) => addGoal(s, { title, why: String(f.get('why')).trim(), area: f.get('area') as Area, month: Number(f.get('month')) }));
    setOpen(false);
  };
  return (
    <>
      <header className="view-head row-head"><div><SectionMark id="metas" /><h1>Mis metas</h1><p>Partí cada una en pasos que entren en un día.</p></div><button className="btn small" onClick={() => setOpen(true)}><Plus />Nueva meta</button></header>
      {state.goals.length ? <div className="goals">{state.goals.map((g) => <GoalCard key={g.id} goal={g} />)}</div> : <section className="panel blank"><h2>¿Qué te gustaría contar en diciembre?</h2><p>Empezá por una sola meta. Después la partimos en pasos.</p><button className="btn" onClick={() => setOpen(true)}>Escribir mi primera meta</button></section>}
      {open && (
        <Dialog title="Nueva meta" onClose={() => setOpen(false)}>
          <form className="stack" onSubmit={create}>
            <label>¿Qué querés lograr?<input name="title" maxLength={90} required autoFocus /></label>
            <label>¿Por qué te importa?<textarea name="why" rows={2} maxLength={240} /></label>
            <div className="two"><label>Área<AreaSelect /></label><label>¿Para cuándo?<select name="month" defaultValue={6}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{capital(m)}</option>)}</select></label></div>
            <button className="btn wide">Guardar meta</button>
          </form>
        </Dialog>
      )}
    </>
  );
}
