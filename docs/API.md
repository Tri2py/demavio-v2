# API and data contracts

Base: `/api/v1/`. JSON UTF-8. Write requests use `Content-Type: application/json` and CSRF protection. The responsive browser obtains `csrftoken` from `/contact/` or `/assistant/`, sends `X-CSRFToken`, and retains same-origin cookies. Staff APIs use protected session authentication; TOTP verification is required when enabled. Future native clients must implement documented CSRF/session transport or add a reviewed token-authentication layer rather than bypassing server permissions.

Successful responses contain `operation_id`; responses include `X-Operation-ID`. Errors contain `error: {code, message, fields}` and `operation_id`, with Arabic messages. Validation: 400; unauthenticated/unauthorized: 403; inaccessible resource: 404; incompatible idempotency/offer/state: 409; unsupported body: 415; usage limits: 429; unavailable service: 503. Private paths use `Cache-Control: no-store, private`. There is no public enquiry-read endpoint or publicly readable request reference URL.

## Catalog

- `GET /health/`: checks database connectivity; returns `{status:"ok", operation_id}` with HTTP 200, or a generic JSON error with HTTP 503 during an outage. Never cached; does not expose credentials, database names, or exception messages. This is a connectivity probe, not a guarantee of schema, worker, or external-provider readiness.
- `GET /taxonomies/`: returns `taxonomies` grouped by `business`, `type`, `platform`, `technology`, and `tag`. Entries contain stable `slug` filter values and display `name`; empty groups return empty arrays.
- `GET /content/<slug>/`: returns `page: {slug, title, body, updated_at}` for approved services/about/FAQ/privacy/demo-terms content only. Unapproved and unknown pages return 404 even in development. Body is plain text, not trusted HTML.
- Unsupported endpoint methods return a JSON 405 error and an `Allow` header. A failed audit write during a database outage no longer prevents the API from returning its generic 503 response.

- `GET /configuration/`: public name/color, Arabic language/direction, assistant/demo switches, disclosed assistant mode, WhatsApp availability and contact URL. No credentials, private quotas or retention settings. Server operations still enforce switches.
- Project payloads also include audience, story, roles, operating requirements, media with alternative text and approved public download links. Private client files are not supported here.

- `GET /projects/`: `q`, `business`, `type`, `platform`, `availability`, `technology`, `demo=yes`, `sort=featured|newest|name`, `page`. Taxonomy filters use stable slugs; availability uses `ready|customizable|development|showcase`. Page size 9, all filters represented in browser URL. Returns `results`, `count`, `page`, `pages`. Public records only; production excludes fixtures.
- `GET /projects/<slug>/`: current published project with availability, actual and proposed features, limitations, platform/offer/pricing metadata, public URL and demo entry/availability. No draft, archived or private records.
- Optional comparable-price filtering is not exposed because no real comparable published-price inventory was provided. Price fields support none/fixed/from/custom and explicit currency.

## Confirmed enquiries

`POST /enquiries/` uses `docs/schemas/EnquiryInput.json`. Fields: UUID `idempotency_key`; kind `purchase|customization|new_solution|maintenance|general`; source `direct|project|assistant|services`; name; email and/or phone; summary; optional business/problem/budget/timing; up to 3 project IDs; literal `consent:true`, `reviewed:true`; optional conversation ID + possession token. New solutions require business/problem. Project purchase/customization require current appropriate project availability.

Example (synthetic):

```json
{
  "idempotency_key": "36f13b89-a4a3-46db-9664-31303b319d86",
  "kind": "general",
  "source": "direct",
  "name": "زائر تجريبي",
  "email": "fixture@example.test",
  "summary": "أرغب في مراجعة احتياج تجريبي مع الفريق.",
  "project_ids": [],
  "consent": true,
  "reviewed": true
}
```

Response: `{reference, created, persisted:true, operation_id}`. First confirmation inserts enquiry, offer snapshots, initial history and `enquiry_created` event atomically. Compatible retries return the same reference (`created:false`), including after project archival. Incompatible payload reuse returns 409. Concurrent database uniqueness races are re-read after rollback. Transport failure alone never confirms persistence.

## Conversation and handoff

`Requirements.skipped_fields` records skipped optional questions (offline/users/platforms/workflow/integrations/timing); missing values remain unknown. Output adds `question_fields`, demo entry/type, recommendation `review_notes`, comparison guidance and optional `proposal` with description, proposed features, open questions and disclaimer. Only visitor-selected project IDs enter the web handoff.

- `POST /assistant/start/`: `{consent:true, goal:"find"|"solve"}`. Returns anonymous UUID, secret possession token, declared mode and initial prompt. Token is hashed at rest.
- `POST /assistant/message/`: `MessageInput.json`: ID, token, bounded message, optional full structured `Requirements` correction. Returns validated `AssistantOutput.json`. No enquiry is created.
- `POST /assistant/handoff/`: `HandoffInput.json`: ID/token, edited summary, selected project IDs. Rechecks current projects and stores private summary/context in server-side session. Returns `/contact/?source=assistant` and `enquiry_saved:false`. Private requirements are never serialized into query parameters.

## WhatsApp

`POST /whatsapp/open/`: optional public project ID and editable short summary (280 characters). Configured number is server-controlled. Returns visitor-opened WhatsApp URL, `event:"whatsapp_opened"`, `enquiry_saved:false`. Link contains public project URL, never a private enquiry-read link. This event proves only the platform prepared/opened the channel; it is not a saved enquiry, message receipt or sale. No integration reads WhatsApp replies.

## Private staff APIs

- `GET /admin/enquiries/`: assignment/policy-filtered list, page size 30, optional reference `q`/`status` filters.
- `GET /admin/enquiries/<id>/`: permitted contact, summary, snapshots, history and internal notes. Unassigned handler access returns 404.
- `POST /admin/enquiries/<id>/`: validated state, closure reason, optional assignment and internal note. Assignment requires administrator. Invalid transitions and final closure without reason fail. Full conversation text is accessible only to administrators through protected conversation administration.

## Data relationships

Project → features/media/demo endpoints/taxonomies/revisions/knowledge index. Enquiry → immutable project/offer snapshots, status history, notes, optional conversation and assignment. Conversation → consented messages, structured requirements, expiry metadata and hashed possession token. Administrator → role/permissions, revocable database sessions, optional TOTP. Settings → editable identity/contact/quotas/toggles/retention. Audit events contain only event kind, entity ID, actor, operation ID and timestamp. Background jobs and approved synthetic evaluation cases/runs are persistent.
