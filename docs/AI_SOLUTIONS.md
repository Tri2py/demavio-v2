# Problem → proposed solution → implementation enquiry

The Node assistant generates a tailored structured solution in the same Gemini call
as requirement extraction: title, approach (software/process), concrete description,
proposed capabilities, workflow, implementation stages, qualitative benefits,
assumptions and up to two questions. Missing optional inputs do not block a useful
proposal. Vague/no-problem requests can return no solution. Proposed functionality
is never presented as a currently published product or a delivery commitment.

The public result shows the plan first. Optional requirement questions are collapsed
after a plan is available. Visitors can request changes in natural language; the next
call receives structured needs and the previous proposal, not the full chat history.
Explicit structured edits invalidate the old solution; regenerate before requesting
implementation. Each model response is validated against server/solution.ts.

Migration 004 persists the latest solution on the consented conversation. The execution
CTA calls assistant/handoff with solution_requested:true. The server requires a current
valid solution and sets kind=new_solution. The full plan is included in the editable
brief and carried to the existing contact/review form. No enquiry is created by the
CTA. Final reviewed:true and consent:true confirmation saves the full brief in the
staff enquiry; it is readable in the existing administration detail screen.

Brief limit is 16000 characters across API and both forms to preserve the bounded plan
without truncation. Contact inputs are collected after solution generation. Existing
possession tokens, Origin checks, quotas, project validation and staff permissions apply.

Server model: gemini-3.5-flash-lite (Google recommended it for this account after the
old model returned overload errors and the 2.5 model returned unavailable-to-new-users).
25-second total provider deadline, 3000 output tokens, at most one counted retry on
502/503/504 with the same deadline. The client deadline is 35 seconds. Each attempt
reserves daily usage, default 100. This is a usage limit, not a monetary guarantee.
Failure falls back to the labelled local intake; it does not claim a generated solution.
Existing external-processing opt-in remains required and now explicitly covers prior
proposal context. Policy/billing/production rollout approval is still separate.

## Verification — completed locally, 31 October 2026

43 isolated integration tests, TypeScript and production build passed. The added
regression test accepts a valid response arriving after 13 seconds (the old provider
limit was 12 seconds). The measured direct response that exposed this boundary took
11691 ms. Provider/client deadlines now allow 25/35 seconds and retain bounded retries,
usage reservations and failure fallback. Safe server failure diagnostics contain only
model, HTTP status/reason; they never contain credentials or visitor text.

Real Gemini and production-server API verification passed: retail debt solution,
offline correction with a revised plan, full contact review, reviewed enquiry
persistence, and full-plan read through the authenticated staff API. The initial
retail response in that run took 2925 ms. The temporary staff session was logged out;
script-created synthetic enquiries and conversations were removed after verification.

Three additional real-provider scenarios passed: vague Arabic input asks for
clarification without inventing a plan; a workflow request without a new application
returns a process solution; an English repair-workshop request respects phone-browser
and offline requirements. These are bounded examples, not a general accuracy guarantee.

Browser verification confirmed a real Arabic offline solution, all plan sections,
execution CTA navigation into contact review, and the complete plan in the contact
brief. No JavaScript errors were captured. The browser demonstration is an unsent
draft; the production deployment/privacy/billing acceptance remains a separate task.
Evidence: artifacts/solution-live-results.json, artifacts/solution-quality-results.json,
artifacts/ai-solution-final.png and artifacts/ai-solution-review-final.png.