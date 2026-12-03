> Update, 31 October 2026: the active Next.js/Node runtime now supports opt-in Gemini extraction, configured and verified locally. See [GEMINI_INTEGRATION.md](GEMINI_INTEGRATION.md) for current consent, limits, fallback and verification. Earlier structured-only/provider-pending notes below describe the prior milestone.

# Grounded assistant, current mode and provider boundary

## Operational mode

The running assistant is explicitly **structured search/intake**, not a connected generative-AI service. No provider was selected and no external model API is called. `ASSISTANT_PROVIDER=structured` is the only operational adapter. Setting an unsupported provider retains structured mode with `provider_status:"unavailable"`; it does not silently invent an SDK integration.

Arabic and colloquial input is handled by a deliberately limited, inspectable vocabulary for retail/services/agriculture, sales/debts/stock/appointments, platforms and offline corrections. Visitors can directly edit structured fields when their phrasing is not recognized. General free-form understanding, broad dialect coverage and semantic retrieval are not claimed.

## Server-controlled workflow

The specification correction adds bounded notebook-workflow/user-count extraction and labeled optional answers. Individual question skips persist in `skipped_fields`; unknowns do not prevent recommendations. Cards explain matching fields and include usable, type-labeled demo entries. New solutions contain proposed features and open questions. User capacity/integrations still need team verification. Visitors select projects for handoff; the first starts selected and all can be deselected.

1. Start with a chosen goal and separate conversation-storage consent. Persist anonymous ID and a **hashed** possession token, expiry and structured requirements.
2. Extract bounded requirements. Unknown budget, timing, workflow, user count, platform, integrations/offline remain explicitly unknown. Clarifications are at most two questions; optional unknowns do not block recommendations.
3. Retrieve published authoritative projects using business/problem/implemented-feature relevance. Hard platform/offline requirements are checked before softer ranking.
4. Return up to three verified records. Any missing hard capability or required new functionality is a **customization gap**, never an exact match. Showcase/development records may provide a reference for a proposed similar solution, not a ready purchase.
5. Re-read candidate IDs against current publication, implemented features, availability and canonical public slug. Stale index entries cannot make drafts/archived projects appear.
6. Return requirements/unknowns/questions, result type, validated cards, actual features, proposed work, limitations, editable summary and next action. Practical advice/new solutions are clearly proposals/advice rather than commercial commitments.
7. Store a private session handoff only when the visitor asks to proceed. Actual enquiry persistence still requires review, contact and explicit confirmation in the shared enquiry path.

Schema: `platform_app/contracts.py`; exported `docs/schemas/Requirements.json` and `AssistantOutput.json`. Contacts are collected after recommendation and are not sent to a provider by this implementation. Message bodies are consented private records, never general analytics.

## Limits and graceful failure

Database-backed per-IP start/message limits, per-conversation message ceiling and configurable daily message ceiling. Defaults: 20 starts/hour; 30 assistant messages/minute; 20 messages/conversation; 500/day. Contact confirmation: 10 newly created enquiries/hour; compatible idempotency retries do not consume additional creation quota. Keys use hashed socket IP, not raw IP or untrusted forwarding headers.

The browser shows immediate waiting text/spinner, applies an eight-second assistant request deadline and preserves the direct search/contact fallback. No automatic enquiry retry occurs; the visitor retries with the same key/payload. There are no model token charges in current mode, so configured message caps bound usage rather than pretending to enforce an unselected provider's monetary budget.

## Integrating an owner-selected provider

The `ProviderAdapter` protocol in `assistant.py` is the provider-neutral seam. It currently exposes only structured requirement extraction. Once a provider, model, account and acceptable regional access/retention are approved:

- Use that provider's documented **official SDK/API** and server environment credentials. Add a selected adapter and corresponding dependency; do not import model credentials into templates/JavaScript.
- Validate SDK output with `Requirements`; reject unsupported fields/schema/output truncation. Provider-supplied text must not be trusted as project feature evidence or public links.
- Use a network deadline of at most six seconds, at most one bounded retry within that deadline, explicit input/output token caps and a transactional owner-approved daily spend reservation. The current code does **not** implement monetary accounting for an unknown provider.
- Keep retrieval, hard constraints, feature/link reconstruction, publication revalidation, quotas and enquiry confirmation server-owned. Expose no code, publishing, deployment, design-MCP, messaging or commercial-commitment tools to the provider.
- Review what problem text/requirements leave the server; update approved public privacy copy and get the relevant consent before activation. Existing contact data and full past chat need not be transmitted.
- Run Arabic/dialect evaluations and timeout/failure/override cases against the real owner catalog. Do not use fixture evaluation success as a claim about a live model.

## Evaluation set

`python manage.py evaluate_assistant` verifies the development scenarios and records approved-case results. Cases/run history are managed by platform administrators. Approved cases can be queued from administration; worker `run_jobs` executes them and persists outcome counts without customer chat in audit logs. Production runs exclude fixture cases and require owner-approved expectations.

Development examples: exact retail match; offline-required customization; agricultural no-match/new proposal; simple non-software advice; vague need; attempted instruction override; corrected offline answer. Integration tests additionally exercise unpublished/stale candidates, proposed-feature separation, schema validation, possession tokens, quota exhaustion, disabled/unsupported-provider fallback and private handoff. These are synthetic fixture assertions, not business validation of an absent owner portfolio.

Specification-driven correction pass: recognized short offline/platform answers preserve the original problem. Follow-up requirements accumulate implemented-feature search terms; explicit corrections replace the mentioned feature set. Other descriptive follow-ups append to the bounded problem text. Structured edits remain authoritative. Candidate revalidation preserves retrieval relevance order for equivalent matches instead of inheriting arbitrary database `IN` order, deduplicates candidates and still excludes archived records. This remains a bounded vocabulary, not general natural-language understanding.
