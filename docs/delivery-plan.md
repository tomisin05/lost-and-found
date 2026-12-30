# Delivery plan and zero-cost operation

## Delivery requirements

The MVP uses React/TypeScript, a TypeScript + Hono API on Cloudflare Workers, SQL data storage and optional photos. It serves Potomac Heights only. Public submissions appear immediately with an unverified gmu.edu email kept private. Staff shares one admin login. Email verification and notification work is excluded.

## Hosting and cost controls

Use Cloudflare Pages, Workers Free, D1 Free and R2 Standard within the account's included allowances. Use provider subdomains. No paid plans, domain purchases, paid identity provider, paid image service or email service are part of the MVP.

Published allowances below were checked on 29 December 2026. They describe provider limits, not unlimited free capacity.

| Service      | Included allowance and implementation consequence                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workers Free | 100,000 requests/day with a CPU limit. Keep request processing bounded and measure authentication and photo parsing in the deployed runtime. [Pricing](https://developers.cloudflare.com/workers/platform/pricing/).                                                         |
| D1 Free      | 5 million rows read/day, 100,000 rows written/day, 5 GB account-wide, maximum 500 MB per free database. Index feed queries and paginate. [Pricing](https://developers.cloudflare.com/d1/platform/pricing/), [limits](https://developers.cloudflare.com/d1/platform/limits/). |
| R2 Standard  | 10 GB-month storage, 1 million Class A operations and 10 million Class B operations per month. These allowances are shared with other projects in the existing account. Overage is billable. [Pricing](https://developers.cloudflare.com/r2/pricing/).                       |

The application's operating budget is $0. Configure storage and request budgets below the remaining free allowances, count uploads/deletions/reads and retries, and refuse new uploads or image reads when the application budget is exhausted. Track account-wide usage, including existing projects, and disable photo operations when insufficient allowance remains. Budget controls must apply to every route and cleanup job that accesses R2. Do not expose a public bucket URL that bypasses those controls.

R2's included allowance is not a provider-enforced zero-dollar cap. Application counters and alerts cannot guarantee no charge caused by unrelated projects or other account activity. Deployment must validate the account's billing controls and available allowance; the documentation does not authorize paid usage. This is a technical operating constraint, not an unanswered product decision.

## Implementation sequence

1. **Boilerplate:** Follow [Scaffolding specification](scaffolding.md). Create the npm workspace, React/Vite entry point, Hono Worker entry point, shared contracts package, tooling and empty database directories. Validate local startup, typechecks and builds. No product screens, business endpoints, schema migrations, authentication, uploads, cloud provisioning or deployment are included in this step.
2. **API and storage:** Create D1 migrations and active-semester configuration, and load the owner's authoritative location inventory. Configure local D1/R2 bindings. Implement exact email-domain validation, posts, one-photo uploads, safe public serializers, feed filtering, pagination and idempotency. Verify file size/type/dimension limits in the actual runtime.
3. **Mobile interface:** Build lost/found tabs, post details, lost/found forms, location dropdown, optional camera/library photo selection and upload progress. Use one QR destination pointing to the home page.
4. **Responses:** Implement That's mine and I found it submissions with staff-only emails and optional private details. Show office instructions without availability promises. No email is sent.
5. **Staff tools:** Implement shared admin login, secure sessions, private post/response views, status updates, public-content corrections, photo removal and takedown. Pickup identification stays offline.
6. **Semester operation:** Implement the explicit semester reset and retryable image cleanup. Add quota controls, storage monitoring and backup/restore procedures.
7. **Validation and rollout:** Test phones, accessibility, low bandwidth, input validation, public/private access boundaries, shared-login expiration, moderation and quotas. Publish the app and print the single QR code after implementation passes these checks.

## Acceptance checks

- A scan opens the mobile home page with no location preselected and no account requirement.
- A valid gmu.edu post publishes immediately; no email verification screen or notification is used. Wrong domains, deceptive suffixes and invalid addresses fail server-side validation.
- Found location is mandatory; lost location is optional; labels match the supplied building inventory.
- A photo at the 10,000,000-byte limit is accepted if otherwise valid. An oversized, malformed, animated or unsupported file is rejected clearly. Posting without a photo succeeds.
- Retrying a completed submission does not create duplicate posts or images. Storage/SQL failures do not leave publicly visible incomplete posts.
- Public list, detail and photo routes reveal no stored email or private response data. Staff routes reject unauthenticated requests. Shared credentials and raw session tokens never appear in browser source or logs.
- Multiple claims remain visible to staff. Claims do not reserve an item or change its state. Resolved and hidden posts reject new responses.
- Staff can mark received/resolved, reopen resolved posts, correct content, remove photos and hide posts. Hidden direct URLs and image URLs stop serving content on subsequent requests.
- Resolved posts remain stored and listed only in the staff resolved filter; the public feed never returns them; no scheduled expiry runs. A confirmed semester reset clears previous-semester content and media with retryable cleanup.
- Login rate limits, logout, expiry, password rotation and CSRF protection work. Audit records identify the shared account without claiming individual attribution.
- Mobile camera/library input, accessible labels, keyboard navigation, small screens, upload retry, database outage and exhausted quotas have usable states.

## Operational ownership

Staff handles inappropriate content and physical item returns. The application stores the supplied email so staff can use existing institutional systems offline. No separate special-item workflow or pickup scheduling is built. The location inventory is an input supplied by the owner, not a set of guessed building room numbers. Semester reset is a deliberate maintenance operation, not an automatic calendar task.
