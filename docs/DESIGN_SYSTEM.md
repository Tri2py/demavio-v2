# Solution studio — approved frontend system

The owner approved the Solution Studio direction and night theme, then requested a new hero and frontend refinement. Current direction: **Solution Studio — Night**, with a catalog-led homepage. Provisional identity remains editable. The hero pairs a two-line Arabic heading and browse/needs-discovery actions with an actual featured project. Its light capability board shows recorded features and is explicitly labeled as a schematic, not an application screenshot. No fabricated commercial proof.

## Current homepage refinement

`static/home.css` owns the homepage layout without overriding the old hero selectors. Real published projects supply the preview, availability, approved cover or feature schematic, fixture disclosure and available demo. Visitor-operated preview buttons support Tab, RTL arrow keys and Home/End, announce selection and never auto-rotate. Without JavaScript, the first project and normal catalog navigation remain accessible.

The page flows through search, business categories, project cards, a worked example of needs discovery, the three-step enquiry journey and service/contact actions. Following the user's request for more energy, bright navy surfaces and cyan accents replace the restrained petrol palette. Capability boards use cyan, lavender or warm peach gradients by category. IBM Plex Sans Arabic and the normal-flow header remain.

## Tokens

`static/tokens.css` holds primitive, semantic, and component tokens. Night: background #0B1632, surface #152748, elevated surface #203A60, primary text #F3F7FF, subdued text #BED0E8, border #42658E, control boundary #8BAED6. Warm warning and rose error colors use dark semantic surfaces. Cyan accent defaults to #69E9FF; supported browsers mix editable `--brand-color` at 10% with #91F3FF at 90%. Primary actions use dark ink on the light accent. `color-scheme:dark` styles native controls; print uses light reading tokens.

Typography: self-hosted IBM Plex Sans Arabic, regular and bold only, Tahoma fallback. 18px desktop body, 17px small-browser body; fluid heading sizes; Arabic line height 1.65–1.85; no tracking on joined Arabic letters; semantic heading order; readable measure 65ch. WOFF2 assets include SIL OFL license and verified upstream source hashes.

Spacing: 4, 8, 12, 16, 24, 32, 48, 64, 80px. Component radii: controls 8px, panels 16px, decorative illustration 24px. Hero glow and hover shadows give cards depth. 48px primary targets, 44px secondary targets, visible 3px focus outline. `static/motion.css` and `app.js` provide hero entrances, one-time scroll reveals, 360ms project transitions, pointer tilt and button/icon feedback. The decorative hero glow settles after 4.4 seconds. There is no auto-rotating carousel. Reduced-motion disables animation and tilt, including animations already running; backgrounding the page cancels active scripted motion. Content remains visible without JavaScript.

## Components and states

- Header: local provisional mark, compact descriptor, active navigation, clear team-contact CTA; mobile links wrap without a hidden navigation dependency.
- Project card: approved uploaded cover or explicitly schematic category-specific artwork; business/availability metadata; actual platforms; fixture disclosure; details/demo entry links. Consistent card-content spacing.
- Catalog: search with icon, primary filters (business, platform, availability), native expandable advanced filters, active URL-filter chips, result count, sorting, and clear empty-state next action.
- Details: large title, action group, section-navigation links, executed/proposed content separation, offer sidebar and explicit demo state.
- Enquiry: visual three-stage progress (prepare, review, saved), labeled input groups, inline validation + focused linked summary, distinct consent and persistence confirmation.
- Assistant: two explicit starts, clearly disclosed structured-search mode, conversation + requirements panels, authoritative option cards and summary handoff.
- Follow-up UI/UX refinement: contextual result-count announcements without stealing focus, an explicit result/summary jump link, collapsible optional budget/timing fields, an actionable no-results reset, and human-readable staff offer snapshots with Arabic status/timestamp labels.
- Supporting pages: purpose icon, comfortable reading surface, owner-approval notice, contextual contact route.
- Loading/errors: spinner paired with meaningful live text, busy semantics, input preservation, no false success.

`admin-night.css` maps Django's native theme variables to the same night palette. `admin-night.js` chooses dark for unset/auto preference; existing explicit staff choices and the native theme switch remain functional.

Further UI/UX refinement: mobile navigation is an inline progressive-enhancement disclosure with `aria-expanded`, Escape-to-close and focus restoration; without JavaScript links remain visible. Desktop navigation remains directly accessible. Sorting is visible outside advanced filters, with an explicit bottom apply action. Enquiry review displays both contact methods, request type, business, problem, budget and timing before consent, using the same values that will be submitted.

## Skill synthesis

Applied: frontend-design, bencium-controlled-ux-designer, bencium-impact-designer, design-audit, ui-typography, ui-ux-pro-max, ui-styling, design-system, web-design-guidelines, accessibility-inspect, accessibility-scan, accessibility-fix and webapp-testing. Implementation follows the established Django semantic templates and static CSS/JS. React-only package instructions are inapplicable to this stack.

Verified dataset searches: project discovery returned the relevant three-step conversion pattern and flat-design structure. Its Latin-font and indigo recommendations were rejected in favor of the owner-approved Arabic/petrol direction. Font-domain result independently verified IBM Plex Sans Arabic. UX-domain results informed focused error summaries and inline errors. No unrelated skills were activated merely to increase the count.

## Studio hero redesign — 15 October 2026

The user rejected the split hero and requested gestures. The revised hero uses centered display typography above a wide, light-blue project workbench. Palette: navy #0B1632, workbench #DCEAF9, light header #EAF3FC, ink #142744 and cyan accent. IBM Plex Sans Arabic remains the display and reading face. Real catalog records supply the visible content; capability tiles remain explicitly schematic, and fixture disclosures remain visible. Search sits below the workbench to keep the introductory message focused.

Project navigation supports visible previous/next buttons, existing keyboard controls and horizontal touch/pen swipes. A rightward swipe advances through the RTL sequence. Vertical movement remains browser scrolling through touch-action: pan-y; controls and links do not start swipes. A 55px threshold and directional ratio reject incidental motion. Pointer cancellation clears pending gestures. Selected content slides horizontally and is announced; reduced motion switches instantly. The feature schematic adds interactive orbit and tile movement without inventing project screenshots or business metrics.

## Demavio identity

The owner supplied and selected the Demavio name and logo. `static/demavio-logo.png` preserves the original image, displayed in clipped header/footer frames and used as the browser icon. SiteSettings now stores Demavio with #0066FF primary color and provisional branding disabled; schema defaults match. Fixture project disclosures remain independent of brand approval. Public surfaces use #080E2E deep blue, #111F4A navy, #29D9FF cyan and #80EAFF highlights, with blue category illustrations replacing warm peach colors. The administrative title also uses Demavio.

## Transparent logo and unified palette

The original logo is preserved as demavio-logo.png; demavio-mark.png is the transparent cutout used by the site and favicon. The full symbol is displayed with object-fit: contain, with no zoom or gray tile. Header and footer use aligned symbol/name compositions. `static/brand.css` applies the final public branding after layout styles: cobalt #0755E9 primary actions with white text, cyan #19D8F5 accents, and deep-blue #061239 background. Decorative surfaces follow the same blue/cyan family. Existing semantic warning/error colors remain meaningful.

## Footer and supporting sections

The shared footer now has a prominent contact invitation, an aligned Demavio identity, two clearly grouped navigation columns and a compact privacy/staff/legal row. Its template lives in components/footer.html. The redundant homepage contact banner was removed. Category links are larger entry tiles; project cards have inset illustrations and tighter reading hierarchy; guided search uses a conversation-style example; the three actual process steps use individual dark panels. The black canvas is retained, with cobalt actions and cyan accents. Layouts collapse to stacked sections and two footer link columns on narrow screens.

## Phosphor icons

All 19 shared icon aliases, including the mobile menu, use official Phosphor Regular SVG paths. Assets are inlined through components/icon.html, inherit currentColor, and retain decorative aria-hidden/focusable=false attributes. Left-pointing navigation arrows preserve RTL behavior. No external font or runtime CDN is needed. Upstream commit and alias mapping are recorded in static/vendor/phosphor/source.json with the MIT license alongside. scripts/vendor_phosphor.py refreshes the subset. Verified all 19 templates render nonempty paths and four live pages return the updated SVGs.

## Loading and scrollbar

A non-blocking Demavio status pill uses the transparent logo, cyan/cobalt ring, animated dots and an indeterminate edge. It appears after 180ms for pending page loads, internal navigation, GET filters and postJSON requests. Concurrent requests share the indicator; finally blocks clear it on success/error, history restores reset it, and cancelled navigation has a bounded cleanup. No artificial loading delay is added. The loader is hidden without JavaScript and does not capture pointer events or focus. Reduced motion disables animation. The scrollbar uses a dark track, blue thumb and native width, with forced-colors fallback. check_loading_ui.py verifies concurrency, cleanup, history reset, reduced motion, 320px placement and styling.

## Full-screen loader correction

Initial page loads now immediately display a black full-screen Demavio introduction, large logo, orbit ring and animated line. The script runs directly after its markup; JavaScript-disabled pages keep it hidden. On fast loads the introduction remains for 1.1 seconds; reduced motion removes the minimum delay. It exits after load or an eight-second failsafe, supports Escape, restores temporarily inert page regions and clears on history restoration. Request feedback still uses the smaller non-blocking indicator. Browser verification confirmed initial full-screen visibility, content locking/release and existing loader lifecycle checks. Screenshot: artifacts/demavio-loading-screen.png.

## Demavio studio visual direction

The latest user request called for a more distinctive complete frontend. studio.css is the final visual layer: black canvas #030405, ink panels #090E16, cobalt actions and cyan edge details. The hero pairs Arabic display typography with the supplied ribbon symbol as a large sculptural composition, two real service/catalog links and restrained orbital lines. A dark interactive project workbench replaces the pale preview surface. The homepage portfolio uses one wide featured record followed by two cards; mobile restores a single column. Header, guided-search example, process sequence and footer share the same geometry and spacing. No invented sales statistics, product screenshots or testimonials were added. Existing keyboard/swipe project navigation, reduced motion and full-screen loading remain functional.

## Refinement of the accepted studio direction

Preserved the approved composition. Added restrained edge highlights, refined shadows, pointer-position cyan lighting on project cards/guided search and a bounded four-degree logo tilt. Lighting updates only on pointer events using requestAnimationFrame; no perpetual rendering loop. Touch input is ignored; leaving, keyboard focus, reduced-motion changes and hidden tabs clear offsets. Card focus-within borders support keyboard navigation. Footer links and the contact arrow receive small motion feedback with reduced-motion overrides.

## Complete mobile pass

mobile.css now owns the final phone/tablet layer. It refines navigation, hero scale, featured controls, cards, filter controls, assistant forms, contact/review/saved states, project actions and section links, reading pages and footer. Form inputs use at least 16px text on phones; touch actions generally use 44–50px targets; phone contact progress remains three columns. Detail/contact/assistant layouts collapse below 900px. Touch hover translations are suppressed; the footer accounts for bottom safe-area padding.

Verification: check_mobile_ui.py passed 50 page/viewport combinations across ten public routes at 320, 390, 430, 768 and 844px (including landscape), mobile form font sizes and menu/filter tap interactions, with no JavaScript errors. All 16 E2E groups also passed, including touch swipe, mobile enquiry, assistant handoff and no-JavaScript behavior. Four 390px full-page screenshots were visually reviewed. This is Chromium mobile emulation, not physical iPhone/Android or Safari certification.

## Below-hero redesign

The approved hero is preserved. sections.css now defines a distinct lower-page sequence: larger category entrances, alternating full-width project stories using actual features and platform data, a visual problem-to-plan example, native expandable process steps, and a contact/footer composition with the supplied logo and large brand signature. components/project-story.html keeps approved covers, fixture labels, authoritative details and available demo links. The illustrated fallback is explicitly labeled as a feature concept, not a product screenshot. Mobile stories stack visual then copy; small-phone actions become full width. Process steps use native details/summary controls and work without JavaScript.

## Arabic / English typography

The current public font pair is Alexandria (Arabic) and Manrope (Latin), replacing the earlier IBM Plex direction. Both variable families are hosted as local WOFF2 with OFL licenses and verified upstream blob hashes in static/fonts/demavio-sources.json. typography.css is loaded last and gives Arabic joined letters normal tracking, body copy lighter weight and generous line height, 600–700 heading weights, and consistent English wordmarks. Manrope appears first in the mixed-script stack; Arabic glyphs fall back to Alexandria. Mobile form inputs retain a minimum 16px font size. The old font assets remain available for administration and historical styling.

## Navigation redesign

components/header.html and navigation.css give the header a full-width dark surface, clear logo lockup, centered navigation capsule and separate contact action. The homepage now has an explicit active link. At 900px and below the navigation becomes an inline vertical panel with Phosphor icons, 50px links and a full-width contact action. Escape restores toggle focus; outside pointer interaction and keyboard exit close the panel. Navigation remains visible without JavaScript. Verified seven widths (320–1440), active route, opening/closing, Escape focus, outside dismissal, navigation and no-JavaScript fallback. Desktop and mobile-open screenshots were visually reviewed.

## Compact footer replacement

The user rejected the oversized footer. The current implementation uses isolated site-footer classes and footer.css: compact identity, two vertical link groups, one contact card, and a slim legal/back-to-top row. Removed the giant signature, decorative logo sculpture and oversized contact headline. Explicitly reset inherited generic nav flex rules to keep link columns vertical. Verified five widths (320/390/768/1024/1440), contact navigation and back-to-top behavior; screenshots inspected.

## Restrained color correction

The user disliked the competing saturated blues. palette.css now unifies public surfaces: near-black #050608 canvas, graphite #101318 panels, raised charcoal #171C23, neutral edge #2D3540, white #F0F2F5 and muted text #AEB7C4. Primary actions use cobalt #245FDF; links/highlights use restrained ice blue #8FCFEF. Project artwork, the preview board, workflow, navigation and contact surfaces use desaturated blue-gray treatments. The supplied logo keeps its original vivid colors. Warning and error states retain their semantic colors. Layouts and functionality are unchanged.


## React frontend completion — 29 October 2026

The active frontend is Next.js/React, not the retained Django templates discussed above. `assets/refinement.css` supplies the existing theme tokens; `assets/interface.css` defines the current React screen components using those tokens. Alexandria/Manrope, Demavio branding, dark/light themes, and RTL/LTR remain.

Screen components: FlowSteps reflects prepare/review/persisted status; contact preparation groups essentials and discloses optional budget/timeline; review uses paired definition rows and preserves values on edit. Discovery goals distinguish project matching from problem intake, and result/summary panels use theme-aware surfaces. The catalog collapses filters when empty and exposes removable URL filter chips. Supporting pages show a pending state without exposing unapproved bodies. Auth, loading, not-found, and error screens share spacing and semantic status treatments.

The homepage uses one empty-portfolio invitation; repeated empty featured/category blocks are omitted when there are no published projects. No project examples, testimonials, or commercial claims were added.

## Current React solution presentation (31 October 2026)
Use `assets/interface.css` for current React screen rules and existing theme tokens for all surfaces. Public intro titles share `--text-page-title`; solution cards have a quiet accent rule, a clear title and readable sections. Workflow and implementation lists use numbered sequences. Sections reflow into one column on phones. The execution summary uses compact facts with a native details editor; do not duplicate the complete plan in a permanently expanded sidebar textarea. Sticky summaries must release when a disclosure is open. Preserve RTL/LTR, visible keyboard focus, 48px form inputs and readable phone input fonts.


## Social carousel identity (31 December 2026) — current

`assets/demavio.css` is the only stylesheet the app loads. It replaces every earlier layer described above; the older files in `assets/` and `app/migration.css` are no longer imported.

- Identity comes from the first Instagram carousel: navy `#030d19` to royal blue, cyan `#5cc5f1` headlines, `#74dfff` actions, glass cards and one continuous light wave.
- The three homepage scenes join left to right in the same order as the carousel in both languages. Do not mirror or reorder them.
- Headers, wave sections and the footer stay dark in both themes through `.on-dark`; reading sections follow the selected theme.
- `--brand-color` still tints primary actions, so the brand colour setting in administration keeps working.

### Artwork, icons and layout (31 December 2026) — current

- **One direction from the first image to the last button.** Blue glass, one cyan accent, one light source. No badges above titles, no icon tiles, no boxed hero pictures.
- **Home hero.** Two equal columns: the title, fully readable, and the logo standing on its lit floor with the bubbles, phone and bag around it. Nothing overlaps the title. On phones the title and buttons come first, then the logo.
- **Liquid glass is for controls only.** The floating header capsule, buttons, filter track and previous/next controls use `--liquid`, `--liquid-line`, `--liquid-edge` and `--liquid-blur`. Content panels stay quiet, without blur, and glass is never stacked on glass. It turns solid for reduced transparency or higher contrast.
- **12-column grid.** Page heroes, team, work and closing sections align to the same 12 columns.
- `public/static/liquid/`: transparent glass objects and `wave.webp`, the single backdrop behind every hero (mirrored in Arabic). `floor.webp` is the light under the objects. The logo, bag, screens, phone and chat bubbles are cut from the social carousel itself; new objects must match them: deep blue body, thin bright cyan rims, soft window reflections. Use `GlassArt`.
- `public/static/liquid/icons/`: 22 glass icons. Four come from the carousel, the rest are rendered to match (deep blue body, cyan rim, white detail, slight tilt). Use `GlassIcon`, about 5rem or larger, always beside a visible title.
- `components/Icon.tsx`: thin line icons for small controls only, like the ones on the carousel cards. Pass `flip` for arrows that must mirror in Arabic.
- `public/static/liquid/scenes/`: shop, booking and repair scenes for the live examples. They come from carousel slides 2 to 4 and the wave continues between them, so keep their order. The card on each scene covers a part of the picture that is empty: do not move or shrink it without checking. `public/static/art/share.jpg` is the link preview.
- **Glass panels:** cards and forms use `--glass`, `--glass-line` and `--glass-shade`, the same card as on the carousel.
- `public/static/previews/`: illustrative interface pictures for the six bundled projects, one per language and theme. `public/media/uploads/preview-*.jpg` holds the Arabic versions for link previews.
- **Replacing a picture:** files under `/static/` are cached for up to a day, so give a changed picture a new name or folder.
