# Content management and demo integration

## Publish an owner project

1. Administrator creates team users and chooses editor/handler/administrator role. Grant `publish_project` explicitly to any editor who may publish; editors cannot grant themselves permissions.
2. Create business/type/platform/technology/tag taxonomy. Add project name and stable slug, descriptions/problem, audience, availability, actual platforms/roles, operating requirements, limitations and story.
3. Add features individually, **implemented** only when verified. Proposed items appear in their own section and never become assistant implemented claims.
4. Add PNG/JPEG/WebP images with alternative text. Server checks size ≤5MiB, supported decoded format and ≤24 million pixels. Video is a validated HTTPS link with an explicit explanatory label; playback is visitor initiated. Use approved schematic fallback when real imagery is missing.
5. Fill every offer element: usage/source rights, installation, hosting, support and updates. Unknown is explicitly unknown. Price may be unlisted, fixed, starting-from or customization-based; published amounts require currency. There is no checkout, payment or code-delivery mechanism.
6. Preview privately; publish with permitted action. Draft/published/archived is independent of ready/customizable/development/showcase. Published showcase projects remain discoverable without a purchase/customization CTA.
7. Use featured ordering, change history and content-revision restoration. Restore changes content/features/taxonomy/offer, preserves current publication and stable slug, and does not replace uploaded media or external demo configuration. Once published or linked, slug changes are retained as the old stable URL rather than breaking historical links.

Publication writes queue index jobs; public pages/recommendation verification read current authoritative records without waiting for the worker. Historical enquiries keep offer/feature snapshots after edits/archive or even project deletion (`SET_NULL` snapshot relation).

## Supporting content and testimonials

Public downloads: add explicitly public HTTPS links in the project's download inline, with a descriptive label and approval flag. Only approved links appear on public pages/APIs. Do not enter private delivery links, signed tokens or client files. New content revisions retain these entries; restoring an older revision without download data leaves current entries unchanged.

Before publishing, inspect the Arabic completeness checklist in the editor/private preview. First publication and last archive dates are read-only lifecycle fields. Stable slugs remain locked after unpublishing. Historical dates recovered by migration come from saved revisions; missing history stays unknown.

Manage pages `services`, `about`, `faq`, `privacy`, `demo-terms` as plain text. Templates escape content; no arbitrary uploaded HTML/scripts. Temporary pages are visible only in development; unapproved production pages return a clear 503 until approved. Supply real owner/about/contact/privacy content before launch. Approved testimonials require documented customer approval evidence; no testimonials were seeded.

## Demo types

- `live`: real externally hosted trial application.
- `install`: approved test-install link.
- `representation`: limited interactive web representation.
- `video`: explanatory video, never labeled a live application.

Every endpoint documents platform, allowed roles, description of what can be tested, status (`active`, `unavailable`, `disabled`), isolation approval, cleanup policy and configurable suggested session duration (default 30 minutes). Before opening, the visitor sees this information and demo terms. Open occurs through CSRF-protected POST in a separate tab and records `demo_started` (video uses `video_opened`).

## Approve a real external demo

1. Provide a real HTTPS URL without credentials, and add its exact host to server `DEMO_ALLOWED_HOSTS`.
2. Supply owner-verified isolation evidence: separate data/files/credentials, non-real data, constrained roles, disabled real messaging/external actions and clear shared-environment or real session behavior.
3. Record truthful cleanup/reset and limits. This platform does not create accounts, reset another system or enforce external expiry unless an actual integration is built and tested.
4. Validate and activate through administration. Non-video activation requires isolation approval. A changed allowlist, global disable or failed link check makes opening unavailable without breaking the details page.
5. Worker link checks validate DNS addresses as public, pin the checked IP with verified hostname TLS, use HEAD with a four-second socket timeout and never follow redirects or inspect interaction. Failed checks trigger internal operational alerts and contact/video fallback.

There is no embedding, external demo-control API or `DemoSession` table because no such integration was supplied. Add those only with owner-approved integration contracts, reset/expiry/session-limit tests and production-isolation evidence.

The local seed's representation is genuinely interactive (client-side filtering) but clearly limited. It reads fixed fictional items, has no data-write API, no production credentials and no external effects. It is not an invented external product or full application demo.
