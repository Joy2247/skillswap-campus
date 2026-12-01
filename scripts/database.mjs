import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const schemaPath = new URL('../drizzle/0000_initial.sql', import.meta.url);

export function openDatabase(path, schemaSql = readFileSync(schemaPath, 'utf8')) {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='people'").get()) {
      db.exec(schemaSql);
    } else {
      const cols = db.prepare("PRAGMA table_info('people')").all();
      if (!cols.some(col => col.name === 'email')) {
        db.exec('ALTER TABLE people ADD COLUMN email TEXT');
      }
      db.exec('CREATE UNIQUE INDEX IF NOT EXISTS people_email_unique ON people(email) WHERE email IS NOT NULL');
      db.exec(`CREATE TABLE IF NOT EXISTS email_otps (
        email TEXT PRIMARY KEY,
        salt TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        expires INTEGER NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        created INTEGER NOT NULL
      )`);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return {
    prepare(sql) {
      const query = db.prepare(sql);
      function bound(args) {
        return {
          first: async () => query.get(...args) ?? null,
          all: async () => ({ results: query.all(...args) }),
          run: () => ({ meta: { changes: query.run(...args).changes } }),
        };
      }
      return { ...bound([]), bind: (...args) => bound(args) };
    },
    async batch(statements) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map(statement => statement.run());
        db.exec('COMMIT');
        return await Promise.all(results);
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
