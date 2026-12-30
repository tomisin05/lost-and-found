# Potomac Heights lost and found

Mobile-first lost-and-found application for Potomac Heights. This repository contains the resident and staff screens, the API foundation, Swagger UI and the initial local SQL schema. The post, response, upload and staff endpoints behind the screens are not implemented yet.

## Development

The toolchain uses Node 22.24.0 and npm 10.9.2. A workspace-local Node dependency supplies the pinned runtime to npm scripts without changing the globally installed Node version. Use Node 22.24.0 for clean installs and CI; the existing Node 22.16.0 can bootstrap the local installation with engine warnings.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

On Windows PowerShell, use `npm.cmd` if the installed `npm.ps1` wrapper reports access or execution-policy errors.

Open http://127.0.0.1:5173 for the resident screens, or http://127.0.0.1:5173/#/staff for staff. Until the post endpoints exist, the lists appear empty and submitting shows a "not ready yet" message. The local Hono Worker runs on http://127.0.0.1:8787. GET /api/health returns `{"status":"ok"}` through either the Worker or Vite proxy. No cloud account or credentials are needed.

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

The local Worker binds D1 as DB using wrangler.local.jsonc. Its local-only ID is not a cloud resource. No production database ID or R2 binding is configured. Example environment files contain no secrets. Actual .env and .dev.vars files, local Wrangler state, dependency caches and build outputs are ignored. Never put credentials in VITE_ variables.

## Specifications

1. [Product requirements](docs/product.md)
2. [Technical design](docs/technical-design.md)
3. [Delivery plan](docs/delivery-plan.md)
4. [Boilerplate specification](docs/scaffolding.md)

The owner's decisions supersede conflicting proposals in the supplied PDFs. The deployed backend uses the Workers runtime; Node is used for development tooling.

## API development

Open http://127.0.0.1:5173/api/docs or http://127.0.0.1:8787/api/docs for Swagger UI. The specification is at /api/openapi.json. Health and GET /api/v1/locations work; PLANNED endpoints return 501 and perform no action. Swagger assets require internet access. Run `npm test` for frontend, API and schema tests. See [API and database guide](docs/api-and-database.md).
