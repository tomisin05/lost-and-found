import type { Hono } from 'hono';
import { boundedBody, InputError } from './uploads';

export function registerResponseRoutes(
  app: Hono<{
    Bindings: { DB?: D1Database };
    Variables: { requestId: string };
  }>,
) {
  app.post('/api/v1/posts/:id/responses', async (c) => {
    const fail = (message: string, status: 400 | 404 | 409 | 413 | 503) =>
      c.json(
        {
          code: status === 503 ? 'DATABASE_UNAVAILABLE' : 'INVALID_RESPONSE',
          message,
          requestId: c.get('requestId'),
        },
        status,
      );
    const db = c.env?.DB;
    if (!db) return fail('Responses are temporarily unavailable.', 503);
    let input: Record<string, unknown>;
    try {
      if (
        c.req.header('content-type')?.split(';')[0].trim() !==
        'application/json'
      )
        throw new Error();
      input = JSON.parse(
        new TextDecoder().decode(await boundedBody(c.req.raw, 16_384)),
      );
      if (!input || typeof input !== 'object' || Array.isArray(input))
        throw new Error();
    } catch (error) {
      return fail(
        'Send a valid response.',
        error instanceof InputError ? error.status : 400,
      );
    }
    const { kind, email, privateDetail } = input;
    if (
      Object.keys(input).some(
        (key) => !['kind', 'email', 'privateDetail'].includes(key),
      ) ||
      (kind !== 'claim' && kind !== 'finder_response') ||
      typeof email !== 'string' ||
      email.trim().length > 254 ||
      !/^[^\s@]+@gmu\.edu$/i.test(email.trim()) ||
      (privateDetail !== undefined &&
        (typeof privateDetail !== 'string' || privateDetail.length > 2000))
    )
      return fail('Check your GMU email and response details.', 400);
    try {
      const target = await db
        .prepare(
          'SELECT p.kind,p.state FROM posts p JOIN semesters s ON s.id=p.semester_id AND s.active=1 WHERE p.id=? AND p.hidden_at IS NULL',
        )
        .bind(c.req.param('id'))
        .first<{ kind: string; state: string }>();
      if (!target) return fail('Post not found.', 404);
      if (target.state === 'resolved')
        return fail('This item is no longer taking responses.', 409);
      if (kind !== (target.kind === 'found' ? 'claim' : 'finder_response'))
        return fail('This response does not match the post.', 400);
      const id = crypto.randomUUID();
      await db
        .prepare(
          'INSERT INTO responses(id,post_id,kind,email,private_detail) VALUES(?,?,?,?,?)',
        )
        .bind(
          id,
          c.req.param('id'),
          kind,
          email.trim().toLowerCase(),
          typeof privateDetail === 'string'
            ? privateDetail.trim() || null
            : null,
        )
        .run();
      return c.json({ id }, 201);
    } catch {
      return fail('Could not save your response. Please try again.', 503);
    }
  });
}
