import { createApp } from '../server/app.ts';
import { openPostgres } from '../server/db.ts';

// Función de Vercel: vercel.json manda acá todo /api/*. DATABASE_URL la agrega la integración de Postgres.
const url = process.env.DATABASE_URL;
const app = url
  ? createApp(openPostgres(url), {
      secureCookies: true,
      // Vercel pisa este encabezado con la IP real, así que no se puede falsificar.
      clientIp: (req) => req.headers.get('x-real-ip') ?? undefined,
    })
  : null;

export default {
  fetch: (req: Request) =>
    app
      ? app.fetch(req)
      : Response.json({ error: 'Las cuentas todavía no están habilitadas: falta conectar la base de datos.' }, { status: 503 }),
};
