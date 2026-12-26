import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Droplet, Leaf, ListChecks, Minus, Pause, Play, Plus, RotateCcw, Smile, Sprout, Target, Timer } from 'lucide-react';
import { longDate, today } from '../lib/dates.ts';
import { displayName, goalProgress, habitProgress, routinesOn, tasksOn } from '../lib/model.ts';
import type { HoyMode } from '../lib/nav.ts';
import { POMODORO_MODES, durationOf, formatClock, nextMode, type PomodoroMode } from '../lib/pomodoro.ts';
import { pop } from '../lib/presence.tsx';
import { useStore } from '../lib/store.tsx';
import { AreaTag, Bar, Board, Plant } from '../ui.tsx';
import { AddTask, PanelChip, RoutineRow, SectionMark, TaskRow, WeekStrip } from './parts.tsx';
import { WeekBoard } from './SemanaBoard.tsx';

// Vive fuera del componente para que el pomodoro siga aunque cambies de sección.
const pomo = { mode: 'focus' as PomodoroMode, left: durationOf('focus'), endsAt: 0, done: 0, day: today() };

const POMO_LABEL: Record<PomodoroMode, string> = { focus: 'Foco', short: 'Descanso corto', long: 'Descanso largo' };

/** Cuántos de los 4 puntos del ciclo están llenos: focos completados hoy. */
function cycleFilled() {
  if (pomo.done === 0) return 0;
  const rest = pomo.done % 4;
  return rest === 0 ? (pomo.mode === 'long' ? 4 : 0) : rest;
}

function Pomodoro() {
  const { say, preview } = useStore();
  const [, tick] = useState(0);
  const redraw = () => tick((n) => n + 1);
  // El conteo de focos completados es del día de hoy.
  const day = today();
  if (pomo.day !== day) { pomo.day = day; pomo.done = 0; }
  const running = !preview && pomo.endsAt > 0;
  const left = running ? Math.max(0, Math.ceil((pomo.endsAt - Date.now()) / 1000)) : pomo.left;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      if (Date.now() >= pomo.endsAt) {
        if (pomo.mode === 'focus') {
          pomo.done += 1;
          const next = nextMode('focus', pomo.done);
          pomo.mode = next;
          pomo.left = durationOf(next);
          pomo.endsAt = 0;
          say(next === 'long' ? 'Terminó el foco. Descansá 15 minutos.' : 'Terminó el foco. Descansá 5 minutos.');
        } else {
          pomo.mode = 'focus';
          pomo.left = durationOf('focus');
          pomo.endsAt = 0;
          say('Se terminó el descanso. A seguir con el foco.');
        }
      }
      redraw();
    }, 500);
    return () => clearInterval(t);
  }, [running, say]);
  const setMode = (m: PomodoroMode) => { if (preview) return; pomo.mode = m; pomo.left = durationOf(m); pomo.endsAt = 0; redraw(); };
  const reset = () => { if (preview) return; pomo.left = durationOf(pomo.mode); pomo.endsAt = 0; redraw(); };
  const toggle = () => {
    if (preview) return;
    if (running) { pomo.left = left; pomo.endsAt = 0; } else pomo.endsAt = Date.now() + pomo.left * 1000;
    redraw();
  };
  const filled = cycleFilled();
  return (
    <section className="panel focus">
      <div className="panel-head">
        <h2><PanelChip icon={Timer} />Pomodoro</h2>
        <span className="pomo-cycle" role="img" aria-label={`${pomo.done} de 4 focos completados hoy`}>
          {[0, 1, 2, 3].map((i) => <i key={i} data-on={i < filled ? '' : undefined} />)}
        </span>
      </div>
      <div className="segmented pomo-modes" role="group" aria-label="Modo del pomodoro">
        {POMODORO_MODES.map((m) => <button key={m} aria-pressed={pomo.mode === m} onClick={() => setMode(m)}>{POMO_LABEL[m]} <small>{durationOf(m) / 60}</small></button>)}
      </div>
      <p className="time" role="timer" aria-label={`${POMO_LABEL[pomo.mode]}: ${formatClock(left)}`}>{formatClock(left)}</p>
      <i className="focus-bar" style={{ transform: `scaleX(${1 - left / durationOf(pomo.mode)})` }} />
      <div className="focus-tools">
        <button className="btn small" onClick={toggle}>{running ? <Pause /> : <Play />}{running ? 'Pausar' : 'Arrancar'}</button>
        <button className="icon-btn" onClick={reset} aria-label="Reiniciar"><RotateCcw /></button>
      </div>
    </section>
  );
}

const MOODS = ['Mal', 'Flojo', 'Tranqui', 'Bien', 'Genial'];
const mouths = ['M9 21q7-7 14 0', 'M10 20q6-3 12 0', 'M10 19h12', 'M10 18q6 5 12 0', 'M9 17q7 10 14 0Z'];

export function Hoy({ mode = 'dia' }: { mode?: HoyMode }) {
  const { state, update } = useStore();
  const [date, setDate] = useState(today);
  const [tab, setTab] = useState<HoyMode>(mode);
  const [weekAnchor, setWeekAnchor] = useState(today);
  const drops = useRef<HTMLDivElement>(null);
  useEffect(() => { setTab(mode); }, [mode]);
  const now = today();
  const hour = new Date().getHours();
  const hi = hour < 6 || hour >= 20 ? 'Buenas noches' : hour < 13 ? 'Buen día' : 'Buenas tardes';
  const tasks = tasksOn(state, date);
  const routines = routinesOn(state, date);
  const day = state.days[date] ?? {};
  const water = day.water ?? 0;
  const patch = (p: object) => update((s) => { s.days[date] = { ...s.days[date], ...p }; });
  const week = habitProgress(state.habits, date);
  const pct = Math.round(week.ratio * 100);
  const next = state.goals.filter((g) => goalProgress(g) < 1).slice(0, 2);
  const { profile } = state;
  // El tablero de la semana abre en la semana del día elegido; el pager manda.
  const switchTab = (nextTab: HoyMode) => { if (nextTab === 'semana') setWeekAnchor(date); setTab(nextTab); };
  const pickDay = (d: string) => { setDate(d); setTab('dia'); };
  const start = [
    { ok: !!profile.word, text: 'Elegí tu palabra del año', to: 'ajustes' },
    { ok: Object.values(state.boards).flat().some((c) => c.kind === 'photo'), text: 'Poné tu primera foto en el tablero', to: 'vision' },
    { ok: state.goals.length > 0, text: 'Escribí una meta', to: 'metas' },
    { ok: state.habits.length > 0, text: 'Sumá un hábito', to: 'habitos' },
  ];
  const fresh = start.filter((x) => x.ok).length < 2;
  return (
    <>
      {/* En escritorio el encabezado y la tira comparten una sola fila (S21). */}
      <div className="hoy-top">
        <header className="view-head row-head">
          <div>
            <SectionMark id="hoy" extra={<span className="eyebrow-date">{longDate(date)}</span>} />
            <h1>{hi}, <em className="hl">{displayName(profile)}</em></h1>
            {(profile.word || profile.phrase) && <p className="phrase">{profile.word && <b>{profile.word}</b>}{profile.phrase}</p>}
          </div>
          {date !== now && <button className="btn ghost small" onClick={() => setDate(now)}>Volver a hoy</button>}
        </header>
        <div className="hoy-bar" data-tab={tab}>
          {tab === 'dia' && <WeekStrip date={date} onPick={setDate} />}
          <div className="segmented" role="group" aria-label="Vista de Hoy">
            <button aria-pressed={tab === 'dia'} onClick={() => switchTab('dia')}>Día</button>
            <button aria-pressed={tab === 'semana'} onClick={() => switchTab('semana')}>Semana</button>
          </div>
        </div>
      </div>
      {tab === 'semana' ? <WeekBoard date={weekAnchor} onDate={setWeekAnchor} onPickDay={pickDay} /> : (
        <>
          <div className="quick-row">
            <section className="panel">
              <h2><PanelChip icon={Smile} />¿Cómo venís?</h2>
              <div className="moods">{MOODS.map((m, i) => <button key={m} aria-pressed={day.mood === i + 1} onClick={(e) => { const on = day.mood !== i + 1; pop(e.currentTarget.querySelector('svg'), on ? 1.12 : 1); patch({ mood: on ? i + 1 : undefined }); }}><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" /><path d="M11 11v3M21 11v3" /><path d={mouths[i]} /></svg>{m}</button>)}</div>
            </section>
            <section className="panel">
              <div className="panel-head"><h2><PanelChip icon={Droplet} />Agua</h2><span>{water} de 8 vasos</span></div>
              <div className="water">
                <button className="icon-btn" aria-label="Un vaso menos" disabled={!water} onClick={() => { const next = water - 1; patch({ water: next }); pop(drops.current?.querySelectorAll('svg')[next] ?? null, 1); }}><Minus /></button>
                <div aria-hidden="true" ref={drops}>{Array.from({ length: 8 }, (_, i) => <Droplet key={i} data-on={i < water ? '' : undefined} />)}</div>
                <button className="icon-btn" aria-label="Un vaso más" disabled={water >= 12} onClick={() => { const next = water + 1; patch({ water: next }); pop(drops.current?.querySelectorAll('svg')[next - 1] ?? null, 1.1); }}><Plus /></button>
              </div>
            </section>
          </div>
          {/* Las piezas van sueltas dentro de `.cols`: en escritorio es un
              multicolumna que reparte solo (equilibra las dos columnas) y en
              pantallas bajas admite tres columnas sin tocar el marcado. */}
          <div className="cols">
            {fresh && (
              <section className="panel tint">
                <h2><PanelChip icon={Sprout} />Para empezar</h2>
                <ul className="start">{start.map((x) => <li key={x.to} data-ok={x.ok ? '' : undefined}><a href={`#app-${x.to}`}><i>{x.ok && <Check />}</i>{x.text}<ArrowRight /></a></li>)}</ul>
              </section>
            )}
            <section className="panel">
              <h2><PanelChip icon={ListChecks} />Mi plan</h2>
              {tasks.length + routines.length > 0
                ? <ul className="rows">{tasks.map((t) => <TaskRow key={t.id} task={t} />)}{routines.map((r) => <RoutineRow key={r.id} routine={r} date={date} />)}</ul>
                : <p className="empty">Todavía no hay nada para este día.</p>}
              <AddTask date={date} full />
            </section>
            <section className="panel grow-card">
              <Plant value={week.ratio} label={`Tu semana va por el ${pct}%`} />
              <div>
                <h2><PanelChip icon={Leaf} />{week.target === 0 ? 'Tu semana está por brotar' : pct >= 100 ? '¡Floreció!' : `${pct}% de tu semana`}</h2>
                <p>Cada hábito que marcás hace crecer la planta.</p>
                {week.target > 0 && <p>{week.done} de {week.target} marcas de hábitos.</p>}
                <a href="#app-habitos">Ir a hábitos</a>
              </div>
            </section>
            <Pomodoro />
            <a className="board-link" href="#app-vision" aria-label="Abrir tu vision board"><Board cells={state.boards.portada} format="compu" /></a>
            {next.length > 0 && (
              <section className="panel">
                <div className="panel-head"><h2><PanelChip icon={Target} />Próximo paso de tus metas</h2><a href="#app-metas">Ver todas</a></div>
                {next.map((g) => <div className="mini-goal" key={g.id}><div><b>{g.title}</b><AreaTag area={g.area} /></div><Bar value={goalProgress(g)} area={g.area} label={`Avance de ${g.title}`} /></div>)}
              </section>
            )}
          </div>
        </>
      )}
    </>
  );
}
