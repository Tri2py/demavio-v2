> Current update: solution generation, model, deadlines and retries are documented in [AI_SOLUTIONS.md](AI_SOLUTIONS.md). The earlier extraction-only notes below describe the previous milestone.

# Gemini integration — 31 October 2026

The active Node assistant optionally uses the official Gemini REST generateContent API
to extract needs. GEMINI_API_KEY stays server-side in ignored .env.local. Configure
ASSISTANT_PROVIDER=gemini, GEMINI_MODEL=gemini-3.1-flash-lite and
ASSISTANT_GEMINI_DAILY_LIMIT=100. Apply npm run db:migrate before running.

Visitors opt in separately from storage consent. The server stores that choice on
the conversation; existing conversations default to no external processing. Direct
structured field edits, handoff, administration evaluations and no-consent sessions
never call Google. New sessions are needed to change the processing choice.

Only the current message (4000 characters maximum), structured needs and bounded
public feature names are transmitted. Email/phone patterns are redacted; this is
not comprehensive anonymization. Full chat history, enquiry/contact forms, session
tokens and project records are not transmitted. Public copy warns against sensitive
input. Google account data processing settings must be reviewed before production;
this change does not approve the site's full privacy policy or billing settings.

The model supplies no project IDs, links, availability, features-as-evidence, prices
or delivery promises. Existing server-owned retrieval and matching construct results.
Zod validates returned fields; explicit form corrections take precedence. Offline
corrections recognized locally override model interpretation.

One call per free-text message, no retries, six-second abort deadline (including body
read), 1600 output token cap, and a database-backed daily call limit. Existing message
and conversation quotas still apply. Call limits are usage safeguards, not a monetary
spend guarantee. A failed outer transaction can roll back its reservation; use provider
billing limits/alerts as well. Provider failures, quotas, malformed or truncated JSON
fall back to local matching and are identified in the UI. Raw provider errors and
credentials are never returned to the visitor.

References: https://ai.google.dev/gemini-api/docs/structured-output
https://ai.google.dev/api/generate-content
