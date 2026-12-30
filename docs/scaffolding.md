# Repository and boilerplate specification

## Scope

The first implementation stage creates a runnable development foundation only. It contains no lost-and-found screens, business logic, database schema, authentication, photo uploads, claims, moderation or semester reset. Product features described elsewhere are later implementation stages.

## Structure

```text
lost-and-found/
  package.json                 # Private npm workspace and root scripts
  package-lock.json            # One lockfile for all packages
  tsconfig.base.json           # Shared strict TypeScript settings
  eslint.config.mjs             # Linting for workspace TypeScript/React
  .prettierrc.json              # Shared formatting rules
  .gitignore                   # Dependencies, builds, local state and secrets
  .env.example                 # Documented non-secret configuration placeholders
  README.md
  frontend/
    package.json
    tsconfig.json              # Browser/DOM types
    vite.config.ts             # React plugin and local /api proxy
    index.html
    src/
      main.tsx                 # Mount React
      App.tsx                  # Minimal neutral scaffold placeholder
      vite-env.d.ts
  backend/
    package.json
    tsconfig.json              # Workers environment types
    wrangler.jsonc             # Worker entry and local configuration
    .dev.vars.example          # No real credentials
    src/
      index.ts                 # Hono app export and minimal health route
  contracts/
    package.json               # Shared TypeScript workspace package
    tsconfig.json
    src/
      index.ts                 # Empty export until API contracts are built
  database/
    migrations/
      .gitkeep
    seeds/
      .gitkeep
  docs/
    product.md
    technical-design.md
    delivery-plan.md
    scaffolding.md
  .github/
    workflows/
      ci.yml                   # Formatting, lint, typecheck and build
```

The frontend and backend remain separate packages in one repository. The contracts package is imported by workspace name and exposes only deliberate shared API definitions. There are no duplicated hand-maintained public request types across packages. Browser code never imports backend internals.

## Tooling and runtime

Use npm workspaces, strict TypeScript, Vite with React, Hono with Wrangler, ESLint and Prettier. At scaffold creation, select mutually compatible stable versions, pin the Node/npm development environment, and commit the resulting lockfile. Node runs local tooling; the deployed backend runs on Workers.

Root commands are dev, lint, format:check, typecheck and build. The dev command starts Vite and Wrangler together with a development process runner. Vite proxies /api requests to the local Worker. The frontend and backend each expose individual dev commands for debugging. The backend build bundles locally using a Wrangler dry run; build never deploys.

The Worker exposes only GET /api/health returning a small static JSON response. It makes no database or storage calls and reveals no configuration. Other business routes are not stubbed as working endpoints. The React entry displays only a neutral scaffold placeholder; it contains no navigation, product layout, forms or designed screens.

## Configuration boundary

Document future D1 and R2 binding names in setup notes. Do not invent production resource IDs, create cloud resources or require cloud credentials for boilerplate validation. Empty migration and seed folders reserve their location without imposing a schema. Later feature implementation creates bindings, migrations and seeds together.

Example environment files contain names and safe placeholders only. Ignore actual .env files, .dev.vars files, node_modules, build outputs and Wrangler local state while keeping example files tracked. Only explicitly public configuration receives a VITE_ prefix. Admin credentials remain backend-only when authentication is implemented.

## Completion criteria for the later scaffold stage

- A clean npm install from the committed lockfile succeeds with the documented development runtime.
- One root command starts the frontend and local Worker.
- The frontend placeholder renders and /api/health responds through the local proxy.
- Formatting, linting, typechecking and both builds pass.
- No live cloud account, secret, migration, product screen or external service is required to run the boilerplate.
- The README documents setup commands, package responsibilities and what is intentionally not implemented.

The boilerplate stage is complete. The next API foundation stage adds Swagger UI, the API contract, local SQL migrations and a working locations endpoint. See api-and-database.md. Product write endpoints and screens remain unimplemented.
