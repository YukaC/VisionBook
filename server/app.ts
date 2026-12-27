import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import type { Db } from './db.ts';

const derive = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const COOKIE = 'visionbook_sesion';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_IMAGES = 60;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type User = { id: string; email: string; name: string; pass: string };
type Env = { Variables: { user: User } };

const sha = (v: string) => createHash('sha256').update(v).digest('hex');

async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(pw, salt, 64)).toString('hex')}`;
}
async function checkPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(await derive(pw, Buffer.from(salt, 'hex'), 64), Buffer.from(hash, 'hex'));
}

function sniff(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b.subarray(1, 4).toString('latin1') === 'PNG') return 'image/png';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  if (['ftypavif', 'ftypavis'].includes(b.subarray(4, 12).toString('latin1'))) return 'image/avif';
  return null;
}

type Options = { secureCookies?: boolean; maxAttempts?: number; clientIp?: (req: Request) => string | undefined };

export function createApp(db: Db, opts: Options = {}) {
  const app = new Hono<Env>();
  // Se compara contra este hash cuando el mail no existe, para que la demora no delate qué cuentas hay.
  const decoy = hashPassword(randomUUID());
  const maxAttempts = opts.maxAttempts ?? 10;

  // En la base y no en memoria: en Vercel cada instancia tiene la suya.
  const throttled = async (key: string, max: number) => {
    const now = Date.now();
    await db.query('DELETE FROM attempts WHERE until < $1', [now]);
    const [row] = await db.query<{ n: number }>(
      'INSERT INTO attempts VALUES ($1, 1, $2) ON CONFLICT (key) DO UPDATE SET n = attempts.n + 1 RETURNING n', [sha(key), now + WINDOW_MS],
    );
    return row.n > max;
  };

  const startSession = async (c: Parameters<typeof setCookie>[0], userId: string) => {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    await db.query('DELETE FROM sessions WHERE expires_at < $1', [now]);
    await db.query('INSERT INTO sessions VALUES ($1, $2, $3)', [sha(token), userId, now + SESSION_MS]);
    setCookie(c, COOKIE, token, {
      httpOnly: true, sameSite: 'Lax', secure: opts.secureCookies ?? false, path: '/', maxAge: SESSION_MS / 1000,
    });
  };

  const endSession = (c: Parameters<typeof setCookie>[0]) => {
    deleteCookie(c, COOKIE, { path: '/' });
    c.header('Clear-Site-Data', '"cache"');
  };

  const auth = createMiddleware<Env>(async (c, next) => {
    const token = getCookie(c, COOKIE);
    const [user] = token
      ? await db.query<User>('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > $2', [sha(token), Date.now()])
      : [];
    if (!user) return c.json({ error: 'Iniciá sesión para continuar.' }, 401);
    c.set('user', user);
    await next();
  });

  app.use('/api/*', async (c, next) => {
    // Las escrituras exigen un encabezado propio: otro sitio no puede mandarlo sin permiso de CORS.
    if (c.req.method !== 'GET' && c.req.header('x-visionbook') !== '1') return c.json({ error: 'Pedido inválido.' }, 403);
    await next();
    if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
    c.header('X-Content-Type-Options', 'nosniff');
  });
  app.use('/api/*', bodyLimit({ maxSize: 2 * 1024 * 1024, onError: (c) => c.json({ error: 'El archivo es demasiado grande.' }, 413) }));

  const readBody = async (c: { req: { json: () => Promise<unknown> } }) => {
    const b = await c.req.json().catch(() => null);
    return (b && typeof b === 'object' && !Array.isArray(b) ? b : {}) as Record<string, unknown>;
  };
  const text = (v: unknown) => (typeof v === 'string' ? v : '');

  app.post('/api/auth/register', async (c) => {
    const b = await readBody(c);
    const name = text(b.name).trim();
    const email = text(b.email).trim().toLowerCase();
    const password = text(b.password);
    if (!name || name.length > 60) return c.json({ error: 'Escribí tu nombre.', field: 'name' }, 400);
    if (!EMAIL.test(email) || email.length > 200) return c.json({ error: 'Revisá el mail, parece incompleto.', field: 'email' }, 400);
    if (password.length < 8 || password.length > 200) return c.json({ error: 'La contraseña necesita al menos 8 caracteres.', field: 'password' }, 400);
    const ip = opts.clientIp?.(c.req.raw);
    if (ip && (await throttled(`alta:${ip}`, 20))) return c.json({ error: 'Se crearon muchas cuentas desde esta conexión. Esperá 15 minutos.' }, 429);
    const id = randomUUID();
    const pass = await hashPassword(password);
    const added = await db.query('INSERT INTO users VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING RETURNING id', [id, email, name, pass, Date.now()]);
    if (!added.length) return c.json({ error: 'Ya hay una cuenta con ese mail. Probá iniciar sesión.', field: 'email' }, 409);
    await startSession(c, id);
    return c.json({ user: { name, email } }, 201);
  });

  app.post('/api/auth/login', async (c) => {
    const b = await readBody(c);
    const email = text(b.email).trim().toLowerCase();
    if (await throttled(`ingreso:${email}`, maxAttempts)) return c.json({ error: 'Demasiados intentos. Esperá 15 minutos y probá de nuevo.' }, 429);
    const [user] = await db.query<User>('SELECT * FROM users WHERE email = $1', [email]);
    const ok = await checkPassword(text(b.password).slice(0, 200), user?.pass ?? (await decoy));
    if (!user || !ok) return c.json({ error: 'El mail o la contraseña no coinciden.' }, 401);
    await db.query('DELETE FROM attempts WHERE key = $1', [sha(`ingreso:${email}`)]);
    await startSession(c, user.id);
    return c.json({ user: { name: user.name, email: user.email } });
  });

  app.post('/api/auth/logout', async (c) => {
    const token = getCookie(c, COOKIE);
    if (token) await db.query('DELETE FROM sessions WHERE token_hash = $1', [sha(token)]);
    endSession(c);
    return c.json({ ok: true });
  });

  app.get('/api/me', auth, (c) => c.json({ user: { name: c.var.user.name, email: c.var.user.email } }));

  app.delete('/api/me', auth, async (c) => {
    if (!(await checkPassword(text((await readBody(c)).password).slice(0, 200), c.var.user.pass)))
      return c.json({ error: 'La contraseña no coincide.' }, 403);
    await db.query('DELETE FROM users WHERE id = $1', [c.var.user.id]);
    endSession(c);
    return c.json({ ok: true });
  });

  app.get('/api/state', auth, async (c) => {
    const [row] = await db.query<{ version: number; body: string }>('SELECT version, body FROM states WHERE user_id = $1', [c.var.user.id]);
    return c.json(row ? { version: row.version, state: JSON.parse(row.body) } : { version: 0, state: null });
  });

  // `base` es la versión que tenía el cliente: si otro dispositivo guardó antes, no se pisa.
  app.put('/api/state', auth, async (c) => {
    const { base, state } = await readBody(c);
    if (typeof base !== 'number' || !state || typeof state !== 'object') return c.json({ error: 'Datos inválidos.' }, 400);
    const body = JSON.stringify(state);
    const id = c.var.user.id;
    const saved = base === 0
      ? await db.query('INSERT INTO states VALUES ($1, 1, $2) ON CONFLICT (user_id) DO NOTHING RETURNING version', [id, body])
      : await db.query('UPDATE states SET version = version + 1, body = $1 WHERE user_id = $2 AND version = $3 RETURNING version', [body, id, base]);
    if (!saved.length) return c.json({ error: 'Hay una versión más nueva.' }, 409);
    return c.json({ version: base + 1 });
  });

  app.put('/api/images/:id', auth, async (c) => {
    const id = c.req.param('id');
    if (!/^[\w-]{8,64}$/.test(id)) return c.json({ error: 'Imagen inválida.' }, 400);
    const body = Buffer.from(await c.req.arrayBuffer());
    const mime = sniff(body);
    if (!mime) return c.json({ error: 'Usá una foto JPG, PNG, WebP o AVIF.' }, 415);
    const [{ n }] = await db.query<{ n: number }>('SELECT count(*)::int AS n FROM images WHERE user_id = $1', [c.var.user.id]);
    if (n >= MAX_IMAGES) return c.json({ error: 'Llegaste al máximo de fotos. Quitá alguna para sumar otra.' }, 409);
    await db.query('INSERT INTO images VALUES ($1, $2, $3, $4) ON CONFLICT (user_id, id) DO UPDATE SET mime = excluded.mime, body = excluded.body', [c.var.user.id, id, mime, body]);
    return c.json({ ok: true }, 201);
  });

  app.get('/api/images/:id', auth, async (c) => {
    const [row] = await db.query<{ mime: string; body: Uint8Array<ArrayBuffer> }>('SELECT mime, body FROM images WHERE user_id = $1 AND id = $2', [c.var.user.id, c.req.param('id')]);
    if (!row) return c.json({ error: 'No encontramos esa foto.' }, 404);
    // Cada foto nueva estrena id, así que el navegador puede guardarla y no volver a pedirla. Se borra al cerrar sesión.
    return c.body(row.body, 200, { 'Content-Type': row.mime, 'Cache-Control': 'private, max-age=31536000, immutable' });
  });

  app.delete('/api/images/:id', auth, async (c) => {
    await db.query('DELETE FROM images WHERE user_id = $1 AND id = $2', [c.var.user.id, c.req.param('id')]);
    return c.json({ ok: true });
  });

  app.onError((e, c) => {
    console.error(e);
    return c.json({ error: 'Algo falló de nuestro lado. Probá de nuevo en un rato.' }, 500);
  });
  app.all('/api/*', (c) => c.json({ error: 'No existe.' }, 404));
  return app;
}
