import { readFileSync } from 'node:fs';

const config = readFileSync(
  new URL('../wrangler.jsonc', import.meta.url),
  'utf8',
);
const id = config.match(/"database_id"\s*:\s*"([^"]+)"/)?.[1];
if (
  !id ||
  !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
) {
  console.error(
    'Set a real production D1 database_id in backend/wrangler.jsonc first.',
  );
  process.exit(1);
}
