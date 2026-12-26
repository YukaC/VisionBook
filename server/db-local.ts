import { mkdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { SCHEMA, type Db } from './db.ts';

/** Postgres embebido para desarrollo y pruebas: no hay que instalar nada. Sin carpeta, vive en memoria. */
export async function openLocal(dir?: string): Promise<Db> {
  if (dir) mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir);
  await db.exec(SCHEMA);
  return { query: async <T>(sql: string, params?: unknown[]) => (await db.query<T>(sql, params)).rows };
}
