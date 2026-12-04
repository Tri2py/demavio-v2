# Demavio — Next.js + Node.js + PostgreSQL

Frontend: Next.js App Router and React, using TypeScript compiled to JavaScript. Backend: Node.js route handlers with PostgreSQL (`pg`). Authentication is local email/password with password hashes, HttpOnly sessions, role permissions, and SMTP password recovery. Supabase is no longer used.

## Setup

This workspace now has a private local PostgreSQL instance and imported data. Start `npm run db:local` in one terminal and `npm run start` in another. The site uses port **3001**. Do not run the import again against the populated database. The generated local administrator credentials are in the ignored `data/local-admin.json` file.

1. Create a PostgreSQL database and set `DATABASE_URL` in `.env.local` (see `.env.example`).
2. Install dependencies and apply the schema:

```powershell
npm ci
npm run db:migrate
npm run db:import
```

The import reads the existing `data/demavio.sqlite` into an empty PostgreSQL database without changing the source. It preserves local password hashes and business data, but excludes active sessions and reset tokens. Run the import once only. No Python service is needed.

```powershell
npm run build
npm run start
```

`PUBLIC_ORIGIN` must match the URL and port used in your browser. Local commands default to port 3001; use `PUBLIC_ORIGIN=http://127.0.0.1:3001`. Hosted standalone servers accept `PORT`.

## Language and appearance

The header provides Arabic/English and light/dark controls. Preferences are stored in first-party cookies for one year and applied by the server, including `lang`, RTL/LTR direction and page metadata. Arabic and dark mode remain the defaults. Switching language refreshes the server-rendered content while retaining the current URL and client form state.

English interface copy lives in `config/en.json`. Author English project, feature, media, demo, download, taxonomy and supporting-page content in the administration forms. These translations are stored in PostgreSQL; untranslated authored content stays in its original language. User messages, contact details, IDs and URLs are preserved. The structured assistant recognizes a bounded English vocabulary as well as Arabic; it remains structured search with no connected AI provider.

## Web features and operations

The administration includes project media uploads, demo/download configuration, tags, draft preview, version history with draft restoration, editable taxonomies, consent-backed testimonials, staff activation/roles, enquiry search/pagination/CSV export, event counts, assistant limits, knowledge snapshots and evaluation cases. The public site supports image/video galleries, project sharing and reviewed contact requests with up to three projects. Assistant questions can be answered individually and its verified requirements carry into the contact draft.

Run `npm run maintenance:watch` beside the app for hourly expiry/demo checks and a daily encrypted backup. Deletion of enquiry/conversation data stays disabled until an administrator approves retention under a published privacy policy. A production build compiles the maintenance and backup tools to Node.js under `dist/`; Python is not needed by the application or worker.

See [the completed web scope and deferred integrations](docs/WEB_COMPLETION.md) and [backup and recovery](docs/OPERATIONS.md). The initial projects remain clearly labelled development examples; real project content, external demos, SMTP, WhatsApp and an AI provider still need their actual configuration. Android/iOS are deferred by the owner.

## Administrator access

Sign in at `/admin/login/` using your email and local password. Imported Supabase-only users need a new local password: use `npm run admin:password`. For a new administrator use `npm run admin:create`. Both commands read the password from `DEMAVIO_ADMIN_PASSWORD`; see the deployment guide for safe input.

## Supabase hosting

Use the Supabase project's PostgreSQL connection string as the server-only `DATABASE_URL`. For the shared transaction pooler, use port 6543 and certificate verification with `sslmode=verify-full` and `sslrootcert` pointing to the Supabase CA file on the host. Keep the Supabase Data API disabled for this server-only application.

Set `PUBLIC_ORIGIN` to the final HTTPS origin. Mount persistent storage for `MEDIA_ROOT` if staff upload project media, and set `BACKUP_KEY` before running the maintenance worker. Configure SMTP if password recovery will be available to staff.

On Vercel, use a protected Preview deployment for the `staging` branch. Set `DATABASE_SSL_CA` to the Supabase CA PEM and keep the connection URL and credentials server-only. For persistent media on a filesystem that cannot be written at runtime, configure `SUPABASE_URL`, `SUPABASE_MEDIA_BUCKET`, and `SUPABASE_STORAGE_KEY` with a private bucket. Back up this bucket separately from the application's local filesystem backup. Vercel's function request-size limit applies to uploads proxied through the admin endpoint.

Set `TELEGRAM_BOT_TOKEN` and the Telegram forum's `TELEGRAM_CHAT_ID` for website notifications in General. Store the same values and `TELEGRAM_PATCHES_THREAD_ID` in GitHub Actions secrets to send commit summaries to Patches when `main`, `staging`, or a version tag is pushed. Keep Patches closed to members and give the bot permission to manage topics.

Set `ASSISTANT_PROVIDER=zai` and the server-only `ZAI_API_KEY` to enable AI topic detection in the site guide. Apply the database migrations before deploying. Visitors can ask about services and website navigation with or without the AI opt-in. The public guide answers from the site’s curated help topics. Use `ASSISTANT_ZAI_DAILY_LIMIT` to set the provider request budget.

## Validation

```powershell
npm run test
npm run typecheck
npm run build
```

Set `DEMAVIO_TEST_SQLITE_PATH` when the private legacy fixture lives outside this checkout. The backend tests read that fixture into an isolated PGlite database.

Tests execute SQL against isolated PostgreSQL via PGlite, with the legacy SQLite database used only as an import fixture. Actual PostgreSQL connectivity and SMTP delivery require your configured services.

See [deployment and environment setup](docs/DEPLOYMENT.md) and [API routes](docs/NODE_API.md).

To activate real password-reset delivery, follow [Gmail/SMTP setup](docs/EMAIL_SETUP.md) and run `npm run email:check`. Account creation currently remains restricted to administrators.
