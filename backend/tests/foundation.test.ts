import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, it, expect } from 'vitest';
import app from '../src/index';
import { openApiDocument } from '@lost-found/contracts';

const migration = readFileSync(
  new URL('../../database/migrations/0001_initial.sql', import.meta.url),
  'utf8',
);
const localSeed = readFileSync(
  new URL('../../database/seeds/local.sql', import.meta.url),
  'utf8',
);
const locationSeed = readFileSync(
  new URL('../../database/seeds/locations.sql', import.meta.url),
  'utf8',
);
const seed = localSeed + '\n' + locationSeed;
function database() {
  const db = new DatabaseSync(':memory:');
  db.exec(migration);
  db.exec(
    "INSERT INTO semesters(id,label,active) VALUES('s','Test',1); INSERT INTO locations(id,slug,label) VALUES('l','test','Test');",
  );
  return db;
}
function post(db: DatabaseSync, id: string, kind = 'found') {
  db.prepare(
    'INSERT INTO posts(id,semester_id,kind,item_type,location_id,reporter_email) VALUES(?,?,?,?,?,?)',
  ).run(id, 's', kind, 'Clothing', 'l', 'test@gmu.edu');
}
describe('API foundation', () => {
  it('serves health and a usable OpenAPI document', async () => {
    expect(await (await app.request('/api/health')).json()).toEqual({
      status: 'ok',
    });
    const doc = await app.request('/api/openapi.json');
    expect(await doc.json()).toEqual(openApiDocument);
    expect(await (await app.request('/api/docs')).text()).toContain(
      '/api/openapi.json',
    );
  });
  it('planned operations fail explicitly without accepting writes', async () => {
    for (const [path, methods] of Object.entries(openApiDocument.paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        if (operation['x-implementation-status'] !== 'planned') continue;
        const response = await app.request(path.replace('{id}', 'test'), {
          method: method.toUpperCase(),
        });
        expect(response.status).toBe(501);
        expect((await response.json()).code).toBe('NOT_IMPLEMENTED');
      }
    }
  });
  it('returns a safe structured error if DB is absent', async () => {
    const response = await app.request('/api/v1/locations');
    expect(response.status).toBe(503);
    expect((await response.json()).requestId).toBeTruthy();
  });
  it('lists laundry and trash before other seeded locations', async () => {
    const sqlite = new DatabaseSync(':memory:');
    try {
      sqlite.exec(migration);
      sqlite.exec(seed);
      const db = {
        prepare: (sql: string) => ({
          all: () => ({ results: sqlite.prepare(sql).all() }),
        }),
      } as unknown as D1Database;
      const response = await app.request('/api/v1/locations', {}, { DB: db });
      expect(response.status).toBe(200);
      const { items } = (await response.json()) as {
        items: { label: string; roomNumber: string | null }[];
      };
      expect(items).toHaveLength(172);
      expect(items.slice(0, 7).every((item) => item.label === 'Laundry')).toBe(
        true,
      );
      expect(items[7].label).toBe('Trash');
      expect(items.some((item) => item.label === 'Room F538')).toBe(true);
    } finally {
      sqlite.close();
    }
  });
});
describe('SQL constraints', () => {
  it('seeds one location per room plus shared spaces, repeatably', () => {
    const db = new DatabaseSync(':memory:');
    try {
      db.exec(migration);
      db.exec(seed);
      db.exec(seed);
      expect(
        db
          .prepare('SELECT count(*) AS count FROM locations WHERE active = 1')
          .get()?.count,
      ).toBe(172);
      expect(
        db.prepare("SELECT label FROM locations WHERE slug = 'ph-f538'").get()
          ?.label,
      ).toBe('Room F538');
      expect(
        db
          .prepare("SELECT label FROM locations WHERE slug = 'ph-f232-laundry'")
          .get()?.label,
      ).toBe('Laundry');
    } finally {
      db.close();
    }
  });
  it('requires a found location but permits an unknown lost location', () => {
    const db = database();
    try {
      const insert = db.prepare(
        "INSERT INTO posts(id,semester_id,kind,item_type,reporter_email) VALUES(?,'s',?,'Clothing','test@gmu.edu')",
      );
      expect(() => insert.run('found', 'found')).toThrow();
      expect(() => insert.run('lost', 'lost')).not.toThrow();
      expect(() =>
        db.exec(
          "INSERT INTO semesters(id,label,active) VALUES('s2','Other',1)",
        ),
      ).toThrow();
    } finally {
      db.close();
    }
  });
  it('rejects wrong response types, hidden and resolved posts', () => {
    const db = database();
    try {
      post(db, 'p');
      const insert = db.prepare(
        "INSERT INTO responses(id,post_id,kind,email) VALUES(?,'p',?,'test@gmu.edu')",
      );
      expect(() => insert.run('wrong', 'finder_response')).toThrow();
      insert.run('claim', 'claim');
      db.exec("UPDATE posts SET hidden_at='2026-12-29T00:00:00Z' WHERE id='p'");
      expect(() => insert.run('hidden', 'claim')).toThrow();
      db.exec(
        "UPDATE posts SET hidden_at=NULL,state='resolved',resolved_at='2026-12-29T00:00:00Z' WHERE id='p'",
      );
      expect(() => insert.run('closed', 'claim')).toThrow();
    } finally {
      db.close();
    }
  });
  it('enforces media limits and queues cleanup on cascade deletion', () => {
    const db = database();
    try {
      post(db, 'p');
      const insert = db.prepare(
        "INSERT INTO media(id,post_id,object_key,mime_type,byte_count,width,height) VALUES(?,'p',?,'image/jpeg',?,100,100)",
      );
      expect(() => insert.run('large', 'large', 10000001)).toThrow();
      insert.run('ok', 'object-key', 10000000);
      expect(() => insert.run('second', 'second', 100)).toThrow();
      db.exec("DELETE FROM posts WHERE id='p'");
      expect(
        db.prepare('SELECT object_key FROM media_cleanup').get()?.object_key,
      ).toBe('object-key');
      expect(
        db.prepare('SELECT count(*) AS count FROM media').get()?.count,
      ).toBe(0);
    } finally {
      db.close();
    }
  });
});
