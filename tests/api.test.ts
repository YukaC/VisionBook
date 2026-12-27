import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../server/app.ts';
import { openLocal } from '../server/db-local.ts';

const H = { 'content-type': 'application/json', 'x-visionbook': '1' };
const db = await openLocal();
beforeEach(() => db.query('TRUNCATE users, attempts CASCADE'));
const setup = (maxAttempts?: number) => {
  const app = createApp(db, { maxAttempts, clientIp: () => '10.0.0.1' });
  const call = (method: string, path: string, body?: unknown, cookie = '') =>
    app.request(path, { method, headers: { ...H, cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
  const register = async (email: string) => {
    const r = await call('POST', '/api/auth/register', { name: 'Ana', email, password: 'semillas27' });
    return r.headers.get('set-cookie')!.split(';')[0];
  };
  return { app, call, register };
};

describe('acceso', () => {
  it('bloquea estado y fotos sin sesión', async () => {
    const { call } = setup();
    for (const p of ['/api/me', '/api/state', '/api/images/abcdefgh']) expect((await call('GET', p)).status).toBe(401);
  });
  it('registra, valida y no duplica cuentas', async () => {
    const { call, register } = setup();
    expect((await call('POST', '/api/auth/register', { name: 'A', email: 'a@b.co', password: 'corta' })).status).toBe(400);
    const cookie = await register('a@b.co');
    expect(await (await call('GET', '/api/me', undefined, cookie)).json()).toEqual({ user: { name: 'Ana', email: 'a@b.co' } });
    expect((await call('POST', '/api/auth/register', { name: 'B', email: 'A@B.co', password: 'semillas27' })).status).toBe(409);
  });
  it('inicia y cierra sesión', async () => {
    const { call, register } = setup();
    await register('a@b.co');
    expect((await call('POST', '/api/auth/login', { email: 'a@b.co', password: 'otra-clave' })).status).toBe(401);
    const r = await call('POST', '/api/auth/login', { email: 'a@b.co', password: 'semillas27' });
    expect(r.headers.get('set-cookie')).toContain('HttpOnly');
    const cookie = r.headers.get('set-cookie')!.split(';')[0];
    await call('POST', '/api/auth/logout', {}, cookie);
    expect((await call('GET', '/api/me', undefined, cookie)).status).toBe(401);
  });
  it('frena los intentos repetidos', async () => {
    const { call } = setup(2);
    const go = async () => (await call('POST', '/api/auth/login', { email: 'x@y.co', password: 'nada' })).status;
    expect([await go(), await go(), await go()]).toEqual([401, 401, 429]);
  });
  it('limita las altas por conexión', async () => {
    const { call } = setup();
    let last = 0;
    for (let i = 0; i < 21; i++) last = (await call('POST', '/api/auth/register', { name: 'A', email: `a${i}@b.co`, password: 'semillas27' })).status;
    expect(last).toBe(429);
  });
  it('rechaza escrituras sin el encabezado propio', async () => {
    const { app } = setup();
    expect((await app.request('/api/auth/logout', { method: 'POST' })).status).toBe(403);
  });
});

describe('datos', () => {
  it('guarda por versión y aísla a cada persona', async () => {
    const { call, register } = setup();
    const a = await register('a@b.co');
    const b = await register('b@b.co');
    expect((await call('PUT', '/api/state', { base: 0, state: { x: 1 } }, a)).status).toBe(200);
    expect((await call('PUT', '/api/state', { base: 0, state: { x: 2 } }, a)).status).toBe(409);
    expect(await (await call('PUT', '/api/state', { base: 1, state: { x: 3 } }, a)).json()).toEqual({ version: 2 });
    expect(await (await call('GET', '/api/state', undefined, a)).json()).toEqual({ version: 2, state: { x: 3 } });
    expect(await (await call('GET', '/api/state', undefined, b)).json()).toEqual({ version: 0, state: null });
  });
  it('acepta solo imágenes y no las comparte', async () => {
    const { app, call, register } = setup();
    const a = await register('a@b.co');
    const b = await register('b@b.co');
    const put = (body: BodyInit) => app.request('/api/images/foto-0001', { method: 'PUT', headers: { 'x-visionbook': '1', cookie: a }, body });
    expect((await put('<script>')).status).toBe(415);
    expect((await put(new Uint8Array([0xff, 0xd8, 0xff, 0]))).status).toBe(201);
    expect((await call('GET', '/api/images/foto-0001', undefined, a)).headers.get('content-type')).toBe('image/jpeg');
    expect((await put(new TextEncoder().encode('\0\0\0 ftypavif'))).status).toBe(201);
    expect((await call('GET', '/api/images/foto-0001', undefined, a)).headers.get('content-type')).toBe('image/avif');
    expect((await call('GET', '/api/images/foto-0001', undefined, b)).status).toBe(404);
  });
  it('deja que el navegador guarde las fotos hasta cerrar sesión, y nada más', async () => {
    const { app, call, register } = setup();
    const a = await register('a@b.co');
    await app.request('/api/images/foto-0001', { method: 'PUT', headers: { 'x-visionbook': '1', cookie: a }, body: new Uint8Array([0xff, 0xd8, 0xff, 0]) });
    expect((await call('GET', '/api/images/foto-0001', undefined, a)).headers.get('cache-control')).toBe('private, max-age=31536000, immutable');
    expect((await call('GET', '/api/images/foto-0002', undefined, a)).headers.get('cache-control')).toBe('no-store');
    expect((await call('GET', '/api/state', undefined, a)).headers.get('cache-control')).toBe('no-store');
    expect((await call('POST', '/api/auth/logout', {}, a)).headers.get('clear-site-data')).toBe('"cache"');
  });
  it('borra la cuenta y sus datos solo con la contraseña', async () => {
    const { call, register } = setup();
    const a = await register('a@b.co');
    expect((await call('DELETE', '/api/me', { password: 'mal' }, a)).status).toBe(403);
    expect((await call('DELETE', '/api/me', { password: 'semillas27' }, a)).status).toBe(200);
    expect((await call('GET', '/api/me', undefined, a)).status).toBe(401);
  });
});
