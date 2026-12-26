import { useEffect, useState } from 'react';
import { Droplet, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { longDate, today } from '../lib/dates.ts';
import { routinesOn, tasksOn } from '../lib/model.ts';
import { useStore } from '../lib/store.tsx';
import { AddTask, RoutineRow, TaskRow, WeekStrip } from './parts.tsx';

// Vive fuera del componente para que el reloj siga aunque cambies de sección.
const clock = { minutes: 25, left: 25 * 60, endsAt: 0 };

function Focus() {
  const { say, preview } = useStore();
  const [, tick] = useState(0);
  const redraw = () => tick((n) => n + 1);
  const running = !preview && clock.endsAt > 0;
  const left = running ? Math.max(0, Math.ceil((clock.endsAt - Date.now()) / 1000)) : clock.left;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      if (Date.now() >= clock.endsAt) {
        clock.endsAt = 0;
        clock.left = clock.minutes * 60;
        say('Terminó tu rato de foco. Estirá las piernas.');
      }
      redraw();
    }, 500);
    return () => clearInterval(t);
  }, [running, say]);
  const set = (m: number) => { clock.minutes = m; clock.left = m * 60; clock.endsAt = 0; redraw(); };
  const toggle = () => {
    if (running) { clock.left = left; clock.endsAt = 0; } else clock.endsAt = Date.now() + clock.left * 1000;
    redraw();
  };
  return (
    <section className="panel focus">
      <h2>Rato de foco</h2>
      <p className="time" role="timer">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</p>
      <i className="focus-bar" style={{ transform: `scaleX(${1 - left / (clock.minutes * 60)})` }} />
      <div className="focus-tools">
        <button className="btn small" onClick={toggle}>{running ? <Pause /> : <Play />}{running ? 'Pausar' : 'Arrancar'}</button>
        <button className="icon-btn" onClick={() => set(clock.minutes)} aria-label="Reiniciar"><RotateCcw /></button>
        <div className="segmented">{[15, 25, 45].map((m) => <button key={m} aria-pressed={clock.minutes === m} onClick={() => set(m)}>{m} min</button>)}</div>
      </div>
    </section>
  );
}

const MOODS = ['Mal', 'Flojo', 'Tranqui', 'Bien', 'Genial'];
const mouths = ['M9 21q7-7 14 0', 'M10 20q6-3 12 0', 'M10 19h12', 'M10 18q6 5 12 0', 'M9 17q7 10 14 0Z'];

export function Hoy() {
  const { state, update } = useStore();
  const [date, setDate] = useState(today);
  const tasks = tasksOn(state, date);
  const routines = routinesOn(state, date);
  const day = state.days[date] ?? {};
  const water = day.water ?? 0;
  const patch = (p: object) => update((s) => { s.days[date] = { ...s.days[date], ...p }; });
  return (
    <>
      <header className="view-head row-head"><div><h1>{date === today() ? 'Hoy' : 'Tu día'}</h1><p>{longDate(date)}</p></div>{date !== today() && <button className="btn ghost small" onClick={() => setDate(today())}>Volver a hoy</button>}</header>
      <WeekStrip date={date} onPick={setDate} />
      <div className="cols">
        <section className="panel">
          <h2>Mi plan</h2>
          {tasks.length ? <ul className="rows">{tasks.map((t) => <TaskRow key={t.id} task={t} />)}</ul> : <p className="empty">Todavía no hay nada para este día.</p>}
          <AddTask date={date} full />
          {routines.length > 0 && <><h3>Rutinas de la casa</h3><ul className="rows">{routines.map((r) => <RoutineRow key={r.id} routine={r} date={date} />)}</ul></>}
        </section>
        <div className="stack">
          <Focus />
          <section className="panel">
            <h2>¿Cómo venís?</h2>
            <div className="moods">{MOODS.map((m, i) => <button key={m} aria-pressed={day.mood === i + 1} onClick={() => patch({ mood: day.mood === i + 1 ? undefined : i + 1 })}><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" /><path d="M11 11v3M21 11v3" /><path d={mouths[i]} /></svg>{m}</button>)}</div>
          </section>
          <section className="panel">
            <div className="panel-head"><h2>Agua</h2><span>{water} de 8 vasos</span></div>
            <div className="water">
              <button className="icon-btn" aria-label="Un vaso menos" disabled={!water} onClick={() => patch({ water: water - 1 })}><Minus /></button>
              <div aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <Droplet key={i} data-on={i < water ? '' : undefined} />)}</div>
              <button className="icon-btn" aria-label="Un vaso más" disabled={water >= 12} onClick={() => patch({ water: water + 1 })}><Plus /></button>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
