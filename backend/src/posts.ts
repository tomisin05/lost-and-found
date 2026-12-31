import type { Hono } from 'hono';
import { boundedBody, inspectPhoto, InputError, sha256 } from './uploads';

type Bindings = { DB?: D1Database; PHOTOS?: R2Bucket };
type Variables = { requestId: string };
type App = Hono<{ Bindings: Bindings; Variables: Variables }>;

type PostRow = {
  mediaId: string | null;
  id: string;
  kind: 'lost' | 'found';
  itemType: string;
  description: string | null;
  eventDate: string | null;
  state: 'posted' | 'received' | 'resolved';
  createdAt: string;
  locationId: string | null;
  locationSlug: string | null;
  locationLabel: string | null;
  roomNumber: string | null;
};

const selectPost = `SELECT p.id, p.kind, p.item_type AS itemType, p.description,
 p.event_date AS eventDate, p.state, p.created_at AS createdAt,
 l.id AS locationId, l.slug AS locationSlug, l.label AS locationLabel,
 l.room_number AS roomNumber, m.id AS mediaId
 FROM posts p JOIN semesters s ON s.id = p.semester_id AND s.active = 1
 LEFT JOIN locations l ON l.id = p.location_id
 LEFT JOIN media m ON m.post_id = p.id
 WHERE p.hidden_at IS NULL`;

function publicPost(row: PostRow) {
  return {
    id: row.id,
    kind: row.kind,
    itemType: row.itemType,
    description: row.description,
    eventDate: row.eventDate,
    state: row.state,
    createdAt: row.createdAt,
    location: row.locationId
      ? {
          id: row.locationId,
          slug: row.locationSlug,
          label: row.locationLabel,
          roomNumber: row.roomNumber,
        }
      : null,
    photoUrl: row.mediaId
      ? `/api/v1/posts/${encodeURIComponent(row.id)}/photo`
      : null,
  };
}

const validEmail = (value: string) =>
  value.length <= 254 && /^[^\s@]+@gmu\.edu$/i.test(value);
const validDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.valueOf()) &&
    date.toISOString().slice(0, 10) === value &&
    value <= new Date().toISOString().slice(0, 10)
  );
};
const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : null;
};
const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&');

export function registerPostRoutes(app: App) {
  app.get('/api/v1/posts', async (c) => {
    const db = c.env?.DB;
    if (!db)
      return c.json(
        {
          code: 'DATABASE_UNAVAILABLE',
          message: 'Local database is not configured.',
          requestId: c.get('requestId'),
        },
        503,
      );
    const url = new URL(c.req.url);
    const kind = url.searchParams.get('kind');
    const location = url.searchParams.get('location');
    const q = url.searchParams.get('q');
    const rawLimit = url.searchParams.get('limit');
    const limit = rawLimit === null ? 20 : Number(rawLimit);
    if (
      (kind && kind !== 'lost' && kind !== 'found') ||
      (q && q.length > 100) ||
      (location && location.length > 128) ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 50
    )
      return c.json(
        {
          code: 'INVALID_INPUT',
          message: 'Invalid feed filter.',
          requestId: c.get('requestId'),
        },
        400,
      );
    let cursor: { createdAt: string; id: string } | null = null;
    const rawCursor = url.searchParams.get('cursor');
    if (rawCursor) {
      try {
        cursor = JSON.parse(atob(rawCursor)) as {
          createdAt: string;
          id: string;
        };
        if (
          typeof cursor.createdAt !== 'string' ||
          typeof cursor.id !== 'string' ||
          cursor.createdAt.length > 40 ||
          cursor.id.length > 128
        )
          throw new Error();
      } catch {
        return c.json(
          {
            code: 'INVALID_INPUT',
            message: 'Invalid page cursor.',
            requestId: c.get('requestId'),
          },
          400,
        );
      }
    }
    let sql = `${selectPost} AND p.state != 'resolved'`;
    const values: (string | number)[] = [];
    if (kind) {
      sql += ' AND p.kind = ?';
      values.push(kind);
    }
    if (location) {
      sql += ' AND p.location_id = ?';
      values.push(location);
    }
    if (q) {
      sql +=
        " AND (p.item_type LIKE ? ESCAPE '\\' OR p.description LIKE ? ESCAPE '\\')";
      values.push(`%${escapeLike(q)}%`, `%${escapeLike(q)}%`);
    }
    if (cursor) {
      sql += ' AND (p.created_at < ? OR (p.created_at = ? AND p.id < ?))';
      values.push(cursor.createdAt, cursor.createdAt, cursor.id);
    }
    sql += ' ORDER BY p.created_at DESC, p.id DESC LIMIT ?';
    values.push(limit + 1);
    try {
      const { results } = await db
        .prepare(sql)
        .bind(...values)
        .all<PostRow>();
      const page = results.slice(0, limit);
      const last = page.at(-1);
      return c.json({
        items: page.map(publicPost),
        nextCursor:
          results.length > limit && last
            ? btoa(JSON.stringify({ createdAt: last.createdAt, id: last.id }))
            : null,
      });
    } catch {
      return c.json(
        {
          code: 'DATABASE_UNAVAILABLE',
          message:
            'Database unavailable. Apply local migrations before testing.',
          requestId: c.get('requestId'),
        },
        503,
      );
    }
  });

  app.get('/api/v1/posts/:id', async (c) => {
    const db = c.env?.DB;
    if (!db)
      return c.json(
        {
          code: 'DATABASE_UNAVAILABLE',
          message: 'Local database is not configured.',
          requestId: c.get('requestId'),
        },
        503,
      );
    try {
      const row = await db
        .prepare(`${selectPost} AND p.id = ?`)
        .bind(c.req.param('id'))
        .first<PostRow>();
      if (!row)
        return c.json(
          {
            code: 'NOT_FOUND',
            message: 'Post not found.',
            requestId: c.get('requestId'),
          },
          404,
        );
      return c.json(publicPost(row));
    } catch {
      return c.json(
        {
          code: 'DATABASE_UNAVAILABLE',
          message:
            'Database unavailable. Apply local migrations before testing.',
          requestId: c.get('requestId'),
        },
        503,
      );
    }
  });

  app.post('/api/v1/posts', async (c) => {
    const db = c.env?.DB;
    if (!db)
      return c.json(
        {
          code: 'DATABASE_UNAVAILABLE',
          message: 'Local database is not configured.',
          requestId: c.get('requestId'),
        },
        503,
      );
    const key = c.req.header('Idempotency-Key');
    if (!key || key.length < 16 || key.length > 128)
      return c.json(
        {
          code: 'INVALID_INPUT',
          message: 'A valid Idempotency-Key is required.',
          requestId: c.get('requestId'),
        },
        400,
      );
    if (!c.req.header('content-type')?.startsWith('multipart/form-data'))
      return c.json(
        {
          code: 'INVALID_INPUT',
          message: 'Use multipart form data.',
          requestId: c.get('requestId'),
        },
        400,
      );
    let form: FormData;
    try {
      const bytes = await boundedBody(c.req.raw, 10_100_000);
      form = await new Response(bytes, {
        headers: { 'Content-Type': c.req.header('content-type')! },
      }).formData();
    } catch (error) {
      return c.json(
        {
          code: 'INVALID_INPUT',
          message:
            error instanceof InputError ? error.message : 'Invalid form data.',
          requestId: c.get('requestId'),
        },
        error instanceof InputError ? error.status : 400,
      );
    }
    const allowed = new Set([
      'kind',
      'itemType',
      'description',
      'locationId',
      'eventDate',
      'email',
      'photo',
    ]);
    if (
      [...form.keys()].some((name) => !allowed.has(name)) ||
      [...allowed].some((name) => form.getAll(name).length > 1)
    )
      return c.json(
        {
          code: 'INVALID_INPUT',
          message: 'Unexpected or repeated form field.',
          requestId: c.get('requestId'),
        },
        400,
      );
    const photo: unknown = form.get('photo');
    if (typeof photo === 'string' && photo.trim())
      return c.json(
        {
          code: 'INVALID_INPUT',
          message: 'Invalid photo field.',
          requestId: c.get('requestId'),
        },
        400,
      );
    let upload: Awaited<ReturnType<typeof inspectPhoto>> | null = null;
    try {
      if (photo instanceof File) upload = await inspectPhoto(photo);
    } catch (error) {
      return c.json(
        {
          code: 'INVALID_PHOTO',
          message: (error as Error).message,
          requestId: c.get('requestId'),
        },
        error instanceof InputError ? error.status : 400,
      );
    }
    const kind = field(form, 'kind');
    const itemType = field(form, 'itemType');
    const description = field(form, 'description') || null;
    const locationId = field(form, 'locationId') || null;
    const eventDate = field(form, 'eventDate') || null;
    const email = field(form, 'email');
    if (
      (kind !== 'lost' && kind !== 'found') ||
      !itemType ||
      itemType.length > 80 ||
      (description && description.length > 2000) ||
      (kind === 'found' && !locationId) ||
      (locationId && locationId.length > 128) ||
      (eventDate && !validDate(eventDate)) ||
      !email ||
      !validEmail(email)
    )
      return c.json(
        {
          code: 'INVALID_INPUT',
          message: 'Check the item, location, date and GMU email.',
          requestId: c.get('requestId'),
        },
        400,
      );
    const canonical = JSON.stringify({
      kind,
      itemType,
      description,
      locationId,
      eventDate,
      email: email.toLowerCase(),
      photo: upload ? await sha256(upload.bytes) : null,
    });
    const digest = Array.from(
      new Uint8Array(
        await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(canonical),
        ),
      ),
    )
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
    const existing = async () =>
      db
        .prepare(
          "SELECT request_digest AS digest, resulting_resource_id AS id FROM idempotency_keys WHERE operation = 'create_post' AND key = ? AND expires_at > ?",
        )
        .bind(key, new Date().toISOString())
        .first<{ digest: string; id: string | null }>();
    const replay = async () => {
      const saved = await existing();
      if (!saved) return null;
      if (saved.digest !== digest || !saved.id)
        return c.json(
          {
            code: 'CONFLICT',
            message:
              'This submission key was already used for different answers.',
            requestId: c.get('requestId'),
          },
          409,
        );
      const row = await db
        .prepare(`${selectPost} AND p.id = ?`)
        .bind(saved.id)
        .first<PostRow>();
      return row
        ? c.json(publicPost(row), 201)
        : c.json(
            {
              code: 'CONFLICT',
              message: 'This post is no longer available.',
              requestId: c.get('requestId'),
            },
            409,
          );
    };
    let objectKey: string | null = null;
    let committed = false;
    try {
      const previous = await replay();
      if (previous) return previous;
      await db
        .prepare(
          "DELETE FROM idempotency_keys WHERE operation = 'create_post' AND key = ? AND expires_at <= ?",
        )
        .bind(key, new Date().toISOString())
        .run();
      const semester = await db
        .prepare('SELECT id FROM semesters WHERE active = 1')
        .first<{ id: string }>();
      if (!semester)
        return c.json(
          {
            code: 'NO_ACTIVE_SEMESTER',
            message: 'Posting is unavailable until a semester is configured.',
            requestId: c.get('requestId'),
          },
          503,
        );
      if (locationId) {
        const location = await db
          .prepare('SELECT id FROM locations WHERE id = ? AND active = 1')
          .bind(locationId)
          .first();
        if (!location)
          return c.json(
            {
              code: 'INVALID_INPUT',
              message: 'Choose an active location.',
              requestId: c.get('requestId'),
            },
            400,
          );
      }
      const id = crypto.randomUUID();
      const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      if (upload) {
        if (!c.env.PHOTOS)
          return c.json(
            {
              code: 'STORAGE_UNAVAILABLE',
              message: 'Photo storage is unavailable. Please try again later.',
              requestId: c.get('requestId'),
            },
            503,
          );
        objectKey = crypto.randomUUID();
        // Durable orphan record is removed atomically with the media insert.
        await db
          .prepare(
            'INSERT INTO media_cleanup(object_key,next_attempt_at) VALUES(?,?)',
          )
          .bind(objectKey, expires)
          .run();
        await c.env.PHOTOS.put(objectKey, upload.bytes, {
          httpMetadata: { contentType: upload.mime },
        });
      }
      await db.batch([
        db
          .prepare(
            'INSERT INTO posts(id,semester_id,kind,item_type,description,location_id,event_date,reporter_email) VALUES(?,?,?,?,?,?,?,?)',
          )
          .bind(
            id,
            semester.id,
            kind,
            itemType,
            description,
            locationId,
            eventDate,
            email,
          ),
        db
          .prepare(
            "INSERT INTO idempotency_keys(key,operation,request_digest,resulting_resource_id,status,expires_at) VALUES(?,'create_post',?,?,'completed',?)",
          )
          .bind(key, digest, id, expires),
        ...(upload && objectKey
          ? [
              db
                .prepare(
                  'INSERT INTO media(id,post_id,object_key,mime_type,byte_count,width,height) VALUES(?,?,?,?,?,?,?)',
                )
                .bind(
                  crypto.randomUUID(),
                  id,
                  objectKey,
                  upload.mime,
                  upload.bytes.length,
                  upload.width,
                  upload.height,
                ),
              db
                .prepare('DELETE FROM media_cleanup WHERE object_key = ?')
                .bind(objectKey),
            ]
          : []),
      ]);
      committed = true;
      const row = await db
        .prepare(`${selectPost} AND p.id = ?`)
        .bind(id)
        .first<PostRow>();
      if (!row) throw new Error('Created post missing');
      return c.json(publicPost(row), 201);
    } catch {
      if (objectKey && !committed && c.env.PHOTOS) {
        // A transport failure may hide a successful transaction: check before deleting.
        try {
          const linked = await db
            .prepare('SELECT id FROM media WHERE object_key = ?')
            .bind(objectKey)
            .first();
          if (!linked) {
            await c.env.PHOTOS.delete(objectKey);
            await db
              .prepare('DELETE FROM media_cleanup WHERE object_key = ?')
              .bind(objectKey)
              .run();
          }
        } catch {
          /* Durable cleanup entry remains for reconciliation. */
        }
      }
      const previous = await replay().catch(() => null);
      if (previous) return previous;
      return c.json(
        {
          code: 'DATABASE_UNAVAILABLE',
          message: 'Could not save this post. Please try again.',
          requestId: c.get('requestId'),
        },
        503,
      );
    }
  });
}
