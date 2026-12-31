import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
const migration = readFileSync(
  new URL('../../database/migrations/0001_initial.sql', import.meta.url),
  'utf8',
);

export function localDb() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(migration);
  sqlite.exec("INSERT INTO semesters(id,label,active) VALUES('s','Test',1)");
  sqlite.exec(
    "INSERT INTO locations(id,slug,label) VALUES('l','lobby','Lobby')",
  );
  const prepare = (sql: string) => {
    let values: unknown[] = [];
    const statement = {
      bind(...args: unknown[]) {
        values = args;
        return statement;
      },
      first() {
        return sqlite.prepare(sql).get(...(values as []));
      },
      all() {
        return { results: sqlite.prepare(sql).all(...(values as [])) };
      },
      run() {
        return sqlite.prepare(sql).run(...(values as []));
      },
    };
    return statement;
  };
  const db = {
    prepare,
    batch(statements: ReturnType<typeof prepare>[]) {
      sqlite.exec('BEGIN');
      try {
        const results = statements.map((statement) => statement.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  } as unknown as D1Database;
  return { sqlite, db };
}
