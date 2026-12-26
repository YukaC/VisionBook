import pg from 'pg';

export interface Db {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
}

// Se corre al arrancar. El candado evita choques si varias instancias arrancan a la vez;
// las sentencias enviadas juntas ya forman una sola transacción.
export const SCHEMA = `
  SELECT pg_advisory_xact_lock(20270101);
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    pass TEXT NOT NULL, created_at BIGINT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
  CREATE TABLE IF NOT EXISTS states (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    version INTEGER NOT NULL, body TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS images (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL,
    mime TEXT NOT NULL, body BYTEA NOT NULL, PRIMARY KEY (user_id, id)
  );
  CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, n INTEGER NOT NULL, until BIGINT NOT NULL);
`;

export function openPostgres(url: string): Db {
  const pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
  // Sin este manejador, un corte de una conexión en reposo tira abajo el proceso.
  pool.on('error', (e) => console.error('Conexión a la base:', e.message));
  let ready: Promise<unknown> | null = null;
  return {
    async query<T>(sql: string, params?: unknown[]) {
      ready ??= pool.query(SCHEMA).catch((e) => {
        ready = null;
        throw e;
      });
      await ready;
      return (await pool.query(sql, params)).rows as T[];
    },
  };
}
