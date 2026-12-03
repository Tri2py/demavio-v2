# Design/build lessons

- Responsive correctness is necessary but not enough: identical placeholders and uniform visual weight made the first frontend feel basic.
- A schematic is not a screenshot: label fallback artwork and fixture data explicitly; never add invented proof to make a design more persuasive.
- Joined Arabic letters require zero tracking and generous line height. A local Arabic typeface makes the system more coherent.
- A confirmed reference is a persisted database result, not a visual stepper state. Keep design feedback tied to authoritative workflow state.
- Reusable tokens should precede the design pass; avoid append-only override CSS and contradictory component selectors.

- React parity must be verified independently of old Django screenshots: legacy docs describe controls and states that may not exist in current components.
- An empty catalog should reduce filtering overhead and show one useful next action. Repeating blank project panels makes the homepage appear unfinished.
- Definition-list rows need an explicit layout when terms and values are grouped in child divs; a grid on the parent alone misaligns the review.
- Workflow indicators must follow actual persisted state; use “Save request” before persistence and “Saved” only after the server confirms.

- Compact goal-card radio/text grids and placing consent beside the composer improve phone usability while preserving explicit opt-in.
- Long AI plans need readable sections and a compact editable brief disclosure; rendering the full plan again in an always-open textarea makes the sidebar dominate the page.
- Verify disclosure edits survive execution handoff, and review/edit preserves values and focus. Responsive screenshots alone cannot prove these state transitions.

- A reference alone should not reveal a request: require its saved contact method and publish only status history, never the full enquiry or internal notes.
- Use the React locale context for dates so client language switching updates both labels and timestamps together.
- Shared brand images can dominate transfers even on small controls; size-appropriate image delivery matters more than decorative loading effects.
- Do not create privileged test accounts without specific authorization. Use isolated permission tests when authenticated browser access is unavailable and document that limit.
