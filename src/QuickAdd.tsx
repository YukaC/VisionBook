import { useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { MONTHS, capital, today } from './lib/dates.ts';
import { addGoal, addHabit, addTask, type Area } from './lib/model.ts';
import { useStore } from './lib/store.tsx';
import { Dialog } from './ui.tsx';
import { AreaSelect } from './views/parts.tsx';

type Kind = 'tarea' | 'habito' | 'meta';

const KINDS: { id: Kind; label: string }[] = [
  { id: 'tarea', label: 'Tarea' },
  { id: 'habito', label: 'Hábito' },
  { id: 'meta', label: 'Meta' },
];

const DONE: Record<Kind, string> = {
  tarea: 'Listo, lo sumamos a tu día.',
  habito: 'Listo, lo sumamos a tus hábitos.',
  meta: 'Listo, lo sumamos a tus metas.',
};

/** Botón de la barra lateral en escritorio. */
export function CaptureButton({ onClick }: { onClick: () => void }) {
  const { preview } = useStore();
  if (preview) return null;
  return (
    <button className="btn small capture-btn" onClick={onClick} aria-haspopup="dialog">
      <Plus />Capturar
    </button>
  );
}

/**
 * Captura rápida (S4): FAB en móvil, tecla N en escritorio, y un diálogo con
 * Tarea / Hábito / Meta que usa las mismas altas del store que cada sección.
 */
export function QuickAdd({ open, onOpen, onClose }: { open: boolean; onOpen: () => void; onClose: () => void }) {
  const { preview, update, say } = useStore();
  const [kind, setKind] = useState<Kind>('tarea');
  const [target, setTarget] = useState(3);

  useEffect(() => {
    if (open) {
      setKind('tarea');
      setTarget(3);
    }
  }, [open]);

  useEffect(() => {
    if (preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (document.querySelector('dialog[open]')) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return;
      e.preventDefault();
      onOpen();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [preview, onOpen]);

  if (preview) return null;

  const finish = (k: Kind) => {
    say(DONE[k]);
    onClose();
  };

  const submitTask = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get('title') ?? '').trim();
    if (!title) return;
    const area = String(f.get('area') ?? '') || undefined;
    update((s) => addTask(s, { title, date: today(), time: String(f.get('time') ?? ''), area: area as Area | undefined }));
    finish('tarea');
  };

  const submitHabit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get('title') ?? '').trim();
    if (!title) return;
    update((s) => addHabit(s, { title, area: f.get('area') as Area, target }));
    finish('habito');
  };

  const submitGoal = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get('title') ?? '').trim();
    if (!title) return;
    update((s) => addGoal(s, { title, why: String(f.get('why') ?? '').trim(), area: f.get('area') as Area, month: Number(f.get('month')) }));
    finish('meta');
  };

  return (
    <>
      <button className="fab" onClick={onOpen} aria-label="Capturar" aria-haspopup="dialog"><Plus /></button>
      {open && (
        <Dialog title="Capturar" onClose={onClose}>
          <div className="segmented capture-kinds" role="group" aria-label="Qué querés capturar">
            {KINDS.map((k) => (
              <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>
            ))}
          </div>
          {kind === 'tarea' && (
            <form key="tarea" className="stack" onSubmit={submitTask}>
              <label>¿Qué hay que hacer?<input name="title" maxLength={120} placeholder="Por ejemplo, llamar a la abuela" required autoFocus /></label>
              <div className="two"><label>Horario (opcional)<input type="time" name="time" aria-label="Horario" /></label><label>Área (opcional)<AreaSelect optional /></label></div>
              <button className="btn wide">Sumar tarea</button>
            </form>
          )}
          {kind === 'habito' && (
            <form key="habito" className="stack" onSubmit={submitHabit}>
              <label>¿Qué querés sostener?<input name="title" maxLength={60} placeholder="Por ejemplo, caminar 30 minutos" required autoFocus /></label>
              <label>Área<AreaSelect /></label>
              <fieldset className="daypick"><legend>¿Cuántas veces por semana?</legend>{[1, 2, 3, 4, 5, 6, 7].map((n) => <button type="button" key={n} aria-pressed={target === n} onClick={() => setTarget(n)}>{n}</button>)}</fieldset>
              <button className="btn wide">Sumar hábito</button>
            </form>
          )}
          {kind === 'meta' && (
            <form key="meta" className="stack" onSubmit={submitGoal}>
              <label>¿Qué querés lograr?<input name="title" maxLength={90} required autoFocus /></label>
              <label>¿Por qué te importa?<textarea name="why" rows={2} maxLength={240} /></label>
              <div className="two"><label>Área<AreaSelect /></label><label>¿Para cuándo?<select name="month" defaultValue={6}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{capital(m)}</option>)}</select></label></div>
              <button className="btn wide">Guardar meta</button>
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
