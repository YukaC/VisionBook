import type { State } from './model.ts';

export type User = { name: string; email: string };
export class ApiError extends Error {
  status: number;
  field?: string;
  constructor(message: string, status: number, field?: string) {
    super(message);
    this.status = status;
    this.field = field;
  }
}
export interface Backend {
  demo: boolean;
  me(): Promise<User | null>;
  register(b: { name: string; email: string; password: string }): Promise<User>;
  login(b: { email: string; password: string }): Promise<User>;
  logout(): Promise<void>;
  remove(password: string): Promise<void>;
  load(): Promise<{ version: number; state: State | null }>;
  save(base: number, state: State, leaving?: boolean): Promise<number>;
  putPhoto(id: string, blob: Blob): Promise<void>;
  photoUrl(id: string): Promise<string>;
  dropPhoto(id: string): Promise<void>;
}

async function api<T>(method: string, path: string, body?: unknown, keepalive = false): Promise<T> {
  const raw = body instanceof Blob;
  const res = await fetch(`/api${path}`, {
    method, keepalive,
    headers: { 'x-visionbook': '1', ...(body && !raw ? { 'content-type': 'application/json' } : {}) },
    body: raw ? body : body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new ApiError('No hay conexión con el servidor. Revisá internet y probá de nuevo.', 0);
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? 'Algo falló de nuestro lado. Probá de nuevo.', res.status, data.field);
  return data;
}

const server: Backend = {
  demo: false,
  me: () => api<{ user: User }>('GET', '/me').then((r) => r.user, (e: ApiError) => {
    if (e.status === 401) return null;
    throw e;
  }),
  register: (b) => api<{ user: User }>('POST', '/auth/register', b).then((r) => r.user),
  login: (b) => api<{ user: User }>('POST', '/auth/login', b).then((r) => r.user),
  logout: () => api('POST', '/auth/logout', {}),
  remove: (password) => api('DELETE', '/me', { password }),
  load: () => api('GET', '/state'),
  save: (base, state, leaving) => api<{ version: number }>('PUT', '/state', { base, state }, leaving).then((r) => r.version),
  putPhoto: (id, blob) => api('PUT', `/images/${id}`, blob),
  photoUrl: async (id) => `/api/images/${id}`,
  dropPhoto: (id) => api('DELETE', `/images/${id}`),
};

/** Variante sin servidor para la demo: todo queda en este navegador (o en memoria si no deja guardar). */
function browser(): Backend {
  type Account = User & { salt: string; hash: string; state: State | null; version: number; photos: Record<string, string> };
  let mem: { current: string | null; accounts: Record<string, Account> } = { current: null, accounts: {} };
  try {
    mem = JSON.parse(localStorage.getItem('visionbook-demo') ?? localStorage.getItem('almacigo-demo') ?? '') ?? mem;
  } catch { /* sin datos previos o sin permiso */ }
  const persist = () => {
    try {
      localStorage.setItem('visionbook-demo', JSON.stringify(mem));
    } catch { /* sigue en memoria */ }
  };
  const digest = async (salt: string, pw: string) => {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 200_000, salt: new TextEncoder().encode(salt) }, key, 256);
    return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
  };
  const own = () => {
    const a = mem.current && mem.accounts[mem.current];
    if (!a) throw new ApiError('Iniciá sesión para continuar.', 401);
    return a;
  };
  const pub = (a: Account): User => ({ name: a.name, email: a.email });
  return {
    demo: true,
    me: async () => (mem.current && mem.accounts[mem.current] ? pub(own()) : null),
    async register({ name, email, password }) {
      email = email.trim().toLowerCase();
      if (!name.trim()) throw new ApiError('Escribí tu nombre.', 400, 'name');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError('Revisá el mail, parece incompleto.', 400, 'email');
      if (password.length < 8) throw new ApiError('La contraseña necesita al menos 8 caracteres.', 400, 'password');
      if (mem.accounts[email]) throw new ApiError('Ya hay una cuenta con ese mail. Probá iniciar sesión.', 409, 'email');
      const salt = crypto.randomUUID();
      mem.accounts[email] = { name: name.trim(), email, salt, hash: await digest(salt, password), state: null, version: 0, photos: {} };
      mem.current = email;
      persist();
      return pub(own());
    },
    async login({ email, password }) {
      const a = mem.accounts[email.trim().toLowerCase()];
      if (!a || (await digest(a.salt, password)) !== a.hash) throw new ApiError('El mail o la contraseña no coinciden.', 401);
      mem.current = a.email;
      persist();
      return pub(a);
    },
    async logout() { mem.current = null; persist(); },
    async remove(password) {
      const a = own();
      if ((await digest(a.salt, password)) !== a.hash) throw new ApiError('La contraseña no coincide.', 403);
      delete mem.accounts[a.email];
      mem.current = null;
      persist();
    },
    load: async () => ({ version: own().version, state: structuredClone(own().state) }),
    async save(_base, state) { const a = own(); a.state = structuredClone(state); a.version++; persist(); return a.version; },
    async putPhoto(id, blob) {
      const a = own();
      a.photos[id] = await new Promise<string>((ok, fail) => {
        const r = new FileReader();
        r.onload = () => ok(r.result as string);
        r.onerror = () => fail(new ApiError('No pudimos leer la foto.', 0));
        r.readAsDataURL(blob);
      });
      persist();
    },
    photoUrl: async (id) => own().photos[id] ?? '',
    async dropPhoto(id) { delete own().photos[id]; persist(); },
  };
}

export const backend: Backend = import.meta.env.MODE === 'demo' ? browser() : server;
