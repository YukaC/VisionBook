import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { secureHeaders } from 'hono/secure-headers';
import { createApp } from './app.ts';
import { openDb } from './db.ts';

const port = Number(process.env.PORT ?? 8787);
const app = createApp(openDb(process.env.DB_PATH ?? 'data/visionbook.db'), {
  // En producción la cookie viaja solo por HTTPS. COOKIE_INSECURE=1 sirve para probar el build en http://localhost.
  secureCookies: process.env.NODE_ENV === 'production' && process.env.COOKIE_INSECURE !== '1',
});
app.use('*', secureHeaders());
app.use('*', serveStatic({ root: './dist' }));
serve({ fetch: app.fetch, port }, () => console.log(`VisionBook en http://localhost:${port}`));
