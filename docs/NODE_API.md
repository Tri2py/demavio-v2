# Node API

The Next.js application serves `/api/v1/`. These handlers run in Node.js and query PostgreSQL through `DATABASE_URL`. The original `API.md` describes the retained Django implementation, not this runtime.

All JSON writes use POST, `Content-Type: application/json`, and an `Origin` equal to `PUBLIC_ORIGIN`. Staff endpoints additionally require the HttpOnly `demavio_session` cookie. Responses include an operation ID and are not cached. Validation, permission, and persistence checks happen on the server.

## Public routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/health/` | Database connectivity and Node runtime |
| GET | `/configuration/` | Public identity and feature switches |
| GET | `/taxonomies/` | Stable slugs and filter labels |
| GET | `/projects/` | Filtered, paginated public projects |
| GET | `/projects/<slug>/` | Published project details |
| GET | `/content/<slug>/` | Approved supporting content only |
| POST | `/enquiries/` | Reviewed, consented, idempotent enquiry |
| POST | `/assistant/start/` | Start consented structured discovery |
| POST | `/assistant/message/` | Bounded matching and editable requirements |
| POST | `/assistant/handoff/` | Store private, temporary contact handoff |
| POST | `/whatsapp/open/` | Prepare a configured channel link; does not save an enquiry |

Enquiry validation is defined in `server/contracts.ts`. Required fields include UUID `idempotency_key`, `kind`, `name`, email and/or phone, `summary`, `consent:true`, and `reviewed:true`. Retries with the same normalized payload/key return the existing reference; incompatible reuse returns 409. Project-linked requests revalidate publication and availability inside the transaction.

## Staff routes

- POST `/auth/login/`, `/auth/logout/`.
- Login accepts `{email,password}` and uses local password hashes and PostgreSQL sessions.
- POST `/auth/forgot-password/` accepts `{email}`; SMTP configuration is required.
- POST `/auth/reset-password/` accepts `{token,password,confirm}`; tokens expire after 15 minutes and are single use.
- POST `/admin/users/` creates a local staff account; administrators only.
- GET `/admin/enquiries/` with optional `page`, `q`, and `status`.
- GET/POST `/admin/enquiries/<id>/`: role-filtered details and validated status/assignment/note updates.
- GET/POST `/admin/projects/`; POST `/admin/projects/<id>/`: content editor/administrator only.
- GET/POST `/admin/content/`; POST `/admin/taxonomies/`: content editor/administrator only.
- GET/POST `/admin/settings/`; POST `/admin/sessions/revoke/`: administrator only.

Additional web administration routes:

- POST `/admin/upload/`: administrator/editor multipart `file`; validated PNG/JPEG/GIF/WebP (5 MB) or MP4/WebM (50 MB), UUID filenames. POST needs a same-origin header and staff session. GET `/media/<path>/` serves supported media with byte-range support.
- GET `/admin/projects/<id>/revisions/`; POST `/admin/projects/<id>/restore/` with `{revision_id}`: administrator/editor. Restoration creates a draft revision and retains current demo endpoints.
- GET `/admin/enquiries/export/`: the same search/status/assignment rules as the list, capped at 10,000 records; CSV formula escaping is applied.
- POST `/admin/users/<id>/` with `{role,active}`: administrator only, revokes changed account sessions and prevents self-lockout/last-admin removal.
- POST `/admin/taxonomies/<id>/`: update `{name,translations}` while keeping the slug.
- GET/POST `/admin/testimonials/`; POST `/admin/testimonials/<id>/`: administrator/editor; approval evidence is required to publish.
- GET `/admin/operations/`: administrator counts, events, service-configuration flags and latest maintenance run.
- POST `/admin/assistant/settings/`: administrator assistant limits and retention settings. Retention cannot be enabled without a published privacy page.
- POST `/admin/assistant/reindex/`: save a knowledge snapshot of eligible published projects.
- GET/POST `/admin/assistant/evaluations/`; POST `/admin/assistant/evaluate/`: administrator evaluation cases and persisted results. These evaluate structured matching, not an external AI model.

Project payloads accept `translations:{en:{...}}`, `tag_ids`, `fallback_approved`, `features`, `media`, `demos`, and `downloads`. Child IDs must belong to the edited project. Supplied collections replace that collection; omitted optional resource collections retain their existing rows. Demos retain IDs across edits. Published slugs cannot change. Private downloads are excluded from public reads. English content is selected with the `demavio_locale=en` cookie; identifiers remain stable.

Enquiry handlers can access only assigned requests. Editors cannot read customer requests. Project saves record revisions; archival removes the project from public discovery immediately.

## Verification

- Production build and TypeScript checks passed.
- PostgreSQL backend tests run with an isolated PGlite engine, including local authentication, permissions, password recovery, and transaction rollback.
- Local PostgreSQL recovery was tested against a separate database, including media and complete row-content comparison. External hosting, Docker deployment and SMTP delivery still require their configured infrastructure.

See `NEXT_MIGRATION.md` for database import, environment configuration, and the remaining legacy operating tools.

## Optional Gemini extraction (31 October 2026)

`POST /assistant/start/` accepts optional `external_ai_consent: boolean`, default false.
The choice is persisted on the conversation separately from storage consent. It cannot
be enabled by a message payload. Legacy sessions use local matching. Configuration
reports `assistant_mode: gemini_assisted` when configured; individual message responses
report actual mode and provider_status: ready, consent_required, not_configured,
not_used (explicit edits), unavailable or quota_exceeded. Errors fall back to local
results. Only a ready response means Gemini actually interpreted that message.
See GEMINI_INTEGRATION.md for the bounded provider contract.

## Generated implementation proposals

Assistant messages additionally return `solution` (validated structured plan or null)
and include it in the editable `summary`. Briefs may contain up to 16000 characters.
`POST /assistant/handoff/` accepts `solution_requested:true`; this requires a current
stored solution and forces kind=new_solution. Handoff still saves no enquiry. Reviewed
contact confirmation persists the full solution brief in the existing enquiry summary.
Migration 004 adds the conversation's latest solution. See AI_SOLUTIONS.md.
