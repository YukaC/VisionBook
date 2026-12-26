import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ApiError, backend, type User } from './backend.ts';
import { newState, type State } from './model.ts';

export type Update = (fn: (draft: State) => void) => void;
type Store = { state: State; update: Update; user: User; say: (msg: string) => void; preview: boolean; flush: () => Promise<void> };
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

const noop = () => {};

/** Datos de muestra, de solo lectura, para dibujar pantallas reales en la portada. */
export function PreviewProvider({ state, children }: { state: State; children: ReactNode }) {
  const value = useMemo(() => ({ state, update: noop, say: noop, flush: async () => {}, preview: true, user: { name: state.profile.name, email: '' } }), [state]);
  return <Ctx value={value}>{children}</Ctx>;
}

export function StoreProvider({ user, onExpired, children }: { user: User; onExpired: () => void; children: ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const [fatal, setFatal] = useState('');
  const [toast, setToast] = useState('');
  const latest = useRef<State | null>(null);
  const version = useRef(0);
  const dirty = useRef(false);
  const timer = useRef(0);
  const running = useRef<Promise<void> | null>(null);

  const say = useCallback((m: string) => setToast(m), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const load = useCallback(async () => {
    setFatal('');
    try {
      const r = await backend.load();
      version.current = r.version;
      latest.current = r.state ?? newState(user.name);
      dirty.current = false;
      setState(latest.current);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onExpired();
      else setFatal((e as Error).message);
    }
  }, [user.name, onExpired]);
  useEffect(() => void load(), [load]);

  const flush = useCallback(async (leaving = false) => {
    clearTimeout(timer.current);
    if (running.current) await running.current;
    if (!dirty.current || !latest.current) return;
    dirty.current = false;
    running.current = (async () => {
      try {
        version.current = await backend.save(version.current, latest.current!, leaving);
      } catch (e) {
        const status = e instanceof ApiError ? e.status : 0;
        if (status === 409) {
          await load();
          say('Había cambios más nuevos de otro dispositivo, así que los cargamos.');
        } else if (status === 401) onExpired();
        else {
          dirty.current = true;
          say('Todavía no pudimos guardar. Reintentamos en unos segundos.');
          timer.current = window.setTimeout(() => void flush(), 6000);
        }
      }
    })();
    await running.current;
    running.current = null;
  }, [load, onExpired, say]);

  useEffect(() => {
    const leave = () => { if (document.visibilityState === 'hidden') void flush(true); };
    document.addEventListener('visibilitychange', leave);
    return () => {
      document.removeEventListener('visibilitychange', leave);
      void flush();
    };
  }, [flush]);

  const update = useCallback<Update>((fn) => {
    const next = structuredClone(latest.current!);
    fn(next);
    latest.current = next;
    dirty.current = true;
    setState(next);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 600);
  }, [flush]);

  const value = useMemo(() => state && { state, update, user, say, flush, preview: false }, [state, update, user, say, flush]);
  if (fatal) return <div className="fullpage"><h1>No pudimos abrir tu plan</h1><p>{fatal}</p><button className="btn" onClick={() => void load()}>Reintentar</button></div>;
  if (!value) return <div className="fullpage" role="status"><p>Abriendo tu plan…</p></div>;
  return (
    <Ctx value={value}>
      {children}
      <div className="toast" role="status" data-on={toast ? '' : undefined}>{toast}</div>
    </Ctx>
  );
}
