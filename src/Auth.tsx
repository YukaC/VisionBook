import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { ApiError, backend, type User } from './lib/backend.ts';
import { newState } from './lib/model.ts';
import { rememberNick } from './lib/store.tsx';
import { Board, Logo } from './ui.tsx';

const cells = newState('').boards.portada;

export function Auth({ mode: initial, gated, onUser }: { mode: 'crear' | 'ingresar'; gated: boolean; onUser: (u: User) => void }) {
  const [local, setLocal] = useState(initial);
  const mode = gated ? local : initial;
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const creating = mode === 'crear';

  const swap = () => {
    setError(null);
    if (gated) setLocal(creating ? 'ingresar' : 'crear');
    else location.hash = creating ? 'ingresar' : 'crear-cuenta';
  };
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? '');
    setBusy(true);
    setError(null);
    try {
      if (creating) {
        const u = await backend.register({ name: v('name'), email: v('email'), password: v('password') });
        rememberNick(u.email, v('nick'));
        onUser(u);
      } else {
        onUser(await backend.login({ email: v('email'), password: v('password') }));
      }
    } catch (err) {
      setError({ message: (err as Error).message, field: err instanceof ApiError ? err.field : undefined });
      setBusy(false);
    }
  }
  const bad = (field: string) => (error?.field === field ? { 'aria-invalid': true, 'aria-describedby': 'auth-error' } : {});

  return (
    <div className="auth">
      <main className="auth-main">
        <a className="back" href="#portada"><ArrowLeft />Volver</a>
        <div className="auth-box">
          <Logo />
          <h1>{creating ? 'Creá tu cuenta' : gated ? 'Ingresá para ver tu plan' : 'Qué bueno verte de nuevo'}</h1>
          <p className="soft">{creating ? 'Es gratis. Con tu cuenta seguís desde el celu o la compu.' : 'Tu tablero, tus metas y tu diario están detrás de tu cuenta.'}</p>
          <form onSubmit={submit} noValidate key={mode}>
            {creating && <label>Tu nombre<input name="name" autoComplete="given-name" maxLength={60} required {...bad('name')} /></label>}
            {creating && <label>Apodo (opcional)<input name="nick" autoComplete="nickname" maxLength={24} /><small>Si querés que te llamemos distinto que tu nombre.</small></label>}
            <label>Mail<input name="email" type="email" autoComplete="email" inputMode="email" required {...bad('email')} /></label>
            <label>Contraseña
              <span className="with-btn">
                <input name="password" type={show ? 'text' : 'password'} autoComplete={creating ? 'new-password' : 'current-password'} maxLength={200} required {...bad('password')} />
                <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{show ? <EyeOff /> : <Eye />}</button>
              </span>
              {creating && <small>Al menos 8 caracteres.</small>}
            </label>
            {error && <p className="form-error" id="auth-error" role="alert">{error.message}</p>}
            <button className="btn wide" disabled={busy}>{busy ? 'Un segundo…' : creating ? 'Crear mi cuenta' : 'Ingresar'}</button>
          </form>
          <p className="swap">{creating ? '¿Ya tenés cuenta?' : '¿Todavía no tenés cuenta?'} <button className="link" onClick={swap}>{creating ? 'Ingresá' : 'Creala gratis'}</button></p>
          {backend.demo && <p className="demo-note">Esto es una demo: la cuenta se guarda solo en este navegador. Usá una contraseña inventada.</p>}
        </div>
      </main>
      <aside className="auth-side" aria-hidden="true"><Board cells={cells} format="a4" /></aside>
    </div>
  );
}
