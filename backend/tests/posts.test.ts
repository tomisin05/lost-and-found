import { localDb } from './helpers';
import { describe, expect, it } from 'vitest';
import app from '../src/index';

const create = (
  db: D1Database,
  key: string,
  fields: Record<string, string>,
) => {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return app.request(
    '/api/v1/posts',
    {
      method: 'POST',
      headers: { 'Idempotency-Key': key },
      body,
    },
    { DB: db },
  );
};

describe('public posts', () => {
  it('creates, lists, filters and opens a post without exposing email', async () => {
    const { db, sqlite } = localDb();
    try {
      const fields = {
        kind: 'found',
        itemType: 'Blue keys',
        locationId: 'l',
        email: 'person@gmu.edu',
        description: 'Near door',
      };
      const response = await create(db, '1234567890abcdef', fields);
      expect(response.status).toBe(201);
      const post = (await response.json()) as {
        id: string;
        location: { label: string };
      };
      expect(post.location.label).toBe('Lobby');
      expect(JSON.stringify(post)).not.toContain('person@gmu.edu');
      const listing = await app.request(
        '/api/v1/posts?kind=found&q=keys&location=l',
        {},
        { DB: db },
      );
      expect(
        ((await listing.json()) as { items: { id: string }[] }).items.map(
          (item) => item.id,
        ),
      ).toEqual([post.id]);
      const detail = await app.request(
        `/api/v1/posts/${post.id}`,
        {},
        { DB: db },
      );
      expect(((await detail.json()) as { id: string }).id).toBe(post.id);
      expect(
        sqlite
          .prepare('SELECT reporter_email FROM posts WHERE id = ?')
          .get(post.id)?.reporter_email,
      ).toBe('person@gmu.edu');
    } finally {
      sqlite.close();
    }
  });

  it('replays the same submission and rejects changed answers', async () => {
    const { db, sqlite } = localDb();
    try {
      const fields = {
        kind: 'lost',
        itemType: 'Wallet',
        email: 'person@gmu.edu',
      };
      const first = await create(db, '1234567890abcdef', fields);
      const replay = await create(db, '1234567890abcdef', fields);
      expect(((await replay.json()) as { id: string }).id).toBe(
        ((await first.json()) as { id: string }).id,
      );
      expect(
        (await create(db, '1234567890abcdef', { ...fields, itemType: 'Phone' }))
          .status,
      ).toBe(409);
      expect(
        sqlite.prepare('SELECT count(*) AS count FROM posts').get()?.count,
      ).toBe(1);
    } finally {
      sqlite.close();
    }
  });

  it('paginates posts with stable cursors', async () => {
    const { db, sqlite } = localDb();
    try {
      for (const [key, itemType] of [
        ['1234567890abcdef', 'Keys'],
        ['1234567890abcdeg', 'Wallet'],
        ['1234567890abcdeh', 'Phone'],
      ]) {
        expect(
          (
            await create(db, key, {
              kind: 'lost',
              itemType,
              email: 'a@gmu.edu',
            })
          ).status,
        ).toBe(201);
      }
      const first = (await (
        await app.request('/api/v1/posts?limit=2', {}, { DB: db })
      ).json()) as { items: { id: string }[]; nextCursor: string | null };
      expect(first.items).toHaveLength(2);
      expect(first.nextCursor).toBeTruthy();
      const second = (await (
        await app.request(
          `/api/v1/posts?limit=2&cursor=${encodeURIComponent(first.nextCursor!)}`,
          {},
          { DB: db },
        )
      ).json()) as { items: { id: string }[]; nextCursor: string | null };
      expect(second.items).toHaveLength(1);
      expect(second.nextCursor).toBeNull();
      expect(
        new Set([...first.items, ...second.items].map((item) => item.id)).size,
      ).toBe(3);
    } finally {
      sqlite.close();
    }
  });

  it('validates fields and keeps hidden and resolved posts out of the feed', async () => {
    const { db, sqlite } = localDb();
    try {
      expect(
        (
          await create(db, '1234567890abcdef', {
            kind: 'found',
            itemType: 'Keys',
            email: 'a@gmu.edu',
          })
        ).status,
      ).toBe(400);
      expect(
        (
          await create(db, '1234567890abcdef', {
            kind: 'lost',
            itemType: 'Keys',
            email: 'a@other.edu',
          })
        ).status,
      ).toBe(400);
      const first = await create(db, '1234567890abcdef', {
        kind: 'lost',
        itemType: 'Keys',
        email: 'a@gmu.edu',
      });
      const id = ((await first.json()) as { id: string }).id;
      sqlite
        .prepare(
          "UPDATE posts SET state = 'resolved', resolved_at = CURRENT_TIMESTAMP WHERE id = ?",
        )
        .run(id);
      expect(
        (
          (await (
            await app.request('/api/v1/posts?kind=lost', {}, { DB: db })
          ).json()) as { items: unknown[] }
        ).items,
      ).toEqual([]);
      expect(
        (await app.request(`/api/v1/posts/${id}`, {}, { DB: db })).status,
      ).toBe(200);
      sqlite
        .prepare('UPDATE posts SET hidden_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(id);
      expect(
        (await app.request(`/api/v1/posts/${id}`, {}, { DB: db })).status,
      ).toBe(404);
    } finally {
      sqlite.close();
    }
  });
});
