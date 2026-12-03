# Explicit action matrix and enquiry lifecycle

Enforced by Django permissions, protected AdminSite, queryset/object checks and shared service functions. Hiding a control is not the security boundary.

## Visitor

Allowed: current public catalog/details, approved demo entry, consented anonymous guided conversation, confirmed own submission, editable WhatsApp channel opening. Denied: enquiry reads, contact of other visitors, notes, draft/private preview, revisions, staff APIs and settings.

## Content editor

Allowed by `content_editor` group: add/view/change projects, features, media, demos, taxonomy, supporting pages and testimonials; private project preview and content-revision restore. Publication field is read-only by default. `publish_project` must be expressly granted by administrator for publish/unpublish/archive actions. Demo activation still requires host and isolation validation. Content edits to an existing published project update that content; use drafts/editor policy if owner review is required before every content change.

Denied: team users/groups/permission escalation, site/provider settings, private enquiries, exports, full conversations and operational evaluation controls. Role cannot be changed by an editor. Restoration preserves current publication and stable slug; it never bypasses publication permission.

## Enquiry handler

Allowed by `enquiry_handler`: view **assigned records only**; change permitted status/closure reason; add attributed internal notes; inspect approved summary, historical snapshots and state history for those records. Querysets and object checks apply in admin and JSON API.

Denied: unassigned records (404/API), assignment/reassignment, export, project publishing, settings, team changes and full chat access. Notes are append-only for handlers. Submitted metadata/contact fields are read-only in administration.

## Platform administrator

Bootstrap/user role management sets active staff/superuser status for this role. Allowed: catalog and publication, revision preview/restore, taxonomy/media/demo approval, all enquiries and assignment, permitted CSV export, team roles/additional grants, disable users, TOTP devices, settings/retention, approved evaluation cases, index jobs and operational alerts. Full chat text is restricted to this role and still governed by consent/expiry. Export escapes spreadsheet formula prefixes. Sensitive record deletion is an explicit operator command, not a public action.

Every disabled user's database sessions are removed. Active status is also checked on requests. With `REQUIRE_ADMIN_OTP=true`, staff admin login and private APIs require verified TOTP. Enabling stronger verification requires enrollment for every staff user; see bootstrap/operations guidance.

## State transition graph

- `new` → `review` or `closed`.
- `review` → `contacted`, `awaiting`, or `closed`.
- `contacted` → `awaiting`, `offered`, or `closed`.
- `awaiting` → `contacted`, `offered`, or `closed`.
- `offered` → `awaiting`, `agreed`, or `closed`.
- `agreed` → `progress` or `closed`.
- `progress` → `completed`, `awaiting`, or `closed`.
- `completed` → `closed`.
- `closed` is terminal. Reopening requires an explicitly reviewed policy/code change.

Every change stores previous/new state, responsible actor and timestamp. Closure requires an internal reason and records closure time. No transition is inferred from WhatsApp opening. Assignment is separately recorded via attributed non-sensitive audit event; new requests are initially unassigned for administrator triage.
