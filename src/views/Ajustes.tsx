import { useState, type FormEvent } from 'react';
import { Download, LogOut } from 'lucide-react';
import { backend } from '../lib/backend.ts';
import { displayName, type Theme } from '../lib/model.ts';
import { saveFile } from '../lib/save.ts';
import { useStore } from '../lib/store.tsx';
import { Dialog } from '../ui.tsx';
import { SectionMark } from './parts.tsx';

const THEMES: [Theme, string][] = [['rosa', 'Rosa mosqueta'], ['salvia', 'Salvia'], ['noche', 'Noche de ciruela']];

export function Ajustes({ onLeave }: { onLeave: () => void }) {
  const { state, update, user, say, flush } = useStore();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  const { profile } = state;
  const field = (k: 'name' | 'nick' | 'word' | 'phrase') => ({ value: profile[k] ?? '', onChange: (e: { target: { value: string } }) => update((s) => { s.profile[k] = e.target.value; }) });
  const exportAll = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    saveFile(blob, 'visionbook-mis-datos.json').catch((e: Error) => say(e.message));
  };
  const leave = async () => {
    try {
      await flush();
      await backend.logout();
      onLeave();
    } catch (e) { say((e as Error).message); }
  };
  const remove = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    try {
      await backend.remove(String(new FormData(e.currentTarget).get('password')));
      onLeave();
    } catch (err) { setError((err as Error).message); }
  };
  return (
    <>
      <header className="view-head"><SectionMark id="ajustes" /><h1>Ajustes</h1><p>{user.email}</p></header>
      <div className="stack narrow">
        <section className="panel stack">
          <h2>Sobre vos</h2>
          <p className="soft">Te saludamos como <b>{displayName(profile)}</b>.</p>
          <label>Tu nombre<input maxLength={60} {...field('name')} /></label>
          <label>Apodo<input maxLength={24} placeholder="Como querés que te llamemos" {...field('nick')} /></label>
          <label>Tu palabra del año<input maxLength={24} placeholder="Por ejemplo, calma" {...field('word')} /></label>
          <label>Una frase para leer al empezar el día<input maxLength={120} {...field('phrase')} /></label>
        </section>
        <section className="panel"><h2>Tus colores</h2><div className="themes">{THEMES.map(([id, n]) => <button key={id} data-paleta={id} aria-pressed={profile.theme === id} onClick={() => update((s) => { s.profile.theme = id; })}><i /><i /><i /><span>{n}</span></button>)}</div></section>
        <section className="panel"><h2>Tu cuenta</h2><div className="account"><button className="btn ghost" onClick={exportAll}><Download />Descargar mis textos</button><button className="btn ghost" onClick={leave}><LogOut />Cerrar sesión</button><button className="link danger" onClick={() => setAsking(true)}>Borrar mi cuenta</button></div></section>
      </div>
      {asking && <Dialog title="¿Borrar tu cuenta?" onClose={() => setAsking(false)}><form className="stack" onSubmit={remove}><p>Se borran tus tableros, fotos, metas y diario. No se puede deshacer.</p><label>Escribí tu contraseña para confirmar<input name="password" type="password" autoComplete="current-password" required /></label>{error && <p className="form-error" role="alert">{error}</p>}<div className="dialog-actions"><button type="button" className="btn ghost" onClick={() => setAsking(false)}>Quedarme</button><button className="btn">Borrar todo</button></div></form></Dialog>}
    </>
  );
}
