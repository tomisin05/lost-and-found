# Product requirements and user journeys

Status: MVP implementation specification, 29 December 2026. The owner's latest decisions govern this specification. The two supplied PDFs provide background requirements.

## Product scope

The app gives Potomac Heights one building-wide feed for lost and found items. It runs in a phone browser with no installation or resident account. A single building-wide QR code opens the home page. Users select locations in the form; QR codes do not prefill locations.

Anyone can browse. Posting requires a syntactically valid email whose domain is exactly gmu.edu. The app publishes valid submissions immediately without verifying mailbox ownership or sending email. GMU is the domain intended by the spoken reference to GNU. Email is the only collected identity field; the app does not collect names, G numbers, telephone numbers or resident room numbers. Staff use their existing systems outside the app when they need additional identity information.

Posts appear anonymously to public visitors. Only logged-in staff can see submitted email addresses and private response details. Text and photos are user-supplied public content, so forms tell users to omit identifying information. Staff remove inappropriate content manually after publication.

## Resident journeys

1. **Browse:** Scan the QR code or open the link. Browse lost/found tabs, filter by item type and location, and open a post.
2. **Report lost:** Enter item type, optional description, optional location and date, GMU email, and an optional photo. Submit and see the new post immediately.
3. **Report found:** Enter item type, required location, optional description and date, GMU email, and an optional photo. Submit and see instructions to bring the item to the Potomac Heights office. Drop-off does not depend on someone claiming the item.
4. **Claim a found item:** Select "That's mine," supply a GMU email and optional private identifying detail, and submit. The claim is immediately visible to staff. The confirmation directs the claimant to the office; it does not confirm ownership or guarantee availability.
5. **Respond to lost:** Select "I found it," supply a GMU email and optional private detail, and submit. The response is visible to staff and the finder receives office drop-off instructions.

Responses use the same email format check as posts. There is no verification, notification, chat, public contact information, or resident self-service account. Staff handle corrections and removals.

## Photos

Each post supports one optional photo in the MVP. The maximum is 10 MB (10,000,000 bytes) per photo, enforced by the browser and server. Supported formats are JPEG, PNG and WebP. Videos and animated images are rejected. Photos are stored in object storage; SQL stores the object reference and metadata.

Photos publish with the post after file validation. There is no prepublication approval queue or special-item category restriction. Staff can remove a photo or take down the entire post. The interface explains supported formats and the size limit before upload and lets users continue without a photo if uploading fails.

## Office and staff

The CD has agreed to receive, store and return items. All handoffs and identity checks happen offline at the office. The app does not schedule pickups, verify identity, check staff presence, or enforce office hours. Typical coverage is CD daytime hours of 9 a.m.-5 p.m. and RA hours of 8 p.m.-midnight; these are context, not guaranteed availability or a scheduling rule.

All staff share one admin username and password. The staff view displays post emails and all claims/responses. Staff mark physical items received, mark posts resolved after return, remove inappropriate photos, and take down posts. The app does not attribute an action to an individual staff member when everyone uses the same login.

## Post lifecycle and retention

Posts start as `posted`. Staff can mark `received` when an item reaches the office and `resolved` when the matter is closed. Staff can resolve directly from `posted` when no receipt record is needed. Staff can reopen a resolved post, which returns it to `received` if it was ever received and otherwise to `posted`. Claims and finder responses do not change the post's state automatically.

The public feed shows only unresolved posts. Resolved posts remain stored, and only staff can list them. A direct link to a resolved post still opens with a clear label, and it does not accept new responses. Staff takedowns disappear from all public views, including direct post and image links.

Unresolved and resolved records remain stored during the semester. The MVP has no automatic expiry or deletion schedule. Semester rollover is a staff maintenance action that clears the previous semester's posts, responses and photos to start fresh. It requires an explicit staff confirmation and is not triggered by a calendar date.

## Acceptance criteria

| Area      | Required behavior                                                                                                                                                                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feed      | Mobile lost/found views, item/location filters, newest-first order, unresolved posts only, shareable detail URLs, loading/empty/error states.                                                                                                                    |
| Forms     | Email required, exact gmu.edu domain check, immediate publication, required found location, optional lost location, optional photo up to 10 MB, clear validation and duplicate-submit protection.                                                                |
| Location  | Dropdown uses a configurable list of building locations and their assigned room numbers. The owner supplies the authoritative inventory; production labels are loaded from that list. Shared-space room numbers are location data, not resident identity fields. |
| Privacy   | Public API never returns emails or private response details. Staff endpoints require an authenticated session.                                                                                                                                                   |
| Claims    | Multiple claims allowed; staff sees all. Claims do not prove ownership or reserve an item.                                                                                                                                                                       |
| Staff     | Shared login, resolved filter, view private contacts, change status, remove photos, take down posts. No pickup scheduling or individual staff account management.                                                                                                |
| Retention | No timed expiry; explicit semester reset removes previous-semester content and media.                                                                                                                                                                            |
| Mobile    | Usable on small screens, touch, keyboard and screen readers; clear upload progress and retry behavior on slow connections.                                                                                                                                       |

## Out of scope

Email verification, email notifications, resident accounts/profiles, phone numbers, G numbers, university directory integration, chat, rewards, multiple buildings, video, location-specific QR codes, automated special-item handling, and digital pickup verification are excluded from the MVP.
