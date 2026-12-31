import { Hono } from 'hono';
import { swaggerUI } from '@hono/swagger-ui';
import { openApiDocument } from '@lost-found/contracts';
import { registerPostRoutes } from './posts';
import { registerResponseRoutes } from './responses';
import { registerPhotoRoutes, cleanOrphanPhotos } from './photos';

type Bindings = { DB?: D1Database; PHOTOS?: R2Bucket };
const app = new Hono<{
  Bindings: Bindings;
  Variables: { requestId: string };
}>();
app.use('*', async (c, next) => {
  c.set('requestId', crypto.randomUUID());
  c.header('X-Request-Id', c.get('requestId'));
  c.header('Cache-Control', 'no-store');
  await next();
});
app.get('/api/health', (c) => c.json({ status: 'ok' }));
app.get('/api/openapi.json', (c) => c.json(openApiDocument));
app.get(
  '/api/docs',
  swaggerUI({ url: '/api/openapi.json', persistAuthorization: false }),
);
app.get('/api/v1/locations', async (c) => {
  if (!c.env?.DB)
    return c.json(
      {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Local database is not configured.',
        requestId: c.get('requestId'),
      },
      503,
    );
  try {
    const { results } = await c.env.DB.prepare(
      "SELECT id, slug, label, room_number AS roomNumber FROM locations WHERE active = 1 ORDER BY CASE WHEN lower(label) = 'laundry' THEN 0 WHEN lower(label) = 'trash' THEN 1 ELSE 2 END, label, room_number, id",
    ).all();
    return c.json({ items: results });
  } catch {
    return c.json(
      {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database unavailable. Apply local migrations before testing.',
        requestId: c.get('requestId'),
      },
      503,
    );
  }
});
registerPostRoutes(app);
registerResponseRoutes(app);
registerPhotoRoutes(app);
for (const [path, methods] of Object.entries(openApiDocument.paths)) {
  for (const [method, operation] of Object.entries(methods)) {
    if (operation['x-implementation-status'] === 'planned') {
      app.on(method.toUpperCase(), path.replace(/\{(\w+)\}/g, ':$1'), (c) =>
        c.json(
          {
            code: 'NOT_IMPLEMENTED',
            message: 'This endpoint is documented but not implemented yet.',
            requestId: c.get('requestId'),
          },
          501,
        ),
      );
    }
  }
}
app.notFound((c) =>
  c.json(
    {
      code: 'NOT_FOUND',
      message: 'Route not found.',
      requestId: c.get('requestId'),
    },
    404,
  ),
);
app.onError((_error, c) =>
  c.json(
    {
      code: 'INTERNAL_ERROR',
      message: 'Unexpected server error.',
      requestId: c.get('requestId'),
    },
    500,
  ),
);
export default Object.assign(app, {
  async scheduled(_event: ScheduledController, env: Bindings) {
    await cleanOrphanPhotos(env);
  },
});
