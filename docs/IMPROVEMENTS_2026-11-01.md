# Customer and staff workflow improvements — 1 November 2026

Active project: `C:/Users/HP/Desktop/DEMAVIO`. Local acceptance only; no production deployment was performed.

## Delivered

- Added `/track/`, linked from the shared footer and the saved-enquiry confirmation. The confirmation pre-fills only the random reference; no contact information is placed in the URL.
- Tracking is a same-origin JSON POST requiring both the complete random reference and a matching saved email or phone. Email matching is case insensitive; phone matching accepts the same Arabic-digit and punctuation normalization as intake.
- Tracking returns only reference, current status, creation time and status/date history. It excludes the brief, names, contact details, staff identities, internal notes and closure reasons. Wrong references and wrong contact data return the same message. Requests use the existing no-store response policy, global throttling and a per-reference limit. The tracking page is marked noindex with a no-referrer document policy.
- Staff queue supports kind, unassigned-only filtering, oldest/newest order and dated status badges. CSV export uses the same filters. Existing role and assignment restrictions remain enforced server-side.
- Staff detail shows the business, problem, budget, timing and multiline full execution brief. Its status selector shows only the current state and allowed next states. A newly saved note resets with the refreshed form. Overlapping detail requests cannot replace a newer response.
- Assistant adds reviewable revision shortcuts for simplifying the solution or clarifying implementation. These fill and focus the composer without silently calling the provider. Its waiting text reflects an outstanding request, with a longer-wait message after ten seconds, rather than invented provider stages.
- Reduced screen-reader announcement scope from the whole solution to a short status update. Added helpful connection, unreadable-response and assistant-timeout messages while retaining entered text.
- Optimized shared logo and homepage hero delivery using Next Image. Independent homepage/layout/admin reads run concurrently. Removed unused serialized enquiry props and their extra server query; the staff list fetches its existing paginated endpoint. Taxonomy configuration now performs one query rather than five.

## Verification

- All 46 isolated backend integration tests passed, including three new tests for tracking allowlist/contact verification, origin and rate-limit protection, and staff filters/order/assignment isolation.
- Production build and TypeScript passed. New source files formatted with the installed Prettier.
- 32 responsive combinations passed: home, assistant, contact and track at 320/390/768/1440 CSS pixels in Arabic/dark and English/light; no horizontal document overflow and a main heading on every page. Tracking results also passed all four widths.
- Real Gemini Arabic generation passed. Both revision shortcuts focused and populated the composer while preserving the displayed plan. Full solution handoff retained the implementation brief.
- Browser tested wrong-contact rejection, correct-contact status display, and preference switching. The complete AI → contact review → explicit consent → persisted reference → prefilled tracking → matching status path passed using synthetic data. Saving was disabled before consent.
- The 128px WebP logo response was 3,796 bytes, versus the 661,996-byte source PNG. This is an image-size measurement, not an overall page-speed percentage claim.
- Browser console recorded no JavaScript errors during exercised flows. Screenshots and responsive results are stored in `artifacts/improvements-2026-11-01/`.
- Three synthetic enquiries and the linked synthetic AI conversation were removed by their exact IDs after testing.

## Verification limits

Automatic approval review rejected creating a temporary administrator account because it would add privileged access without specific authorization. No account was created. Staff behavior was verified through isolated backend tests and build checks; authenticated staff browser interaction is not claimed. No physical-device test or full WCAG certification is claimed.

Owner-approved content, published real projects, hosting, production privacy/operations decisions and production acceptance remain separate tasks. This pass does not invent or approve them.
