import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import app from '../src/index';
import { cleanOrphanPhotos } from '../src/photos';
import { boundedBody, inspectPhoto } from '../src/uploads';
import { localDb } from './helpers';

const png = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
  ),
  (c) => c.charCodeAt(0),
);
function storage() {
  const objects = new Map<string, Uint8Array>();
  const bucket = {
    async put(key: string, bytes: Uint8Array) {
      objects.set(key, bytes);
    },
    async get(key: string) {
      const bytes = objects.get(key);
      return bytes ? { body: bytes } : null;
    },
    async delete(key: string) {
      objects.delete(key);
    },
  } as unknown as R2Bucket;
  return { objects, bucket };
}
function post(
  db: D1Database,
  bucket?: R2Bucket,
  photo = true,
  key = '1234567890abcdef',
  kind = 'found',
) {
  const body = new FormData();
  Object.entries({
    kind,
    itemType: 'Keys',
    email: 'owner@gmu.edu',
    locationId: 'l',
  }).forEach(([key, value]) => body.set(key, value));
  if (photo)
    body.set('photo', new File([png], 'keys.png', { type: 'image/png' }));
  return app.request(
    '/api/v1/posts',
    { method: 'POST', headers: { 'Idempotency-Key': key }, body },
    { DB: db, PHOTOS: bucket },
  );
}

describe('photos', () => {
  it('uploads once on retries and serves only visible active-semester photos', async () => {
    const { db, sqlite } = localDb();
    const { bucket, objects } = storage();
    try {
      const response = await post(db, bucket);
      expect(response.status).toBe(201);
      const created = (await response.json()) as {
        id: string;
        photoUrl: string;
      };
      expect(created.photoUrl).toBe(`/api/v1/posts/${created.id}/photo`);
      expect((await post(db, bucket)).status).toBe(201);
      expect(objects.size).toBe(1);
      expect((await post(db, bucket, false)).status).toBe(409);
      const photo = await app.request(
        created.photoUrl,
        {},
        { DB: db, PHOTOS: bucket },
      );
      expect(photo.status).toBe(200);
      expect(photo.headers.get('Content-Type')).toBe('image/png');
      expect(photo.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(new Uint8Array(await photo.arrayBuffer())).toEqual(png);
      sqlite.exec(
        "UPDATE posts SET state='resolved',resolved_at=CURRENT_TIMESTAMP",
      );
      expect(
        (await app.request(created.photoUrl, {}, { DB: db, PHOTOS: bucket }))
          .status,
      ).toBe(200);
      sqlite.exec('UPDATE posts SET hidden_at=CURRENT_TIMESTAMP');
      expect(
        (await app.request(created.photoUrl, {}, { DB: db, PHOTOS: bucket }))
          .status,
      ).toBe(404);
      sqlite.exec(
        'UPDATE posts SET hidden_at=NULL; UPDATE semesters SET active=0',
      );
      expect(
        (await app.request(created.photoUrl, {}, { DB: db, PHOTOS: bucket }))
          .status,
      ).toBe(404);
    } finally {
      sqlite.close();
    }
  });

  it('does not discard photos when storage is missing or leave objects after a failed transaction', async () => {
    const { db, sqlite } = localDb();
    const { bucket, objects } = storage();
    try {
      expect((await post(db)).status).toBe(503);
      sqlite.exec(
        "CREATE TRIGGER reject_media BEFORE INSERT ON media BEGIN SELECT RAISE(ABORT,'test'); END",
      );
      expect((await post(db, bucket)).status).toBe(503);
      expect(objects.size).toBe(0);
      expect(sqlite.prepare('SELECT count(*) AS n FROM posts').get()?.n).toBe(
        0,
      );
    } finally {
      sqlite.close();
    }
  });

  it('accepts the JPEG format produced by the browser', async () => {
    const bytes = readFileSync(
      new URL('./fixtures/photo.jpg', import.meta.url),
    );
    const result = await inspectPhoto(
      new File([bytes], 'photo.jpg', { type: 'image/jpeg' }),
    );
    expect(result).toMatchObject({ mime: 'image/jpeg', width: 2, height: 2 });
  });

  it('rejects spoofed, truncated, animated and oversized images', async () => {
    await expect(
      inspectPhoto(new File([png], 'x.jpg', { type: 'image/jpeg' })),
    ).rejects.toThrow();
    await expect(
      inspectPhoto(
        new File([png.slice(0, -4)], 'x.png', { type: 'image/png' }),
      ),
    ).rejects.toThrow();
    await expect(
      inspectPhoto(new File(['<svg/>'], 'x.png', { type: 'image/png' })),
    ).rejects.toThrow();
    await expect(
      inspectPhoto(
        new File([new Uint8Array(10_000_001)], 'x.png', { type: 'image/png' }),
      ),
    ).rejects.toThrow();
    const large = png.slice();
    new DataView(large.buffer).setUint32(16, 20_000_001);
    await expect(
      inspectPhoto(new File([large], 'x.png', { type: 'image/png' })),
    ).rejects.toThrow();
    const animated = png.slice();
    animated.set(new TextEncoder().encode('acTL'), 37);
    await expect(
      inspectPhoto(new File([animated], 'x.png', { type: 'image/png' })),
    ).rejects.toThrow();
  });

  it('retries queued orphan deletion without deleting a linked photo', async () => {
    const { db, sqlite } = localDb();
    const { bucket, objects } = storage();
    try {
      await post(db, bucket);
      const linked = [...objects.keys()][0];
      objects.set('orphan', png);
      for (const key of [linked, 'orphan'])
        sqlite
          .prepare(
            'INSERT INTO media_cleanup(object_key,next_attempt_at) VALUES(?,?)',
          )
          .run(key, '2000-01-01T00:00:00Z');
      const unavailable = {
        ...bucket,
        delete: async () => {
          throw new Error('Offline');
        },
      } as unknown as R2Bucket;
      await cleanOrphanPhotos({ DB: db, PHOTOS: unavailable });
      expect(objects.has(linked)).toBe(true);
      expect(
        sqlite
          .prepare(
            "SELECT attempts FROM media_cleanup WHERE object_key='orphan'",
          )
          .get()?.attempts,
      ).toBe(1);
      sqlite.exec(
        "UPDATE media_cleanup SET next_attempt_at='2000-01-01T00:00:00Z'",
      );
      await cleanOrphanPhotos({ DB: db, PHOTOS: bucket });
      expect(objects.has(linked)).toBe(true);
      expect(objects.has('orphan')).toBe(false);
      expect(
        sqlite.prepare('SELECT count(*) AS n FROM media_cleanup').get()?.n,
      ).toBe(0);
    } finally {
      sqlite.close();
    }
  });

  it('stops reading an oversized stream without Content-Length', async () => {
    let cancelled = false;
    const body = new ReadableStream({
      pull(controller) {
        controller.enqueue(new Uint8Array(10));
      },
      cancel() {
        cancelled = true;
      },
    });
    const request = new Request('http://localhost', {
      method: 'POST',
      body,
      duplex: 'half',
    } as RequestInit);
    await expect(boundedBody(request, 15)).rejects.toThrow('too large');
    expect(cancelled).toBe(true);
  });
});

describe('private responses', () => {
  it('accepts claims and finder responses without exposing details or changing state', async () => {
    const { db, sqlite } = localDb();
    try {
      for (const kind of ['found', 'lost']) {
        const created = (await (
          await post(db, undefined, false, crypto.randomUUID(), kind)
        ).json()) as { id: string };
        const submit = (input: unknown) =>
          app.request(
            `/api/v1/posts/${created.id}/responses`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(input),
            },
            { DB: db },
          );
        const input = {
          kind: kind === 'found' ? 'claim' : 'finder_response',
          email: 'person@gmu.edu',
          privateDetail: 'Secret mark',
        };
        const response = await submit(input);
        expect(response.status).toBe(201);
        expect(Object.keys(await response.json())).toEqual(['id']);
        expect(
          (await submit({ ...input, email: 'person@example.org' })).status,
        ).toBe(400);
        expect(
          (
            await submit({
              ...input,
              kind: kind === 'found' ? 'finder_response' : 'claim',
            })
          ).status,
        ).toBe(400);
        expect(
          (await submit({ ...input, privateDetail: 'x'.repeat(2001) })).status,
        ).toBe(400);
        const detail = await app.request(
          `/api/v1/posts/${created.id}`,
          {},
          { DB: db },
        );
        const text = await detail.text();
        expect(text).not.toContain('Secret mark');
        expect(text).not.toContain('person@gmu.edu');
        expect(JSON.parse(text).state).toBe('posted');
        sqlite
          .prepare(
            "UPDATE posts SET state='resolved',resolved_at=CURRENT_TIMESTAMP WHERE id=?",
          )
          .run(created.id);
        expect((await submit(input)).status).toBe(409);
        sqlite
          .prepare('UPDATE posts SET hidden_at=CURRENT_TIMESTAMP WHERE id=?')
          .run(created.id);
        expect((await submit(input)).status).toBe(404);
      }
      expect(
        sqlite.prepare('SELECT count(*) AS n FROM responses').get()?.n,
      ).toBe(2);
    } finally {
      sqlite.close();
    }
  });
});
