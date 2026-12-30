# Technical design

## Architecture

The frontend uses React, TypeScript and Vite. The backend uses TypeScript and Hono on Cloudflare Workers. Workers is the execution runtime; this is not a persistent Node.js server. Backend dependencies must support Workers, and Node compatibility is enabled only where a selected dependency requires it. Cloudflare D1 stores relational data using SQLite-compatible SQL. Cloudflare R2 Standard stores photos. Cloudflare Pages serves the frontend on a free provider subdomain. There is no email provider, email queue, identity-provider integration or paid domain dependency.

R2 is the storage service interpreted from the owner's reference to an existing account. Use the existing account's free allowance and account-wide usage when calculating capacity; other projects consume the same allowance. Runtime references: [Cloudflare Workers](https://developers.cloudflare.com/workers/), [D1](https://developers.cloudflare.com/d1/), [R2](https://developers.cloudflare.com/r2/).

The API validates input, enforces staff sessions, manages post state and mediates photo access. Object storage is private; public image requests pass through the API so a taken-down post cannot expose its image through a permanent public bucket URL. Configure the API origin and credentialed CORS for the exact frontend origin. Development and production use separate data and secrets.

## Identity and shared admin login

Public submissions require a valid email with an exact, case-insensitive gmu.edu domain. Trim surrounding whitespace, parse the address, and compare the domain rather than using a loose suffix match. Reject addresses such as user@gmu.edu.example.com. The check verifies format only; the app treats the address as unverified contact information. Email ownership is never used as authorization to edit a post.

One shared admin username/password authenticates all staff. Store the username and a password verifier in server secrets, never in browser code or source control. Use an established password-hashing library and verify runtime resource requirements during the initial backend setup. Rate-limit login attempts and return a generic invalid-credentials response. Successful login creates a cryptographically random opaque session token; store only its hash in SQL. Use Secure, HttpOnly cookies, an eight-hour absolute expiry, logout invalidation, and server-side checks on every staff operation. Password rotation invalidates all sessions. Validate request origins and use CSRF tokens on cookie-authenticated mutations. Cross-origin deployment must use the cookie settings required by the chosen origins and test them in mobile browsers.

Audit entries identify the shared admin and time, not a named RA or CD. No individual staff accounts or password-reset email workflow is built.

## State and data model

Use opaque random IDs, UTC timestamps, foreign keys and parameterized SQL. The initial migration is database/migrations/0001_initial.sql. The database enforces at most one active semester; initialization and the future reset transaction ensure one exists. See api-and-database.md for implementation status.

| Table            | Fields and constraints                                                                                                                                                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| semesters        | id, label, active; exactly one active semester.                                                                                                                                                                                                        |
| locations        | id, unique slug, label, optional shared-space room_number, active. Seed the owner's supplied location inventory.                                                                                                                                       |
| posts            | id, semester_id FK, kind (lost/found), item_type, optional description, location_id FK, optional event_date, reporter_email, state (posted/received/resolved), hidden_at, created_at, updated_at, received_at, resolved_at. Found requires a location. |
| responses        | id, post_id FK, kind (claim/finder_response), email, optional private_detail, created_at. Claims target found posts; finder responses target lost posts. No verification fields.                                                                       |
| media            | id, unique post_id FK, unique private object_key, MIME type, byte_count, width, height, created_at. One photo per post; byte_count <= 10,000,000.                                                                                                      |
| admin_sessions   | id, unique token_hash, created_at, expires_at. No raw session tokens in SQL.                                                                                                                                                                           |
| staff_events     | id, action, nullable post_id, actor='shared_admin', timestamp, minimal non-sensitive metadata.                                                                                                                                                         |
| idempotency_keys | key, operation, request_digest, resulting_resource_id, expires_at. Prevent duplicate submissions from retries.                                                                                                                                         |
| media_cleanup    | object_key, status, attempts, next_attempt_at. Retry failed object deletion and clean up orphan uploads.                                                                                                                                               |

Index active feed queries by semester/state/hidden_at/kind/created_at and location, responses by post_id, and session expiry. Public response serializers explicitly select safe fields: item type, description, shared-space location, event date, status, timestamps and photo route. Never serialize reporter_email or response details publicly.

Post transitions are posted -> received -> resolved, with posted -> resolved also allowed for staff closure. Staff can reopen a resolved post by sending state unresolved: clear resolved_at and return the post to received if received_at is set, otherwise posted. Repeated identical status requests are idempotent. Hidden state is independent of resolution. Reject responses to resolved, hidden or removed posts. Record state changes and audit events atomically. Claims do not trigger custody or resolution changes.

## API contract

Routes use /api/v1 and structured JSON errors with code, message, field errors where relevant, and request ID. Feed queries use cursor pagination and a bounded page size. Dates cannot be in the future. Apply explicit length limits to descriptions and private details.

| Method and route                       | Behavior                                                                                           |
| -------------------------------------- | -------------------------------------------------------------------------------------------------- |
| GET /locations                         | Active dropdown entries.                                                                           |
| GET /posts?kind=&location=&q=&cursor=  | Public feed; unresolved posts only, never resolved or hidden records.                              |
| GET /posts/:id                         | Public safe fields for visible posts, including resolved status.                                   |
| POST /posts                            | Multipart fields and optional photo; validate and publish immediately. Require an idempotency key. |
| GET /posts/:id/photo                   | Stream stored photo only if post is publicly visible and photo exists.                             |
| POST /posts/:id/responses              | Store a claim or finder response immediately; email required, no notification.                     |
| POST /admin/login                      | Shared credentials -> session cookie.                                                              |
| POST /admin/logout                     | Invalidate session and clear cookie.                                                               |
| GET /admin/session                     | Current session state for staff UI.                                                                |
| GET /admin/posts; GET /admin/posts/:id | Staff views including emails, all responses, hidden records and a resolved filter.                 |
| PATCH /admin/posts/:id                 | Staff correction of public fields or status, with audit event.                                     |
| DELETE /admin/posts/:id/photo          | Remove photo visibility immediately and enqueue object deletion.                                   |
| POST /admin/posts/:id/hide             | Immediate public takedown, including image access; queue image deletion.                           |
| POST /admin/semesters/reset            | Explicit confirmed semester reset; invalidate prior public access and clean up prior content.      |

There are no draft-verification, email-notification, magic-link management, or email-retry endpoints. Residents do not edit posts through an unverified email address; staff handles corrections.

## Photo handling

One optional JPEG, PNG or WebP photo per post; maximum 10,000,000 bytes. Reject videos, SVG, GIF, animated content and mismatched file types. Enforce limits while reading the upload, not only after buffering it. Bound total multipart body size and reject excessive dimensions using a defined pixel limit (20 megapixels). Inspect the actual file structure with maintained parsing libraries; do not trust filename extensions or Content-Type. Store a random object key unrelated to the email or original filename. Serve a fixed validated image MIME type with nosniff and no public caching so moderation takes effect on subsequent requests.

Use browser resizing and metadata-free export for supported photos to reduce transfer size; server-side validation remains mandatory because client checks can be bypassed. Do not represent browser processing as a server guarantee that all embedded metadata is removed. The public upload notice tells users that photos are public. There is no external paid image-processing service or mandatory prepublication moderation.

Validate fields and file before publication, write the private object, then commit the post and media reference in SQL. If SQL fails, delete the object or enqueue orphan cleanup. If photo storage fails, report that the post was not published and offer retry or submission without the photo. Never silently discard the requested photo. Idempotency handles request retries after uncertain responses.

## Moderation, retention and reliability

Staff manually removes malicious or inappropriate content. Render descriptions as text rather than HTML. Apply server-side rate limits to posts, responses and login. A simple privacy notice explains public content, staff-only unverified emails, and semester retention. Do not log credentials, session tokens, emails or private details.

There is no automatic post expiry. On semester reset, first make the previous semester inaccessible to public and staff browsing, then remove its posts/responses/media references in bounded jobs and delete corresponding R2 objects with retries. Retain only minimal non-personal operational audit events. An incomplete reset reports its cleanup status and retries safely; it cannot expose the previous semester again. Backups follow the semester cleanup policy and are not treated as indefinitely retained copies.

Database and object-store failures show actionable errors. Provide a simple office fallback on outages. Monitor account quotas, errors and storage usage. Test restore using non-production data. The application makes no promise of staff presence and sends no email.

## Repository layout

- frontend/: React + TypeScript application.
- backend/: TypeScript + Hono Worker API.
- database/migrations/: D1 SQL schema and migrations.
- database/seeds/: location and semester configuration.
- contracts/: API request/response definitions.
- docs/: implementation specifications.

Local development uses Wrangler's local D1/R2 support. The repository uses npm workspaces and one root package-lock.json. Frontend and backend use separate TypeScript configurations for browser and Workers environments. contracts/ is a shared TypeScript package for public API types and runtime validation schemas; it contains no server secrets or database models. CI initially checks formatting, linting, typechecking and builds. Migration and behavior tests are added with the corresponding features. See [Scaffolding specification](scaffolding.md) for the initial boilerplate boundary.

The schema also includes reset_jobs for durable reset progress and csrf_token_hash on admin_sessions. GET /api/v1/admin/semesters/reset/{id} is the planned progress endpoint. The reset handler must activate the next semester and create its job atomically; its cleanup worker is not implemented.
