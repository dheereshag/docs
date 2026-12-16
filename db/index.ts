import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { studioRelations } from "./schema";

const DEFAULT_STUDIO_DB_PATH = path.resolve(process.cwd(), "data/studio.db");

export type StudioDbClient = BetterSQLite3Database<typeof studioRelations>;
export type StudioDbOrTx =
  | StudioDbClient
  | Parameters<Parameters<StudioDbClient["transaction"]>[0]>[0];

declare global {
  var __studioSqlite: Database.Database | undefined;
  var __studioDb: StudioDbClient | undefined;
  var __studioRelations: typeof studioRelations | undefined;
}

export function resolveStudioDatabasePath(): string {
  const envUrl = (process.env.STUDIO_DATABASE_URL ?? process.env.DATABASE_URL)?.replace(
    /^file:/,
    "",
  );
  return envUrl
    ? path.resolve(/*turbopackIgnore: true*/ process.cwd(), envUrl)
    : DEFAULT_STUDIO_DB_PATH;
}

function openStudioSqlite(dbPath: string = resolveStudioDatabasePath()): Database.Database {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const sqlite = new Database(dbPath);
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("busy_timeout = 5000");
  sqlite.pragma("synchronous = NORMAL");
  return sqlite;
}

export function createStudioDatabase(dbPath: string = resolveStudioDatabasePath()): {
  sqlite: Database.Database;
  db: StudioDbClient;
} {
  const sqlite = openStudioSqlite(dbPath);
  const db = drizzle({ client: sqlite, relations: studioRelations });
  return { sqlite, db };
}

export function getStudioDb(): StudioDbClient {
  if (!globalThis.__studioSqlite) {
    globalThis.__studioSqlite = openStudioSqlite();
  }
  // Rebind Drizzle when schema/relations hot-reload during `next dev` while keeping the SQLite handle.
  if (!globalThis.__studioDb || globalThis.__studioRelations !== studioRelations) {
    globalThis.__studioRelations = studioRelations;
    globalThis.__studioDb = drizzle({
      client: globalThis.__studioSqlite,
      relations: studioRelations,
    });
  }
  return globalThis.__studioDb;
}
