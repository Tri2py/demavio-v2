# Current frontend conventions

The active implementation is Next.js App Router, React, TypeScript and server route handlers. The Django templates and older static scripts remain historical references; do not load their DOM controllers alongside React.

## Components and styling

- Reuse `components/Icon.tsx`, translated display strings, and the established Demavio identity.
- `assets/refinement.css` provides current dark/light tokens; `assets/interface.css` owns current React screen component classes. Use logical properties for RTL/LTR and the existing spacing/type/radius tokens.
- Keep content visible without entrance animation; respect reduced motion. Media must have dimensions, alternate text or an explicit decorative empty alt, and no automatic video playback.
- Native controls, visible focus, at least 16px phone inputs, and layouts that shrink without horizontal scrolling remain the defaults. Fieldsets and grid children must allow min-inline-size: 0.
- Do not style every form as a nested panel. Account recovery uses one outer surface and an unboxed inner form.

## Forms and states

Contact has prepare, review/consent, and server-confirmed saved stages. Never infer persistence from a click. Preserve the payload and idempotency key for a retry; returning to edit preserves entered values and restores focus. Budget and timeline are optional disclosures. At least one contact method is required.

Assistant goal choices, waiting feedback, grounded results, and editable handoff summary remain distinct. Do not replace unconfigured AI with a claim of broad language understanding. The direct contact/catalog fallback stays reachable.

The catalog preserves filters in URLs, with removable chips and an intentional empty state. Owner-requested empty projects must remain empty; no invented examples or business proof.

Supporting pages may show a prepared shell while content awaits approval. Never expose unpublished body text or imply approval of privacy/demo terms. Pending pages are noindex. Unknown routes remain unavailable.

## Verification

Run `npm run typecheck` and `npm run build`, then verify actual interaction in the browser: review/edit preservation, consent gating, optional disclosures, navigation/Escape focus, language/direction, theme, empty states and console errors. Avoid testing real customer data or saving test enquiries to the running database. Record the actual viewport/device coverage; a narrow browser is not physical-device certification.

## Solution UI (31 October 2026)
`components/SolutionPlan.tsx` is presentation only: `Assistant` owns requests, consent, solution state and execution handoff. Keep the editable full brief controlled by the parent when its details disclosure closes. Place storage and optional provider consent after the problem field and before submission; neither may be silently inferred. The contact review preserves line breaks and requires the existing explicit final save. See FRONTEND_POLISH_2026-10-31.md for responsive and interaction evidence.

## Workflow controls (1 November 2026)
Use `useLocale()` for rendered date formatting; reading document.lang during render can retain stale dates when the language changes. Assistant revision shortcuts fill/focus the composer and require explicit submission. Announce a short result status rather than an entire generated plan. Keep the staff status selector aligned with shared `enquiryTransitions`, and reset the edit form after a saved note to prevent accidental duplication. Tracking renders only the server allowlist.
