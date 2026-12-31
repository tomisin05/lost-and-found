import type { Hono } from 'hono';

// Failed uploads are queued before R2 is written. Successful commits remove the
// queue entry atomically; the grace period allows in-flight uploads to finish.
export async function cleanOrphanPhotos(env: {
  DB?: D1Database;
  PHOTOS?: R2Bucket;
}) {
  if (!env.DB || !env.PHOTOS) return;
  const { results } = await env.DB.prepare(
    'SELECT object_key AS objectKey FROM media_cleanup WHERE next_attempt_at <= ? ORDER BY next_attempt_at LIMIT 25',
  )
    .bind(new Date().toISOString())
    .all<{ objectKey: string }>();
  for (const { objectKey } of results) {
    try {
      const linked = await env.DB.prepare(
        'SELECT id FROM media WHERE object_key = ?',
      )
        .bind(objectKey)
        .first();
      if (!linked) await env.PHOTOS.delete(objectKey);
      await env.DB.prepare('DELETE FROM media_cleanup WHERE object_key = ?')
        .bind(objectKey)
        .run();
    } catch {
      await env.DB.prepare(
        "UPDATE media_cleanup SET status='failed',attempts=attempts+1,next_attempt_at=? WHERE object_key=?",
      )
        .bind(new Date(Date.now() + 60 * 60 * 1000).toISOString(), objectKey)
        .run();
    }
  }
}

export function registerPhotoRoutes(
  app: Hono<{
    Bindings: { DB?: D1Database; PHOTOS?: R2Bucket };
    Variables: { requestId: string };
  }>,
) {
  app.get('/api/v1/posts/:id/photo', async (c) => {
    const fail = (status: 404 | 503) =>
      c.json(
        {
          code: status === 404 ? 'NOT_FOUND' : 'STORAGE_UNAVAILABLE',
          message:
            status === 404
              ? 'Photo not found.'
              : 'Photo storage is temporarily unavailable.',
          requestId: c.get('requestId'),
        },
        status,
      );
    if (!c.env?.DB) return fail(503);
    try {
      const media = await c.env.DB.prepare(
        'SELECT m.object_key AS objectKey,m.mime_type AS mime FROM media m JOIN posts p ON p.id=m.post_id JOIN semesters s ON s.id=p.semester_id AND s.active=1 WHERE p.id=? AND p.hidden_at IS NULL',
      )
        .bind(c.req.param('id'))
        .first<{ objectKey: string; mime: string }>();
      if (!media) return fail(404);
      if (!c.env.PHOTOS) return fail(503);
      const object = await c.env.PHOTOS.get(media.objectKey);
      if (!object) return fail(404);
      return new Response(object.body, {
        headers: {
          'Content-Type': media.mime,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
          'Content-Security-Policy': "default-src 'none'; sandbox",
        },
      });
    } catch {
      return fail(503);
    }
  });
}
