import { ArrowRight, Check } from 'lucide-react';
import { longDate, today } from '../lib/dates.ts';
import { habitProgress, goalProgress, routinesOn, tasksOn } from '../lib/model.ts';
import { useStore } from '../lib/store.tsx';
import { AreaTag, Bar, Board, Plant } from '../ui.tsx';
import { AddTask, RoutineRow, TaskRow } from './parts.tsx';

export function Inicio() {
  const { state } = useStore();
  const now = today();
  const hour = new Date().getHours();
  const hi = hour < 6 || hour >= 20 ? 'Buenas noches' : hour < 13 ? 'Buen día' : 'Buenas tardes';
  const tasks = tasksOn(state, now);
  const routines = routinesOn(state, now);
  const week = habitProgress(state.habits, now);
  const pct = Math.round(week.ratio * 100);
  const next = state.goals.filter((g) => goalProgress(g) < 1).slice(0, 2);
  const { profile } = state;
  const start = [
    { ok: !!profile.word, text: 'Elegí tu palabra del año', to: 'ajustes' },
    { ok: Object.values(state.boards).flat().some((c) => c.kind === 'photo'), text: 'Poné tu primera foto en el tablero', to: 'vision' },
    { ok: state.goals.length > 0, text: 'Escribí una meta', to: 'metas' },
    { ok: state.habits.length > 0, text: 'Sumá un hábito', to: 'habitos' },
  ];
  const fresh = start.filter((x) => x.ok).length < 2;
  return (
    <>
      <header className="view-head">
        <p className="date">{longDate(now)}</p>
        <h1>{hi}, <em>{profile.name}</em></h1>
        {(profile.word || profile.phrase) && <p className="phrase">{profile.word && <b>{profile.word}</b>}{profile.phrase}</p>}
      </header>
      <div className="cols">
        <div className="stack">
          {fresh && (
            <section className="panel tint">
              <h2>Para empezar</h2>
              <ul className="start">{start.map((x) => <li key={x.to} data-ok={x.ok ? '' : undefined}><a href={`#app-${x.to}`}><i>{x.ok && <Check />}</i>{x.text}<ArrowRight /></a></li>)}</ul>
            </section>
          )}
          <section className="panel">
            <div className="panel-head"><h2>Tu día</h2><a href="#app-hoy">Abrir</a></div>
            {tasks.length + routines.length > 0
              ? <ul className="rows">{tasks.map((t) => <TaskRow key={t.id} task={t} />)}{routines.map((r) => <RoutineRow key={r.id} routine={r} date={now} />)}</ul>
              : <p className="empty">Hoy está libre. Sumá una sola cosa y ya tenés plan.</p>}
            <AddTask date={now} />
          </section>
          {next.length > 0 && (
            <section className="panel">
              <div className="panel-head"><h2>Metas en marcha</h2><a href="#app-metas">Ver todas</a></div>
              {next.map((g) => <div className="mini-goal" key={g.id}><div><b>{g.title}</b><AreaTag area={g.area} /></div><Bar value={goalProgress(g)} area={g.area} label={`Avance de ${g.title}`} /></div>)}
            </section>
          )}
        </div>
        <div className="stack">
          <section className="panel grow-card">
            <Plant value={week.ratio} label={`Tu semana va por el ${pct}%`} />
            <div><h2>{week.target === 0 ? 'Tu semana está por brotar' : pct >= 100 ? '¡Floreció!' : `${pct}% de tu semana`}</h2><p>{week.target === 0 ? 'Sumá un hábito y mirá cómo crece.' : `${week.done} de ${week.target} marcas de hábitos.`}</p><a href="#app-habitos">Ir a hábitos</a></div>
          </section>
          <a className="board-link" href="#app-vision" aria-label="Abrir tu vision board"><Board cells={state.boards.portada} format="compu" /></a>
        </div>
      </div>
    </>
  );
}
