# PostgreSQL deployment

Demavio runs Next.js/React on the frontend, Node.js on the backend, and PostgreSQL for all application data, accounts, sessions, and password resets. TypeScript compiles to JavaScript. Supabase keys are not used. Existing remote Supabase data is left untouched.

## Database connection

For this Windows workspace, `npm run db:local` starts real PostgreSQL on loopback port 55432, with data under the ignored `data/postgres` directory. On first run it generates a database password and writes DATABASE_URL into `.env.local`. Subsequent runs preserve the cluster and password. Keep that terminal running. Use `npm run start` for the app at port 3001. This development helper does not install a system service and is not the production deployment method.

The current workspace has already been migrated and imported. Its initial local admin credentials are saved in `data/local-admin.json`, which is ignored by Git; keep that file private. The password is new because remote-provider passwords cannot be retrieved.

Put the connection string in `.env.local` for local work or the hosting provider's environment settings for deployment:

```dotenv
DATABASE_URL=postgresql://demavio:YOUR_PASSWORD@YOUR_HOST:5432/demavio
PUBLIC_ORIGIN=https://your-domain.com
DEMAVIO_SHOW_FIXTURES=false
```

URL-encode special characters in the password. Use your provider's required verified TLS configuration for a remote connection. Never prefix DATABASE_URL with NEXT_PUBLIC. Match PUBLIC_ORIGIN to the browser origin exactly, without a trailing slash. Local port 3001 requires `http://127.0.0.1:3001`.

## Database and data migration

Create an empty database, install Node.js 22 and dependencies with `npm ci`, then run:

```powershell
npm run db:migrate
npm run db:import
```

Migrations are recorded in `demavio_migrations` and are safe to run again. Import is one-time, refuses nonempty application tables, retains IDs and local password hashes, resets ID sequences, and leaves SQLite unchanged. It imports from `data/demavio.sqlite`; set `SQLITE_IMPORT_PATH` to use a different snapshot. Existing sessions/reset tokens are not copied. If duplicate case-insensitive emails are present, resolve them before importing. Preserve the source database as a private backup.

Use `npm run db:export` only to take a final snapshot of the legacy SQLite source, never as a PostgreSQL backup. `npm run backup` creates an encrypted logical PostgreSQL/media archive; see [operations and recovery](OPERATIONS.md). For larger deployments also use your provider's continuous backups or `pg_dump`.

## Admin accounts

Use this PowerShell sequence to enter a password without displaying it:

```powershell
$adminSecret = Read-Host 'New admin password (12+ characters)' -AsSecureString
$env:DEMAVIO_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $adminSecret).Password
npm run admin:create
Remove-Item Env:DEMAVIO_ADMIN_PASSWORD
```

For an existing imported account, replace `admin:create` with `admin:password`; the latter asks for its email and revokes old sessions. A Supabase-only account has no transferable local password and must use this reset command. Creating or resetting local accounts does not update the old remote provider.

## Password-reset emails

Configure these server-only variables using your SMTP provider:

```dotenv
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=YOUR_SMTP_USER
SMTP_PASSWORD=YOUR_SMTP_PASSWORD
SMTP_FROM=Demavio <noreply@your-domain.com>
```

Port 587 requires STARTTLS. For implicit TLS on port 465, set SMTP_SECURE=true. Without SMTP settings, the recovery form reports that email recovery is unavailable; administrators can use the password command. Reset links expire after 15 minutes, are single-use, contain the token in the URL fragment, and revoke account sessions on success. Only a token hash is stored in PostgreSQL. The email link works across browsers.

## Docker deployment

Docker is not installed in the current development environment; verify this configuration on your server.

1. Copy `.env.production.example` to `.env.production` on the server. Set POSTGRES_PASSWORD, DATABASE_URL (same password, hostname `database`), PUBLIC_ORIGIN and BACKUP_KEY. Configure SMTP when enabling email recovery. Preserve the backup key separately from backup files.
2. Create `public/media` and `data/backups`, grant the container's Node user (UID 1000) write access, and copy existing uploaded media privately. Keep these persistent directories outside the image.
3. Run:

```sh
docker compose --env-file .env.production up -d database
docker compose --env-file .env.production build web
docker compose --env-file .env.production run --rm web node scripts/migrate-postgres.mjs
```

4. Import your existing data from a machine with Node.js and the source SQLite file, using a DATABASE_URL that reaches this PostgreSQL service. The database port is loopback-only; use an SSH tunnel for remote import. Alternatively install dependencies and run the import from the server checkout. Do not expose PostgreSQL publicly.
5. Start the web service:

```sh
docker compose --env-file .env.production up -d web maintenance
docker compose --env-file .env.production logs --tail=100 web
```

The database uses a persistent Docker volume. Never run `docker compose down -v` against valuable data. Put an HTTPS reverse proxy in front of `127.0.0.1:3000`, preserving Host/Origin and avoiding cached admin/API responses. Set its upload limit to 51 MB or lower. The web container writes media; the maintenance container reads media and writes encrypted archives to `data/backups`. No SQLite volume is used by either service. Run only one maintenance worker per deployment.

For a local PostgreSQL service only, start the database service and use `127.0.0.1:5432` in `.env.local` instead of the container hostname.

## Verify

Run `npm run test` and `npm run build`. Check `/api/v1/health/`, project pages, contact submission, local admin login, account creation/permissions, password-reset delivery and session revocation against the real deployment. Tests use isolated PostgreSQL via PGlite and do not establish connectivity to your hosting database.
