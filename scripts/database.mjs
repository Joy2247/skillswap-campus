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
