> Update, 31 October 2026: the active Next.js/Node runtime now supports opt-in Gemini extraction, configured and verified locally. See [GEMINI_INTEGRATION.md](GEMINI_INTEGRATION.md) for current consent, limits, fallback and verification. Earlier structured-only/provider-pending notes below describe the prior milestone.

# Web implementation status

The active implementation is Next.js + React + Node.js + PostgreSQL. This document updates the earlier spec audit; the owner chose to complete web first and defer external integrations and Android/iOS. The restored site design, Arabic/English controls and light/dark themes are retained.

## Implemented and exercised locally

- Database-backed authoring of English project/feature/media/demo/download/taxonomy/page content, with Arabic fallback and stable identifiers.
- Project resource editing: tags, implemented/proposed features, image/video uploads, ordered media, externally hosted download links with publication approval, demo types/states/isolation/cleanup descriptions and allowed domains.
- Publication completeness checks, stable published slugs, protected draft preview and revision restoration as a new draft. Demo IDs and current operational configuration survive restoration.
- Public project galleries, video controls without autoplay, Web Share/copy fallback, operating/platform/technology details and view events.
- Enquiry search, status filters, pagination, permission-filtered CSV export, assignment/status history, attributed notes and project snapshots.
- Staff activation and role editing, session revocation, self-lockout/last-admin protection.
- Taxonomy editing and testimonial publication gated by evidence of consent.
- Administrator event counts, service-configuration flags, assistant quotas, privacy-gated retention settings, knowledge snapshots and approved evaluation runs.
- Structured assistant discovery goals, individually editable answers, optional workflow/integration/timing questions, explicit proposal questions and verified handoff into the contact form.
- Contact review with up to three selected projects and explicit consent before saving. WhatsApp supports a short editable message when configured, and links to the contact form while unavailable.
- Node.js maintenance, optional safe external demo checks, encrypted logical database/media backups and separate-target recovery. Production workers compile to JavaScript.

Backend checks run against isolated PGlite. Browser checks against local PostgreSQL exercised project creation, upload, edits, draft restoration, private preview, public English, byte-range responses, all seven administration tabs at desktop/mobile widths, multi-project contact review and no client-side JavaScript errors. Recovery verified complete row contents and an uploaded media file in a separate database. Test projects/uploads are removed after verification.

## Requires actual owner content or external configuration

- Real published projects, screenshots/videos, offer terms and approved English copy. The original three projects remain marked development examples.
- Approved services/about/FAQ/privacy/demo-terms text and genuine testimonial consent. The implementation does not approve supplied placeholder text on the owner's behalf.
- Real hosted demos and downloads, allowed hostnames and app-specific data isolation/reset/session integration. A descriptive session duration alone does not enforce an external session.
- A business WhatsApp number and SMTP credentials/delivery verification.
- Choice, credentials and end-to-end evaluation of an external AI provider. The working assistant remains bounded structured matching with explicit proposed work.
- Production hosting, Docker execution, off-machine backup storage, monitoring and deployment recovery exercises.

## Deferred by scope

Android/iOS, registered customer accounts, synchronized favourites, push notifications, comparison, client workspace and other later-phase additions remain outside this web implementation. No payment gateway or automatic code delivery has been introduced.
