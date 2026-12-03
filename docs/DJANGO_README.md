# منصة المشاريع — Arabic project platform

Working Arabic-first **Demavio** web platform in `C:\Users\HP\Desktop\project-platform`. Django 5.2 powers the server-rendered RTL pages, versioned JSON APIs, relational persistence, protected Arabic administration, and a clearly labeled structured-search assistant. The frontend uses self-hosted Alexandria and Manrope, a black canvas, graphite surfaces, and blue accents drawn from the Demavio logo.

## Run locally (Windows PowerShell)

Run these commands **from the project directory**:

```powershell
python -m venv .venv
& ".venv\Scripts\python.exe" -m pip install --index-url https://pypi.org/simple -r requirements-dev.txt
& ".venv\Scripts\python.exe" manage.py migrate
& ".venv\Scripts\python.exe" manage.py seed_dev
& ".venv\Scripts\python.exe" manage.py bootstrap_admin --username YOUR_USERNAME --email YOUR_EMAIL
& ".venv\Scripts\python.exe" manage.py runserver 127.0.0.1:8000
```

Open **http://127.0.0.1:8000/** and **http://127.0.0.1:8000/admin/**. Bootstrap prompts for a unique password, validates it, and never creates default credentials. Local development works without an `.env`; to configure it, copy `.env.example` to `.env` in your editor and set a unique `SECRET_KEY`. No real provider keys are included.

The initial seed creates three **clearly labeled development fixtures**, taxonomy, temporary supporting pages and synthetic evaluation cases. It creates no staff account, customer testimonial, real demo integration or commercial promise. It is idempotent and refuses production execution. Fixture projects are excluded from production public discovery.

For a threaded local server (used by the load checks):

```powershell
& ".venv\Scripts\python.exe" manage.py collectstatic --noinput
& ".venv\Scripts\python.exe" -m scripts.serve
```

Restart Waitress after Python/template changes. `runserver` is the normal auto-reloading development command. Set `PORT` for a different port; E2E scripts accept `E2E_BASE_URL`.

Background indexing, approved evaluations, link checks and retention:

```powershell
& ".venv\Scripts\python.exe" manage.py run_jobs --once
& ".venv\Scripts\python.exe" manage.py run_jobs --once --maintenance
# Continuous worker, in another terminal:
& ".venv\Scripts\python.exe" manage.py run_jobs --maintenance
```

## Verification

```powershell
& ".venv\Scripts\python.exe" manage.py check
& ".venv\Scripts\python.exe" manage.py makemigrations --check --dry-run
& ".venv\Scripts\python.exe" manage.py test --verbosity 1
& ".venv\Scripts\python.exe" manage.py evaluate_assistant
& ".venv\Scripts\python.exe" -m playwright install chromium
# These three require the local server to be running:
& ".venv\Scripts\python.exe" scripts/e2e.py
& ".venv\Scripts\python.exe" scripts/load_check.py
& ".venv\Scripts\python.exe" scripts/restore_check.py
& ".venv\Scripts\python.exe" scripts/export_schemas.py
```

E2E/load scripts are restricted to a fixture-only development database with no owner projects or enquiries. They create random temporary staff/test records, inspect real persisted data and remove their own fixtures. They reset fixture-only rate limits for repeatability. Use a separate test copy once you enter owner content. `requirements-lock.txt` records exact packages verified on Windows/Python 3.10.6. Font files are committed locally; regeneration is optional: `python scripts/fetch_fonts.py` with development dependencies.

## Repository structure

```text
config/                       settings, routing, WSGI
platform_app/models.py        relational domain and validation
platform_app/migrations/      versioned schema migrations
platform_app/admin.py         server-protected administration
platform_app/catalog.py       public filtering and current project records
platform_app/enquiries.py     atomic idempotency, snapshots and transitions
platform_app/contracts.py     validated API and assistant contracts
platform_app/assistant.py     bounded structured-search workflow / adapter boundary
platform_app/evaluations.py    approved synthetic evaluation runs
platform_app/jobs.py           indexing, link and retention jobs
platform_app/management/       bootstrap, fixtures, jobs, evaluations, backup/deletion
templates/                    Arabic SSR pages and reusable components
static/                       token system, styles, progressive enhancement, local fonts
scripts/                      real-browser, load, schema and restoration verification
docs/                         contracts, permissions, operation and release documentation
artifacts/                    generated screenshots and test evidence (git-ignored)
```

## Delivered journey and scope

Source of truth: the owner's `project_platform_spec_ar.docx` v1.0. See [scope](docs/PRODUCT_SCOPE.md) and [specification alignment](docs/SPEC_ALIGNMENT.md). This repository covers the responsive web phase; native mobile delivery is separate. The product includes the owner's showcase, demos, guided matching/customization/new proposals, services and reviewed enquiries.

- Home, searchable/filterable/paginated catalog, complete details, services/about/FAQ/privacy/demo terms.
- Separate publication and offer availability; implemented/proposed distinction; stable URLs, SSR metadata, sitemap and robots.
- Reviewed enquiries with explicit consent, one usable contact method, optional budget/timing, stable idempotency reference and historical offer snapshots.
- Protected staff roles, assignment-only handlers, status transitions/history, private notes, protected export, revision preview/restoration, revocation and optional TOTP.
- Honest structured-search assistant: progressive Arabic input, unknown fields, hard constraints, up to three verified options, practical advice/new proposal, editable private handoff.
- Demo metadata, separate-tab entry, availability controls, owner-approved host/isolation checks and an isolated local **representation**, not a fabricated external live demo.
- Settings, approved evaluations, indexing, privacy/retention, non-sensitive operational events, encrypted SQLite backup and demonstrated restore.

## Actual results and launch inputs

See [verification results](docs/VERIFICATION.md), [API contracts](docs/API.md), [permissions](docs/PERMISSIONS.md), [content/demos](docs/CONTENT_AND_DEMOS.md), [assistant](docs/ASSISTANT.md), and [operations](docs/OPERATIONS.md).

**Before production:** supply owner-approved projects/media/offer terms, identity and contact number, supporting/privacy content, retention/backup policies, real isolated demos, AI provider choice/credentials/usage budget, hosting and Syrian-network access verification. External AI integration is not operational; the interface explicitly says structured search. No production deployment, actual-device or screen-reader-audio validation has been claimed. The measured local 100-visitor burst did not meet the provisional one-second ordinary-API target; production performance tuning and PostgreSQL/load/restore validation remain release work.
