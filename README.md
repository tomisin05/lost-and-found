# Potomac Heights lost and found

Mobile-first lost-and-found application for Potomac Heights. This repository contains the resident screens, the API, Swagger UI and the local SQL schema. Public post creation, photo uploads, browsing, detail, claims and finder responses work. Staff features are not implemented yet.

## Development

The toolchain uses Node 22.24.0 and npm 10.9.2. A workspace-local Node dependency supplies the pinned runtime to npm scripts without changing the globally installed Node version. Use Node 22.24.0 for clean installs and CI; the existing Node 22.16.0 can bootstrap the local installation with engine warnings.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

On Windows PowerShell, use `npm.cmd` if the installed `npm.ps1` wrapper reports access or execution-policy errors.

Open http://127.0.0.1:5173 for the resident screens. You can create a post with an optional photo, browse the feed, open its detail page and submit a claim or finder response. Photos use local R2 storage; responses are saved privately in D1. The local Hono Worker runs on http://127.0.0.1:8787. GET /api/health returns `{"status":"ok"}` through either the Worker or Vite proxy. No cloud account or credentials are needed.

```sh
npm run lint
npm run format:check
npm run typecheck
npm run build
```

`npm run format` applies formatting. `npm run dev -w frontend` and `npm run dev -w backend` start packages individually. The build command builds Vite and performs a Wrangler dry run; it does not deploy.

## Packages

- frontend/: React, TypeScript and Vite.
- backend/: TypeScript and Hono on Cloudflare Workers.
- contracts/: shared OpenAPI contract with explicit implemented/planned status.
- database/migrations/ and database/seeds/: initial D1 schema and local test fixtures.
- .github/workflows/ci.yml: GitHub Actions install, formatting, lint, typecheck and build pipeline for pushes and pull requests. It does not deploy or require secrets.

The local Worker binds D1 as DB using wrangler.local.jsonc. Its local-only ID is not a cloud resource. The production Worker config serves the built frontend and API on one origin and is bound to a separate Cloudflare D1 database. Both local and production configurations bind private R2 photo storage as PHOTOS. Example environment files contain no secrets. Actual .env and .dev.vars files, local Wrangler state, dependency caches and build outputs are ignored. Never put credentials in VITE_ variables.

## Production setup

Production is live at https://potomac-heights-lost-and-found-api.mason-access.workers.dev (deployed December 30, 2026). Its D1 database is created in the owner's Cloudflare account, migration `0001_initial.sql` is applied, and the 172 owner-supplied locations are loaded. Spring 2027 (`spring-2027`) is the active production semester. The production commands check that the database ID in `backend/wrangler.jsonc` is a real UUID.

For later schema or location updates, use `npm run db:migrate:production -w backend` and `npm run db:seed:production -w backend`. Production semester changes are managed separately; the local-only seed does not change them. Verify the production Worker bundle with `npm run build:production -w backend`. For updates, `npm run deploy:production -w backend` builds the frontend and deploys both the site and API as one Worker. Its `/api/*` requests run through the Worker; static files are served as assets on the same origin. Photo uploads and private responses are available; staff tools remain unimplemented.

## Specifications

1. [Product requirements](docs/product.md)
2. [Technical design](docs/technical-design.md)
3. [Delivery plan](docs/delivery-plan.md)
4. [Boilerplate specification](docs/scaffolding.md)

The owner's decisions supersede conflicting proposals in the supplied PDFs. The deployed backend uses the Workers runtime; Node is used for development tooling.

## API development

Open http://127.0.0.1:5173/api/docs or http://127.0.0.1:8787/api/docs for Swagger UI. The specification is at /api/openapi.json. Health, locations, public posts, photos and private responses work; PLANNED endpoints return 501 and perform no action. Swagger assets require internet access. Run `npm test` for frontend, API and schema tests. See [API and database guide](docs/api-and-database.md).

Photo uploads accept one non-animated JPEG, PNG or WebP up to 10 MB and 20 megapixels. The browser resizes photos and removes metadata before uploading. The API checks image headers and container structure (it does not fully decode image pixels). Local R2 and the private production bucket `potomac-heights-lost-and-found-photos-production` are configured as `PHOTOS`. No new database migration is needed. An orphan cleanup task runs every ten minutes, with a 24-hour grace period for interrupted uploads. Responses save contact details for future staff review; they do not send email or reserve an item.
