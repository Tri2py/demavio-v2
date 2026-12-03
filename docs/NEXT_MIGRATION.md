# Runtime migration status

The active application is Next.js App Router + React + TypeScript with Node.js API handlers. Its database adapter is asynchronous PostgreSQL using `pg` and connection-scoped transactions. No Supabase SDK, API key, Auth service, or Python process is used by the running application.

The former Django code and SQLite files remain solely as historical material and import/backup sources. Do not run their management commands against the PostgreSQL deployment. Do not run old SQLite browser scripts to validate PostgreSQL persistence.

`npm run db:migrate` applies versioned SQL under `db/migrations`. `npm run db:import` transfers the existing Node SQLite data into an empty PostgreSQL database, preserving IDs and resetting identity sequences. A failure rolls the data transaction back; the source is read-only. Existing duplicate case-insensitive emails must be resolved before import. Login uses email instead of username.

Supabase-only password hashes cannot be exported. Set a new local password using `npm run admin:password` for an imported staff account, or create a new administrator. No remote Supabase project or remote user has been deleted.

See [the deployment guide](DEPLOYMENT.md) for PostgreSQL, accounts, environment variables, and SMTP setup. PostgreSQL stores boolean flags as constrained 0/1 values to preserve the application's imported-data contract, and JSON payloads as validated text. Runtime queries are parameterized and transactions retain a single connection.
