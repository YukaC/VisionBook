import { addDays, weekday, weekOf } from './dates.ts';
import { targetYear } from './year.ts';

export const AREAS = {
  oficio: { name: 'Trabajo y proyectos', short: 'Trabajo' },
  cuerpo: { name: 'Cuerpo y descanso', short: 'Cuerpo' },
  vinculos: { name: 'Gente querida', short: 'Gente' },
  casa: { name: 'Casa y orden', short: 'Casa' },
  disfrute: { name: 'Disfrute y curiosidad', short: 'Disfrute' },
} as const;
export type Area = keyof typeof AREAS;
export const AREA_IDS = Object.keys(AREAS) as Area[];
export type BoardId = 'portada' | Area;
export const BOARD_IDS: BoardId[] = ['portada', ...AREA_IDS];

export type Tone = 'rosa' | 'frambuesa' | 'manteca' | 'hoja' | 'ciruela';
export type Cell =
  | { kind: 'art'; art: string }
  | { kind: 'photo'; id: string; x: number; y: number }
  | { kind: 'text'; text: string; tone: Tone };

export type Task = { id: string; date: string; title: string; time?: string; area?: Area; done: boolean; goalId?: string; stepId?: string };
export type Routine = { id: string; title: string; days: number[]; done: string[] };
export type Goal = { id: string; title: string; why: string; area: Area; month: number; steps: { id: string; title: string; done: boolean }[] };
export type Habit = { id: string; title: string; area: Area; target: number; marks: string[] };
export type Day = { mood?: number; water?: number; thanks?: string; best?: string; release?: string };
export type Theme = 'rosa' | 'salvia' | 'noche';
export type State = {
  v: 1;
  /** `nick` es opcional: los estados guardados antes de T9 no lo traen y se leen como ''. */
  profile: { name: string; nick?: string; word: string; phrase: string; theme: Theme };
  boards: Record<BoardId, Cell[]>;
  tasks: Task[];
  routines: Routine[];
  goals: Goal[];
  habits: Habit[];
  days: Record<string, Day>;
  months: Record<string, { kept?: string; learned?: string; next?: string }>;
  letter: { text: string; sealed: boolean };
};

export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, '0')).join('');

const art = (name: string): Cell => ({ kind: 'art', art: name });
const text = (t: string, tone: Tone): Cell => ({ kind: 'text', text: t, tone });

/** Cómo se saluda y se muestra a la persona: el apodo si está, si no el nombre. */
export const displayName = (profile: { name: string; nick?: string }): string =>
  (profile.nick ?? '').trim() || profile.name;

export function newState(name: string, nick = ''): State {
  // El año de la portada sale de `targetYear()` solo al crear el estado: los
  // tableros que ya estaban guardados conservan su texto tal cual se guardó.
  return {
    v: 1,
    profile: { name, nick: nick.slice(0, 24), word: '', phrase: '', theme: 'rosa' },
    boards: {
      portada: [art('ventana'), art('taza'), art('mar'), text(`${targetYear()}, con raíz`, 'frambuesa'), art('brote'), art('cuaderno'), art('flores'), art('bici')],
      oficio: [art('lampara'), art('cuaderno'), art('montana'), text('Un paso por vez', 'ciruela'), art('frasco'), art('libros'), art('brote'), art('taza')],
      cuerpo: [art('montana'), art('bici'), art('mar'), text('Dormir también suma', 'hoja'), art('taza'), art('brote'), art('ventana'), art('flores')],
      vinculos: [art('flores'), art('tazas'), art('mar'), text('Llamar más seguido', 'rosa'), art('casa'), art('disco'), art('valija'), art('taza')],
      casa: [art('ventana'), art('brote'), art('casa'), text('Menos cosas, más lugar', 'manteca'), art('lampara'), art('libros'), art('flores'), art('taza')],
      disfrute: [art('disco'), art('valija'), art('mar'), text('Decir que sí', 'frambuesa'), art('libros'), art('tazas'), art('bici'), art('montana')],
    },
    tasks: [], routines: [], goals: [], habits: [], days: {}, months: {},
    letter: { text: '', sealed: false },
  };
}

/** Marca una tarea y, si nació de una meta, también el paso. */
export function toggleTask(s: State, id: string) {
  const t = s.tasks.find((x) => x.id === id);
  if (!t) return;
  t.done = !t.done;
  const step = s.goals.find((g) => g.id === t.goalId)?.steps.find((x) => x.id === t.stepId);
  if (step) step.done = t.done;
}
export function toggleStep(s: State, goalId: string, stepId: string) {
  const step = s.goals.find((g) => g.id === goalId)?.steps.find((x) => x.id === stepId);
  if (!step) return;
  step.done = !step.done;
  for (const t of s.tasks) if (t.stepId === stepId) t.done = step.done;
}
export function sendStep(s: State, goal: Goal, stepId: string, date: string) {
  const step = goal.steps.find((x) => x.id === stepId);
  if (!step) return;
  const open = s.tasks.find((t) => t.stepId === stepId && !t.done);
  if (open) open.date = date;
  else s.tasks.push({ id: uid(), date, title: step.title, area: goal.area, done: step.done, goalId: goal.id, stepId });
}
/** Altas compartidas por los formularios de cada sección y la captura rápida. */
export function addTask(s: State, t: { title: string; date: string; time?: string; area?: Area }) {
  s.tasks.push({ id: uid(), date: t.date, title: t.title, done: false, time: t.time || undefined, area: t.area });
}
export function addHabit(s: State, h: { title: string; area: Area; target: number }) {
  s.habits.push({ id: uid(), title: h.title, area: h.area, target: h.target, marks: [] });
}
export function addGoal(s: State, g: { title: string; why: string; area: Area; month: number }) {
  s.goals.unshift({ id: uid(), title: g.title, why: g.why, area: g.area, month: g.month, steps: [] });
}

export const toggleIn = <T,>(list: T[], v: T) => {
  const i = list.indexOf(v);
  if (i < 0) list.push(v);
  else list.splice(i, 1);
};

export const tasksOn = (s: State, date: string) =>
  s.tasks.filter((t) => t.date === date).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'));
export const routinesOn = (s: State, date: string) => s.routines.filter((r) => r.days.includes(weekday(date)));
export const goalProgress = (g: Goal) => (g.steps.length ? g.steps.filter((x) => x.done).length / g.steps.length : 0);

/** Avance semanal: cada hábito aporta hasta su objetivo, así marcar de más no tapa a los demás. */
export function habitProgress(habits: Habit[], date: string) {
  const week = weekOf(date);
  let done = 0;
  let target = 0;
  for (const h of habits) {
    target += h.target;
    done += Math.min(h.target, h.marks.filter((m) => week.includes(m)).length);
  }
  return { done, target, ratio: target ? done / target : 0 };
}

/** Datos de muestra para las vistas previas de la portada. */
export function sampleState(date: string): State {
  const s = newState('Juli');
  const w = weekOf(date);
  s.profile.word = 'Raíz';
  s.profile.phrase = 'Regar un poco todos los días.';
  s.goals = [
    { id: 'g1', title: 'Rendir los tres finales', why: 'Quiero llegar a julio sin materias colgadas.', area: 'oficio', month: 7, steps: [
      { id: 's1', title: 'Armar el cronograma', done: true }, { id: 's2', title: 'Resumir la unidad 1', done: true }, { id: 's3', title: 'Hacer un parcial viejo', done: false }] },
    { id: 'g2', title: 'Acampar en la cordillera', why: 'Una semana sin pantallas.', area: 'disfrute', month: 11, steps: [
      { id: 's4', title: 'Elegir el lugar', done: true }, { id: 's5', title: 'Conseguir carpa prestada', done: false }] },
  ];
  s.tasks = [
    { id: 't1', date, title: 'Regar las plantas', time: '08:30', area: 'casa', done: true },
    { id: 't2', date, title: 'Resumir la unidad 1', time: '10:00', area: 'oficio', done: true, goalId: 'g1', stepId: 's2' },
    { id: 't3', date, title: 'Almuerzo con la abuela', time: '13:00', area: 'vinculos', done: false },
    { id: 't4', date, title: 'Pileta', time: '18:30', area: 'cuerpo', done: false },
  ];
  s.routines = [{ id: 'r1', title: 'Lavar la ropa', days: [weekday(date), (weekday(date) + 3) % 7], done: [] }];
  s.habits = [
    { id: 'h1', title: 'Caminar 30 minutos', area: 'cuerpo', target: 4, marks: [w[0], w[1], w[3]] },
    { id: 'h2', title: 'Leer antes de dormir', area: 'disfrute', target: 5, marks: [w[0], w[1], w[2], w[4]] },
    { id: 'h3', title: 'Ordenar 10 minutos', area: 'casa', target: 3, marks: [w[1], w[2]] },
  ];
  s.days[date] = { mood: 4, water: 5, thanks: 'El mate en el patio, el mensaje de Lu y que refrescó.', best: 'Terminé el resumen antes de lo que pensaba.', release: '' };
  s.days[addDays(date, -1)] = { mood: 3, water: 6 };
  return s;
}
