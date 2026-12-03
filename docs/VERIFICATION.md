# Actual verification results — 13 October 2026

## Current Node.js web verification — 17 October 2026

- 30 isolated backend tests passed, covering authentication, permissions, transactions, enquiries, project resources, translations, revisions, staff changes, evaluations, retention and encrypted archive authentication.
- TypeScript and the Next.js production build passed; maintenance/backup workers compiled to JavaScript and ran with Node.js.
- Browser verification against development and standalone production servers passed project creation/upload/edit/restore/preview, English publication, media byte ranges, all seven admin tabs at 390/1440px, multi-project contact review and consent gating, with no JavaScript errors.
- Production English/light/mobile assistant discovery, individual question answers and structured handoff into the contact draft passed. Language/theme switching preserved unsaved enquiry and reset-password inputs.
- A separate local PostgreSQL restore passed for all 31 application tables with full row-content comparison and an uploaded media file. The running database was not overwritten. Temporary test projects/uploads were removed.
- External SMTP/WhatsApp/AI/demos, Docker execution, remote hosting, full accessibility conformance and physical-device/native tests remain unverified or deferred. Historical results below are not proof for the current Node runtime.

## Hero and frontend refinement — 15 October 2026

- **14 browser acceptance groups passed**, including pointer/RTL-keyboard featured project switching, no-JavaScript fallback and existing search, demos, private handoff, confirmed persistence, staff follow-up and retry journeys.
- **20 route/viewport combinations passed** without document horizontal overflow: home, catalog, project details, assistant and contact at 320, 390, 768 and 1440px.
- Desktop and mobile homepage screenshots were inspected. Evidence: `artifacts/frontend-home-1440.png`, `artifacts/frontend-home-390.png`, and refreshed `artifacts/e2e-results.json`. Browser checks use reduced motion; physical devices and full accessibility conformance were not tested.
- Django system checks passed and static assets were collected. The local development server was restarted because its template cache retained the previous homepage on the first browser run; the final run verified the new heading and all three featured selectors explicitly.

## Word specification alignment — 15 October 2026

The correction pass described in `SPEC_ALIGNMENT.md` was verified on the local fixture database:

- **34 integration tests passed** in 4.489s. Added coverage includes optional-question skips/context preservation, authoritative demo links, new-solution proposals, public download approval, publishing readiness/dates, stable slugs after unpublishing, non-sensitive view events, zero-price display, shared configuration/content APIs and no-JavaScript review/edit.
- **12 browser acceptance groups passed** in headless Chromium. Existing 10 journeys now also assert usable recommendation demos, skipped questions and selection of only one project for handoff. Two new groups verify a clearly labeled mobile new-solution proposal without invented project cards, and no-JavaScript review/edit without persistence.
- A no-JavaScript browser context initially hit an element-stability timeout. The final run used reduced motion consistently with the existing browser suite and passed all 12 groups. Motion-specific behavior is not covered by this result.
- All seven structured CLI scenarios passed; approved cases **6/6**. System checks passed; migration drift check reported no changes. Migration 0005 applied locally, API schemas regenerated and static assets collected.
- Mobile proposal screenshot: `artifacts/spec-proposal-mobile.png`, visually inspected. Browser results: `artifacts/e2e-results.json`; integration log: `artifacts/spec-tests.log`. Synthetic browser records were cleaned up by the script.

No new production load, external-provider, physical-device, screen-reader or full accessibility-conformance result is claimed. Earlier measurements below remain historical. The native mobile app and the external inputs listed in `SPEC_ALIGNMENT.md` remain separate delivery work.

## Functional and persistence verification

`manage.py test`: **26 tests passed**; final recorded run 8.866 seconds. Django system checks passed and `makemigrations --check --dry-run` reported no changes. A production-configured `check --deploy` with a fresh secret/HTTPS origin also reported no issues. Migrations were applied to a real local SQLite database and isolated test databases. Static collection succeeded. Production-path tests additionally verify fixture project/demo exclusion.

Coverage: public Arabic screens; search/filter/pagination; draft/archive exclusion including stale index; accurate showcase/proposed-feature states; validated publication/media/demo URLs; idempotent same-reference retries after committed responses and archival; conflicting-payload rejection; offer snapshot persistence; name/contact/review/consent/new-solution conditions; separate WhatsApp events; public/private endpoint and CSRF isolation; editor permissions; assignment-only handlers; attributed notes/history/status transitions; disabled-session revocation; optional stronger verification; demo unavailable/global-disable fallback; structured Arabic/dialect outcomes and corrections; possession tokens/quotas/provider failure; private editable handoff; no-JavaScript reviewed submission; retention; approved evaluations and malformed private update validation.

`manage.py evaluate_assistant`: six synthetic development scenarios passed, corrected-offline scenario passed, and approved-case run recorded **6/6**. These validate the structured adapter on fixture records; they do not establish live-model or real owner business accuracy.

## Browser journey

`scripts/e2e.py`: **10 acceptance groups passed** on headless Chromium 153:

1. Arabic RTL, desktop home and keyboard skip-link activation.
2. Search, URL-preserved filters and implemented/proposed project details.
3. Review before persistence; request committed then response deliberately lost; retry returned the same database reference/one record.
4. Browser offline and injected HTTP 503: no false success; online retry preserved values and saved once.
5. WhatsApp popup/event without enquiry creation or inferred sending.
6. Separate-tab, isolated read-only interactive local representation.
7. Guided search, offline constraint correction, edited summary, private session handoff and explicitly confirmed linked enquiry.
8. Real random temporary staff login, protected assignment, internal note and attributed history.
9. 320px reflow, visible-control focus walk, reduced motion and **200% CSS zoom proxy**.
10. Emulated 390×844 touch/mobile-browser project → review → confirmed persisted enquiry.

Zero JavaScript page errors in the successful E2E run. A transient Chromium capture-protocol failure occurred in one run; a repeat completed successfully. Initial focus-walk code counted hidden native-details children; it was corrected to use actual `checkVisibility()`, not a false visible-control assertion.

Enhanced visual/browser walkthrough checked ten public routes at **320, 390, 768 and 1440px**: 40 route/viewport combinations had no document horizontal overflow, and local IBM Plex Sans Arabic was loaded. Actual physical devices and screen-reader speech were **not tested**. Native browser zoom was not claimed from a CSS proxy.

## Accessibility checks

Accesslint **0.21.0**, 94 automated rules, headless Chrome 154, viewport 764×485. Initial findings: development banner outside a landmark, brand accessible-name/visible-label mismatch, and catalog skipped heading level. Remediated in `templates/base.html` and `templates/projects.html`; final scans of **home, catalog, contact and assistant reported zero detected violations** with no skipped rules.

Source mapping was unavailable (Django SSR); findings were located by live selectors. This is an automated subset and browser-operability check, not a full WCAG conformance statement. Live regions exist; actual announcements still need NVDA/JAWS/VoiceOver review. Remaining manual questions include real mobile devices, text-spacing overrides, native zoom, multilingual content pronunciation and real-media captions.

To reproduce an automated scan, use `npx -y @accesslint/chrome@latest ensure`, take the returned port, run `npx -y @accesslint/cli@latest scan URL --port RETURNED_PORT --format json`, then stop that managed Chrome. The temporary managed scanner instance used here was stopped.

## Measured local burst load

Conditions: Windows 10 build 22621, Python 3.10.6, SQLite, Waitress 16 threads, `DEBUG=true`, three development projects, loopback, no TLS/network throttling/external model. Each measurement is a single synchronized burst, not sustained capacity or production SLO testing. HTTP completion includes queueing; browser FCP/LCP was not measured under load.

- **100 simultaneous catalog API requests:** 100/100 HTTP 200; median 2749.78ms; p95 **4774.73ms**; maximum 4897.13ms.
- **100 simultaneous project-detail requests:** 100/100 HTTP 200; median 2744.15ms; p95 **4101.31ms**; maximum 4174.06ms.
- **10 simultaneous structured conversations:** 10/10 HTTP 200; first-result median 330.15ms; p95 **842.15ms**; maximum 1532.36ms.
- **10 concurrent submissions using one key/payload:** 10/10 HTTP 200; p95 224.48ms; **one persisted enquiry and one distinct reference**.

The provisional **one-second ordinary-API p95 target was not met** in this recorded burst. The eight-second assistant target was met for the local structured mode, not an external AI service. An earlier baseline had lower timings (catalog p95 1898.72ms); both still missed the one-second target, demonstrating why this workstation result is not a capacity guarantee. Use selected production infrastructure/PostgreSQL, representative owner data and agreed browser/network/load conditions before accepting performance targets.

## Encrypted backup and restore

`scripts/restore_check.py`: authenticated encrypted archive, wrong-key rejection, restored project/enquiry/reference/payload identity, restored historical offer snapshot and `PRAGMA integrity_check = ok`. Local fixture database: 3 projects and 1 temporary synthetic enquiry; archive 55,372 bytes; backup **0.0358s**, restore **0.0163s**. The enquiry and temporary archive/restore directory were removed after verification. No daily backup schedule was installed; no production PostgreSQL restoration or 24-hour/8-hour recovery objective was claimed.

## Evidence files

Generated (git-ignored) under `artifacts/`: `e2e-results.json`, `load-results.json`, `restore-results.json`, enhanced desktop/mobile home, project, assistant, confirmed-enquiry, mobile catalog/intake and administration screenshots. All screenshot/customer-like data is synthetic fixture content. Development E2E users/enquiries/conversations are removed after checks; non-sensitive operational test events may remain.

The approved frontend uses the applicable design/typography/token/UI/UX/accessibility/browser skills documented in `DESIGN_SYSTEM.md`. Owner identity/content/retention, actual provider/demos/contact channel, production tuning/deployment/access and human/device checks remain the precise release inputs.

## Night theme and subsequent UI/UX pass — 14 October 2026

User-requested night theme completed on all public pages and administrative styling. UI/UX improvements include explicit assistant result navigation/contextual announcements, progressive disclosure for optional intake fields, a usable empty-result reset, and structured readable staff snapshots instead of raw JSON.

Fresh verification after the changes:

- **26 integration tests passed**, recorded run 3.512s; additional display-label migration applied and static assets collected.
- **10 browser acceptance groups passed** again, including real protected staff follow-up, same-reference retry and mobile intake.
- **40 route/viewport checks** (320, 390, 768, 1440px): all public pages used dark native color scheme and had no horizontal overflow.
- Accesslint 0.21.0 / Chrome 155: home, catalog, contact and assistant again returned **zero detected violations**, 94 rules, none skipped. Managed scan browser was stopped.
- Measured homepage contrast: primary body text **15.4:1**, secondary text **9.21:1**, primary-button text **8.84:1**. These are specific measured pairs, not a full accessibility-conformance statement.
- Night screenshots: `artifacts/home-night-desktop.png`, `home-night-mobile.png`, and refreshed catalog/intake/assistant/admin evidence from E2E.

Load/backup figures above remain the earlier bounded environment measurements; presentation changes do not convert them into production guarantees.

## Additional UI/UX refinement verification

After the mobile-navigation/catalog/review refinement, all 10 E2E acceptance groups passed again. Targeted browser checks verified mobile menu opening, Escape closing with focus restoration, visible no-JavaScript navigation, sorting outside collapsed filters, and review of both contact methods plus optional timing/budget. Catalog reflow passed at 320/390/768/1440px. The targeted review check did not submit an enquiry. Screenshot: `artifacts/review-mobile-refined.png`. These are browser interaction checks; no new full automated accessibility audit is claimed for this incremental change.

## Original specification reconciliation — assistant corrections

Re-read the original Word document (all 15 sections), then corrected two issues against §§6–7: short constraint answers overwriting the original problem, and authoritative candidate lookup losing retrieval order. Added regression coverage for offline/platform answers, accumulated versus explicitly corrected features, full summary preservation, candidate deduplication and archived candidate exclusion. **28 integration tests passed in 3.030s**; all seven CLI development scenarios and approved evaluation **6/6** passed. This pass changed server-side requirement extraction/ranking; it did not remeasure UI, load, external-provider or production behavior.

## Brighter palette and motion — 15 October 2026

After the user's feedback, introduced brighter navy/cyan surfaces, colorful project boards, hero entrances, one-time scroll reveals, project-switch transitions, pointer tilt and hover feedback. Fixed decorative-glow overflow discovered at 320px.

All 15 Chromium acceptance groups passed, including 20 route/viewport reflow combinations, normal-motion entrance and project switching, and live reduced-motion cancellation. No JavaScript errors were recorded. Desktop and mobile screenshots were visually inspected: `artifacts/frontend-home-1440.png` and `artifacts/frontend-home-390.png`. Static assets were collected. This pass does not constitute a new full accessibility audit or physical-device test.

## Studio hero and gestures — 15 October 2026

All 16 browser acceptance groups passed after the centered hero/workbench redesign. Added Chromium touch-event swipe verification, previous/next button interaction, keyboard selection and live reduced-motion cancellation. The 20 route/viewport reflow checks passed; refreshed desktop/mobile screenshots were visually inspected. No JavaScript errors were recorded. Static assets collected and local development server restarted. Touch input was emulated in Chromium, not checked on a physical phone. The wait for media-change rendering uses animation frames so the test respects the site's strict content security policy.
