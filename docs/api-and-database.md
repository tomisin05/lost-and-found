# API and database foundation

## Explore locally

Run npm run db:migrate, npm run db:seed, then npm run dev. Open http://127.0.0.1:5173/api/docs or http://127.0.0.1:8787/api/docs. The Swagger UI offers Try it out and loads assets from a CDN. The OpenAPI JSON is at /api/openapi.json.

Health and locations are implemented. Every PLANNED operation returns 501 NOT_IMPLEMENTED and performs no action. Authentication is not implemented and no admin credential is configured. Planned endpoints do not expose private data. Their contracts describe future behavior, not current runtime validation. No email endpoints exist.

## Endpoint inventory

All paths below use /api/v1 except the health endpoint.

| Method and path                 | Purpose                                         | Status                  |
| ------------------------------- | ----------------------------------------------- | ----------------------- |
| GET /api/health                 | Runtime health; no database check               | Implemented             |
| GET /locations                  | Active location dropdown                        | Implemented, SQL-backed |
| GET /posts                      | Filtered, paginated feed                        | Planned                 |
| POST /posts                     | Publish with optional photo and idempotency key | Planned                 |
| GET /posts/{id}                 | Public detail without email                     | Planned                 |
| GET /posts/{id}/photo           | Visible photo                                   | Planned                 |
| POST /posts/{id}/responses      | Claim or finder response                        | Planned                 |
| POST /admin/login               | Shared staff login                              | Planned                 |
| POST /admin/logout              | End session                                     | Planned                 |
| GET /admin/session              | Session and CSRF token                          | Planned                 |
| GET /admin/posts                | Staff feed and private contacts                 | Planned                 |
| GET /admin/posts/{id}           | Staff detail and responses                      | Planned                 |
| PATCH /admin/posts/{id}         | Correct content or update status                | Planned                 |
| DELETE /admin/posts/{id}/photo  | Remove photo                                    | Planned                 |
| POST /admin/posts/{id}/hide     | Public takedown                                 | Planned                 |
| POST /admin/semesters/reset     | Confirmed semester reset                        | Planned                 |
| GET /admin/semesters/reset/{id} | Reset progress                                  | Planned                 |

The shared OpenAPI contract defines fields, request bodies, multipart uploads, cookies, CSRF headers and errors. Public Post excludes email; StaffPost contains reporterEmail and private responses. Database administration is not exposed as generic API endpoints. Runtime validation and shared request types are added with each actual route implementation.

## SQL tables

| Table            | Stores                                                   |
| ---------------- | -------------------------------------------------------- |
| semesters        | Semester labels and active partition                     |
| locations        | Shared-space labels and optional room numbers            |
| posts            | Lost/found content, private email, visibility and status |
| responses        | Private claims and finder responses                      |
| media            | One photo reference per post and size/dimension metadata |
| admin_sessions   | Future hashed session and CSRF tokens, expiry            |
| staff_events     | Minimal shared-admin action records                      |
| idempotency_keys | Future pending/completed write reservations              |
| media_cleanup    | Object deletion retries and processing leases            |
| reset_jobs       | Future semester reset progress                           |

```mermaid
erDiagram
  semesters ||--o{ posts : contains
  locations o|--o{ posts : identifies_place
  posts ||--o{ responses : receives
  posts ||--o| media : has
  posts o|--o{ staff_events : records
```

The migration enforces foreign keys, enums, required found locations, at most one active semester, 10 MB photo limits, dimensions, unique photos and response compatibility. Responses to hidden, resolved or inactive-semester posts are rejected. Full email syntax, date validation, authorization, file decoding and rate limiting belong in future route implementation. SQL email checks do not verify mailbox ownership.

Deleting media, including by post cascade, queues its object key for cleanup. Photos will live in R2, not SQL. The cleanup queue exists, but its R2 processing worker is not implemented. Reset completion must wait for cleanup and expose its status through reset_jobs.

## Local configuration and verification

wrangler.local.jsonc uses a deliberately local-only ID. Migration and seed commands explicitly use --local. No cloud database was created, and deployment configuration remains separate. The repeatable local seed creates a development semester and TEST ONLY - Common space. It contains no real room numbers, identities or posts. Real locations come from the owner's inventory.

Add numbered migrations for later schema changes. Do not edit migrations after they are shared/applied to real environments. Tests check SQL constraints and media cleanup with in-memory SQLite, and CI also runs the migration against local D1. API tests check health, docs, missing-database errors and all planned routes. No product screens are added in this stage.
