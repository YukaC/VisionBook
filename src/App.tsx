import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Auth } from './Auth.tsx';
import { Landing } from './Landing.tsx';
import { backend, type User } from './lib/backend.ts';
import { DEFAULT_ROUTE, resolveView } from './lib/nav.ts';
import { StoreProvider } from './lib/store.tsx';
import { targetYear } from './lib/year.ts';
import { Shell } from './Shell.tsx';

const subscribe = (f: () => void) => {
  addEventListener('hashchange', f);
  return () => removeEventListener('hashchange', f);
};
export const go = (path: string) => { location.hash = path; };

export function App() {
  const path = useSyncExternalStore(subscribe, () => location.hash.slice(1));
  // undefined: todavía no sabemos si hay sesión.
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [failed, setFailed] = useState('');
  const view = path.startsWith('app-') ? path.slice(4) : '';
  const route = resolveView(view) ?? DEFAULT_ROUTE;
  const head = path.startsWith('app-') ? 'app' : path;

  const check = useCallback(() => {
    setFailed('');
    backend.me().then(setUser, (e: Error) => { setFailed(e.message); });
  }, []);
  useEffect(check, [check]);
  useEffect(() => { window.scrollTo(0, 0); }, [head]);
  useEffect(() => { document.title = `VisionBook · Tu ${targetYear()} en un solo lugar`; }, []);
  const expired = useCallback(() => setUser(null), []);

  const wantsApp = head === 'app';
  const wantsAuth = head === 'ingresar' || head === 'crear-cuenta';
  if (wantsApp || wantsAuth) {
    if (failed) return <div className="fullpage"><h1>No pudimos conectarnos</h1><p>{failed}</p><button className="btn" onClick={check}>Reintentar</button></div>;
    if (user === undefined) return <div className="fullpage" role="status"><p>Un segundo…</p></div>;
    if (!user) return <Auth mode={head === 'crear-cuenta' ? 'crear' : 'ingresar'} gated={wantsApp} onUser={(u) => { setUser(u); if (!wantsApp) go('app'); }} />;
    return (
      <StoreProvider key={user.email} user={user} onExpired={expired}>
        <Shell view={route.view} mode={route.mode} onLeave={() => { setUser(null); go('portada'); }} />
      </StoreProvider>
    );
  }
  return <Landing user={user ?? null} />;
}
